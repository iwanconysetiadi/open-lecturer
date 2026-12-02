export type ScientificDataset = {
  name: string;
  source: string;
  columns: string[];
  rows: Record<string, string>[];
  provenance?: Record<string, unknown>;
};

export type PlotKind = 'line' | 'scatter' | 'bar';

/** Parse a finite measurement without treating an empty cell as zero. */
export function numericValue(value: string | undefined): number {
  if (!value?.trim()) return Number.NaN;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

export type ColumnStatistics = {
  column: string;
  n: number;
  missing: number;
  nonNumeric: number;
  mean: number | null;
  standardDeviation: number | null;
  standardError: number | null;
  median: number | null;
  minimum: number | null;
  maximum: number | null;
};

export type LinearFit = {
  n: number;
  slope: number;
  intercept: number;
  rSquared: number;
  residualStandardError: number | null;
};

export type DataOperation = {
  label: string;
  detail: string;
  python: string;
  timestamp: string;
};

export const SAMPLE_DATASET: ScientificDataset = {
  name: 'Plant growth experiment',
  source: 'sample · greenhouse_trial.csv',
  columns: ['day', 'control', 'treatment', 'treatment_sd'],
  rows: [
    { day: '0', control: '2.1', treatment: '2.0', treatment_sd: '0.18' },
    { day: '2', control: '2.4', treatment: '2.8', treatment_sd: '0.2' },
    { day: '4', control: '2.8', treatment: '3.7', treatment_sd: '0.24' },
    { day: '6', control: '3.2', treatment: '4.8', treatment_sd: '0.27' },
    { day: '8', control: '3.7', treatment: '5.7', treatment_sd: '0.31' },
    { day: '10', control: '4.1', treatment: '6.8', treatment_sd: '0.35' },
    { day: '12', control: '4.6', treatment: '7.7', treatment_sd: '0.38' },
    { day: '14', control: '5.0', treatment: '8.6', treatment_sd: '0.42' },
    { day: '16', control: '5.4', treatment: '9.3', treatment_sd: '0.46' },
    { day: '18', control: '5.8', treatment: '10.1', treatment_sd: '0.5' },
    { day: '20', control: '6.2', treatment: '10.8', treatment_sd: '0.54' },
    { day: '22', control: '6.6', treatment: '11.4', treatment_sd: '0.57' },
  ],
};

export function parseDelimitedText(text: string, delimiter: string, invalidMessage: string): ScientificDataset {
  const records: string[][] = [];
  let cells: string[] = [];
  let cell = '';
  let quoted = false;
  let recordStarted = false;
  const input = text.replace(/^\uFEFF/, '');
  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    if (char !== '\r' && char !== '\n' && char.trim()) recordStarted = true;
    if (char === '"') {
      if (quoted && input[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else quoted = !quoted;
    } else if (char === delimiter && !quoted) {
      cells.push(cell);
      cell = '';
    } else if ((char === '\n' || char === '\r') && !quoted) {
      cells.push(cell);
      if (recordStarted) records.push(cells);
      cells = [];
      cell = '';
      recordStarted = false;
      if (char === '\r' && input[index + 1] === '\n') index += 1;
    } else cell += char;
  }
  if (quoted) throw new Error(invalidMessage);
  cells.push(cell);
  if (recordStarted) records.push(cells);
  if (records.length < 2) throw new Error(invalidMessage);

  const rawHeaders = records[0].map((header) => header.trim());
  const columns = rawHeaders.map((header, index) => header || `Column ${index + 1}`);
  if (new Set(columns).size !== columns.length) throw new Error(invalidMessage);
  const rows = records.slice(1).map((record) => {
    if (record.length > columns.length) throw new Error(invalidMessage);
    return Object.fromEntries(columns.map((column, index) => [column, record[index] ?? '']));
  });

  return { name: 'Imported dataset', source: 'local file', columns, rows };
}

export function parseJsonRecords(text: string, invalidMessage: string): ScientificDataset {
  const parsed: unknown = JSON.parse(text.replace(/^\uFEFF/, ''));
  const records = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { data?: unknown }).data)
      ? (parsed as { data: unknown[] }).data
      : null;
  if (!records?.length || !records.every((item) => item && typeof item === 'object' && !Array.isArray(item))) {
    throw new Error(invalidMessage);
  }
  const columns = [...new Set(records.flatMap((item) => Object.keys(item as Record<string, unknown>)))];
  if (!columns.length) throw new Error(invalidMessage);
  const rows = records.map((item) =>
    Object.fromEntries(
      columns.map((column) => {
        const value = (item as Record<string, unknown>)[column];
        return [column, value == null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value)];
      })
    )
  );
  return { name: 'Imported dataset', source: 'local file', columns, rows };
}

