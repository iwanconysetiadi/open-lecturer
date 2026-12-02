import { describe, it, expect } from 'vitest';
import {
  createAnalysisNotebook,
  NOTEBOOK_SECTIONS,
  readExecutionProvenance,
  type NotebookAnalysis,
} from '@renderer/pages/visualization/notebook';
import {
  SAMPLE_DATASET,
  addMovingAverage,
  fitLinear,
  numericValue,
  parseDelimitedText,
} from '@renderer/pages/visualization/dataUtils';

const analysis: NotebookAnalysis = {
  source: SAMPLE_DATASET,
  dataset: SAMPLE_DATASET,
  operations: [],
  xColumn: 'day',
  yColumns: ['treatment'],
  plotKind: 'line',
  showFit: true,
  showUncertainty: true,
};
const code = (value: NotebookAnalysis = analysis) =>
  createAnalysisNotebook(value, 'colab')
    .cells.filter((cell) => cell.cell_type === 'code')
    .flatMap((cell) => cell.source)
    .join('');

describe('portable Studio notebook', () => {
  it('organizes reproducible analysis into eleven named sections', () => {
    const notebook = createAnalysisNotebook(analysis, 'colab');
    expect(notebook.cells.filter((cell) => cell.cell_type === 'markdown').map((cell) => cell.source[0].trim())).toEqual(
      NOTEBOOK_SECTIONS.map((name, index) => `## ${index + 1}. ${name}`)
    );
  });
  it('preserves the active snapshot and original data separately', () => {
    const changed = addMovingAverage(SAMPLE_DATASET, 'treatment', 3);
    expect(code({ ...analysis, dataset: changed })).toContain('treatment_ma3');
    expect(
      createAnalysisNotebook({ ...analysis, dataset: changed }, 'local').metadata.open_lecturer.dataset.columns
    ).toEqual(changed.columns);
  });
  it('does not execute serialized operation history as Python', () => {
    expect(
      code({
        ...analysis,
        operations: [
          { label: 'Cleanup', detail: 'Recorded', python: 'raise SystemExit("unsafe")', timestamp: '2026-12-01' },
        ],
      })
    ).not.toContain('raise SystemExit');
  });
  it('exports safe executable definitions for recorded UI transformations', () => {
    const notebook = createAnalysisNotebook(
      {
        ...analysis,
        operations: [
          {
            label: 'Moving average',
            detail: 'treatment',
            timestamp: '2026-12-01',
            python: 'df["treatment_ma3"] = df["treatment"].rolling(window=3, min_periods=1).mean()',
          },
        ],
      },
      'colab'
    );
    expect(notebook.metadata.open_lecturer.operations[0].definition).toEqual({
      kind: 'moving_average',
      output: 'treatment_ma3',
      column: 'treatment',
      window: 3,
    });
  });
  it('includes uncertainty, residual diagnostics, and supplied fit settings', () => {
    const notebook = createAnalysisNotebook(analysis, 'colab');
    expect(code()).toContain('ax.errorbar');
    expect(code()).toContain('residual_standard_error');
    expect(notebook.metadata.open_lecturer.figure.showFit).toBe(true);
  });
  it('records actual environment at execution instead of inventing versions', () => {
    const notebook = createAnalysisNotebook(analysis, 'colab', '2026-12-01T10:00:00Z');
    expect(notebook.metadata.language_info).toEqual({ name: 'python' });
    expect(code()).toContain('version(name)');
    expect(notebook.metadata.open_lecturer).not.toHaveProperty('executedAt');
  });
  it('rejects missing data and invalid variable selections', () => {
    expect(() => createAnalysisNotebook({ ...analysis, dataset: { ...SAMPLE_DATASET, rows: [] } }, 'colab')).toThrow(
      'EMPTY_DATASET'
    );
    expect(() => createAnalysisNotebook({ ...analysis, yColumns: ['unknown'] }, 'local')).toThrow(
      'INVALID_VARIABLE_SELECTION'
    );
  });
  it('makes cloud and Drive usage explicit instead of sending data while exporting', () => {
    expect(code()).not.toMatch(/requests\.|https:\/\//);
    expect(createAnalysisNotebook(analysis, 'colab').metadata.open_lecturer.saveToDrive).toBe(false);
    expect(createAnalysisNotebook({ ...analysis, saveToDrive: true }, 'local').metadata.open_lecturer.saveToDrive).toBe(
      false
    );
  });
  it('accepts supported provenance and rejects unrelated JSON', () => {
    expect(readExecutionProvenance('{"schema":"open-lecturer.scientific-analysis/v1","runtime":"colab"}').runtime).toBe(
      'colab'
    );
    expect(() => readExecutionProvenance('{}')).toThrow('INVALID_PROVENANCE');
  });
});

describe('missing scientific measurements', () => {
  it('keeps derived column names unique when repeating a transformation', () => {
    const dataset = addMovingAverage(addMovingAverage(SAMPLE_DATASET, 'treatment', 3), 'treatment', 3);
    expect(dataset.columns.filter((column) => column === 'treatment_ma3')).toHaveLength(1);
  });
  it('does not coerce blank measurements to zero', () => {
    expect(Number.isNaN(numericValue(' '))).toBe(true);
    expect(Number.isNaN(numericValue('Infinity'))).toBe(true);
  });
  it('omits blank rows from fitted observations', () => {
    const dataset = {
      name: 'test',
      source: 'local',
      columns: ['x', 'y'],
      rows: [
        { x: '1', y: '2' },
        { x: '2', y: '4' },
        { x: '', y: '999' },
      ],
    };
    expect(fitLinear(dataset, 'x', 'y')).toMatchObject({ n: 2, slope: 2 });
  });
  it('excludes missing values from moving averages', () => {
    const dataset = { name: 'test', source: 'local', columns: ['x'], rows: [{ x: '2' }, { x: '' }, { x: '4' }] };
    expect(addMovingAverage(dataset, 'x', 3).rows[2].x_ma3).toBe('3');
  });
});

describe('scientific CSV roundtrip', () => {
  it('preserves quoted multiline values and escaped quotes', () => {
    const dataset = parseDelimitedText('x,notes\r\n1,"first\nsecond ""quoted"" line"\r\n', ',', 'Invalid CSV');
    expect(dataset.rows[0]).toEqual({ x: '1', notes: 'first\nsecond "quoted" line' });
  });
  it('preserves rows containing only missing measurements', () => {
    expect(parseDelimitedText('x,y\n1,2\n,\n', ',', 'Invalid CSV').rows).toHaveLength(2);
  });
  it('rejects unclosed quoted cells and duplicate headers', () => {
    expect(() => parseDelimitedText('x,y\n1,"unterminated', ',', 'Invalid CSV')).toThrow('Invalid CSV');
    expect(() => parseDelimitedText('x,x\n1,2', ',', 'Invalid CSV')).toThrow('Invalid CSV');
  });
});
