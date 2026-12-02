import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import Studio from '@renderer/pages/visualization';
import DataWorkspace from '@renderer/pages/visualization/components/workspaces/DataWorkspace';

const mocks = vi.hoisted(() => ({ showOpen: vi.fn(), readFile: vi.fn() }));
vi.mock('@/common', () => ({
  ipcBridge: { dialog: { showOpen: { invoke: mocks.showOpen } }, fs: { readFile: { invoke: mocks.readFile } } },
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
beforeEach(() => {
  vi.clearAllMocks();
});
afterEach(cleanup);

describe('Studio runtime controls', () => {
  it('connects column selection to the inspector without changing stored values', () => {
    const { container } = render(
      <MemoryRouter>
        <Studio />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('tab', { name: 'common.visualization.analysis.tabs.data' }));
    fireEvent.click(within(screen.getByRole('table')).getByRole('button', { name: 'treatment', exact: true }));
    expect(screen.getByRole('complementary', { name: 'treatment' })).toBeTruthy();
    expect(container.querySelectorAll('td[data-selected="true"]').length).toBe(12);
    expect(screen.getByText('2.0')).toBeTruthy();
  });

  it('uses the existing statistics workspace from the contextual toolbar', () => {
    render(
      <MemoryRouter>
        <Studio />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('tab', { name: 'common.visualization.analysis.tabs.data' }));
    fireEvent.click(screen.getByRole('button', { name: 'common.visualization.analysis.tabs.statistics' }));
    expect(screen.getByRole('heading', { name: 'common.visualization.analysis.statisticsTitle' })).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'common.visualization.analysis.tabs.data' }));
    expect(screen.getByText('2.0')).toBeTruthy();
  });

  it('does not render a numeric preview for empty data', () => {
    const { container } = render(
      <DataWorkspace
        dataset={{ name: 'Empty data', source: 'empty.csv', columns: ['text'], rows: [] }}
        numericColumns={[]}
        statistics={[]}
        selectedColumn='text'
        xColumn=''
        yColumns={[]}
        operations={[]}
        dataPage={1}
        pageSize={25}
        onPageChange={vi.fn()}
        onSelectColumn={vi.fn()}
        onUndo={vi.fn()}
        onExportCsv={vi.fn()}
        onTab={vi.fn()}
        onViewLineage={vi.fn()}
      />
    );
    expect(screen.getByText('common.visualization.emptyDataset')).toBeTruthy();
    expect(container.querySelector('[data-studio="distribution"]')).toBeNull();
  });

  it('selects Colab through the actual runtime dropdown without changing the dataset', async () => {
    render(
      <MemoryRouter>
        <Studio />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('combobox', { name: 'common.visualization.compute.runWith' }));
    fireEvent.click(await screen.findByRole('option', { name: 'common.visualization.compute.runtimes.colab' }));
    await screen.findByRole('button', { name: 'common.visualization.compute.openColab' });
    expect(screen.getAllByText('Plant growth experiment').length).toBeGreaterThan(0);
  });
  it('preserves the active data if the file picker is cancelled', async () => {
    mocks.showOpen.mockResolvedValue(undefined);
    render(
      <MemoryRouter>
        <Studio />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('button', { name: 'common.visualization.kaggle.addData' }));
    fireEvent.click(await screen.findByText('common.visualization.addData.upload'));
    await waitFor(() => expect(mocks.showOpen).toHaveBeenCalledOnce());
    expect(mocks.readFile).not.toHaveBeenCalled();
    expect(screen.getAllByText('Plant growth experiment').length).toBeGreaterThan(0);
  });
});