export function getNumericColumns(dataset: ScientificDataset): string[] {
  return dataset.columns.filter((column) =>
    dataset.rows.some((row) => row[column].trim() !== '' && Number.isFinite(Number(row[column])))
  );
}

export function getMissingValueCount(dataset: ScientificDataset): number {
  return dataset.rows.reduce(
    (total, row) => total + dataset.columns.filter((column) => row[column].trim() === '').length,
    0
  );
}

export function getDistinctValueCount(dataset: ScientificDataset): number {
  return dataset.columns.reduce(
    (total, column) => total + new Set(dataset.rows.map((row) => row[column].trim()).filter(Boolean)).size,
    0
  );
}

export function getColumnStatistics(dataset: ScientificDataset, column: string): ColumnStatistics {
  const values = dataset.rows
    .map((row) => row[column].trim())
    .filter((value) => value !== '')
    .map(Number)
    .filter(Number.isFinite)
    .toSorted((a, b) => a - b);
  const n = values.length;
  const mean = n ? values.reduce((sum, value) => sum + value, 0) / n : null;
  const variance =
    n > 1 && mean !== null ? values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (n - 1) : null;

  return {
    column,
    n,
    missing: dataset.rows.filter((row) => row[column].trim() === '').length,
    nonNumeric: dataset.rows.length - n - dataset.rows.filter((row) => row[column].trim() === '').length,
    mean,
    standardDeviation: variance === null ? null : Math.sqrt(variance),
    standardError: variance === null ? null : Math.sqrt(variance / n),
    median: n ? (n % 2 ? values[(n - 1) / 2] : (values[n / 2 - 1] + values[n / 2]) / 2) : null,
    minimum: n ? values[0] : null,
    maximum: n ? values[n - 1] : null,
  };
}

export function fitLinear(dataset: ScientificDataset, xColumn: string, yColumn: string): LinearFit | null {
  const pairs = dataset.rows
    .map((row) => ({ x: numericValue(row[xColumn]), y: numericValue(row[yColumn]) }))
    .filter(({ x, y }) => Number.isFinite(x) && Number.isFinite(y));
  if (pairs.length < 2) return null;

  const meanX = pairs.reduce((sum, pair) => sum + pair.x, 0) / pairs.length;
  const meanY = pairs.reduce((sum, pair) => sum + pair.y, 0) / pairs.length;
  const sumXX = pairs.reduce((sum, pair) => sum + (pair.x - meanX) ** 2, 0);
  if (sumXX === 0) return null;

  const sumXY = pairs.reduce((sum, pair) => sum + (pair.x - meanX) * (pair.y - meanY), 0);
  const slope = sumXY / sumXX;
  const intercept = meanY - slope * meanX;
  const totalSquares = pairs.reduce((sum, pair) => sum + (pair.y - meanY) ** 2, 0);
  const residualSquares = pairs.reduce((sum, pair) => sum + (pair.y - (slope * pair.x + intercept)) ** 2, 0);

  return {
    n: pairs.length,
    slope,
    intercept,
    rSquared: totalSquares === 0 ? 1 : 1 - residualSquares / totalSquares,
    residualStandardError: pairs.length > 2 ? Math.sqrt(residualSquares / (pairs.length - 2)) : null,
  };
}

export function removeDuplicateRows(dataset: ScientificDataset): ScientificDataset {
  const seen = new Set<string>();
  const rows = dataset.rows.filter((row) => {
    const signature = JSON.stringify(dataset.columns.map((column) => row[column] ?? ''));
    if (seen.has(signature)) return false;
    seen.add(signature);
    return true;
  });
  return { ...dataset, rows };
}

export function addMovingAverage(dataset: ScientificDataset, column: string, windowSize: number): ScientificDataset {
  const outputColumn = `${column}_ma${windowSize}`;
  const rows = dataset.rows.map((row, index) => {
    const start = Math.max(0, index - windowSize + 1);
    const values = dataset.rows
      .slice(start, index + 1)
      .map((item) => numericValue(item[column]))
      .filter(Number.isFinite);
    return {
      ...row,
      [outputColumn]: values.length ? String(values.reduce((sum, value) => sum + value, 0) / values.length) : '',
    };
  });
  return {
    ...dataset,
    columns: dataset.columns.includes(outputColumn) ? dataset.columns : [...dataset.columns, outputColumn],
    rows,
  };
}
