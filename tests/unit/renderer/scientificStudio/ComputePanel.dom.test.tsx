import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import ComputePanel from '@renderer/pages/visualization/ComputePanel';
import { SAMPLE_DATASET } from '@renderer/pages/visualization/dataUtils';
import type { NotebookAnalysis } from '@renderer/pages/visualization/notebook';
import { Message } from '@arco-design/web-react';
import { defaultFigureSpec } from '@renderer/pages/visualization/components/figure/figureCatalog';
import { createFigureNotebook } from '@process/services/studio/figure';

const mocks = vi.hoisted(() => ({
  open: vi.fn(),
  selectResults: vi.fn(),
  importResults: vi.fn(),
  saveAnalysis: vi.fn(),
  renderFigure: vi.fn(),
}));
vi.mock('@/common', () => ({
  ipcBridge: {
    shell: { openExternal: { invoke: mocks.open } },
    scientificStudio: {
      renderFigure: { invoke: mocks.renderFigure },
      selectResults: { invoke: mocks.selectResults },
      importResults: { invoke: mocks.importResults },
      saveAnalysis: { invoke: mocks.saveAnalysis },
    },
  },
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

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
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('URL', { createObjectURL: vi.fn(() => 'blob:studio-test'), revokeObjectURL: vi.fn() });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
  vi.spyOn(Message, 'error').mockImplementation(() => ({ close: () => undefined }));
  vi.spyOn(Message, 'success').mockImplementation(() => ({ close: () => undefined }));
  mocks.open.mockResolvedValue(undefined);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Studio compute handoff', () => {
  it('preserves the analysis history and embeds the exact advanced figure in the notebook', async () => {
    const spec = defaultFigureSpec('day', ['control', 'treatment']);
    spec.panels[0].kind = 'violinPoints';
    const notebook = createFigureNotebook({ dataset: SAMPLE_DATASET, spec, format: 'ipynb' });
    mocks.renderFigure.mockResolvedValue({
      data: Buffer.from(notebook).toString('base64'),
      mime: 'application/x-ipynb+json',
      summary: [],
      warnings: [],
    });
    mocks.saveAnalysis.mockResolvedValue('project/figure-analysis');
    render(<ComputePanel analysis={analysis} runtime='colab' figureSpec={spec} />);
    fireEvent.click(screen.getByRole('button', { name: 'common.visualization.compute.saveAnalysis' }));
    await waitFor(() => expect(mocks.saveAnalysis).toHaveBeenCalledOnce());
    const saved = JSON.parse(mocks.saveAnalysis.mock.calls[0][0].notebook);
    const source = saved.cells.flatMap((cell: { source: string[] }) => cell.source).join('');
    expect(source).toContain('Transformation replay differs from Studio');
    expect(source).toContain('violinPoints');
  });
  it('does not contact an external runtime when the panel is opened', () => {
    render(<ComputePanel analysis={analysis} runtime='colab' />);
    expect(mocks.open).not.toHaveBeenCalled();
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });
  it('requires review and explicit confirmation before downloading and opening Colab', async () => {
    render(<ComputePanel analysis={analysis} runtime='colab' />);
    fireEvent.click(screen.getByRole('button', { name: 'common.visualization.compute.openColab' }));
    expect(mocks.open).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByRole('button', { name: 'common.visualization.compute.downloadAndOpen' }));
    await waitFor(() => expect(mocks.open).toHaveBeenCalledWith('https://colab.research.google.com/'));
    expect(URL.createObjectURL).toHaveBeenCalledOnce();
  });
  it('does not launch the runtime if the analysis selection is invalid', async () => {
    render(<ComputePanel analysis={{ ...analysis, yColumns: [] }} runtime='colab' />);
    fireEvent.click(screen.getByRole('button', { name: 'common.visualization.compute.openColab' }));
    fireEvent.click(await screen.findByRole('button', { name: 'common.visualization.compute.downloadAndOpen' }));
    expect(mocks.open).not.toHaveBeenCalled();
  });
  it('shows selected result files before importing into a project', async () => {
    mocks.selectResults.mockResolvedValue({
      token: 'selected-results',
      files: [{ name: 'figure.svg', size: 100 }],
      provenance: null,
    });
    mocks.importResults.mockResolvedValue({
      directory: 'project/studio-results-123',
      files: ['figure.svg', 'studio-import.json'],
    });
    render(<ComputePanel analysis={analysis} runtime='colab' />);
    fireEvent.click(screen.getByRole('button', { name: 'common.visualization.compute.importResults' }));
    await screen.findByText('figure.svg', { exact: false });
    expect(mocks.importResults).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByRole('button', { name: 'common.visualization.compute.addToProject' }));
    await waitFor(() =>
      expect(mocks.importResults).toHaveBeenCalledWith({ token: 'selected-results', runtime: 'colab' })
    );
  });
  it('saves the full reproducible notebook to a project without opening a runtime', async () => {
    mocks.saveAnalysis.mockResolvedValue('project/studio-analysis-123');
    render(<ComputePanel analysis={analysis} runtime='colab' />);
    fireEvent.click(screen.getByRole('button', { name: 'common.visualization.compute.saveAnalysis' }));
    await waitFor(() => expect(mocks.saveAnalysis).toHaveBeenCalledOnce());
    expect(JSON.parse(mocks.saveAnalysis.mock.calls[0][0].notebook).metadata.open_lecturer.dataset.rows).toBe(
      SAMPLE_DATASET.rows.length
    );
    expect(mocks.open).not.toHaveBeenCalled();
  });
});
