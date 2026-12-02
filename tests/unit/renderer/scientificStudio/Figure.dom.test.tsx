import React, { useState } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ScientificFigure from '@renderer/pages/visualization/components/figure/ScientificFigure';
import { defaultFigureSpec } from '@renderer/pages/visualization/components/figure/figureCatalog';
import { SAMPLE_DATASET } from '@renderer/pages/visualization/dataUtils';

const mocks = vi.hoisted(() => ({ render: vi.fn(), image: vi.fn() }));
vi.mock('@/common', () => ({
  ipcBridge: {
    scientificStudio: { renderFigure: { invoke: mocks.render }, selectFigureImage: { invoke: mocks.image } },
  },
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
const prefix = 'common.visualization.scientific.';
function Figure() {
  const [spec, setSpec] = useState(() => defaultFigureSpec('day', ['control', 'treatment']));
  return <ScientificFigure dataset={SAMPLE_DATASET} spec={spec} onChange={setSpec} onAssistant={() => undefined} />;
}
beforeEach(() => {
  vi.clearAllMocks();
  mocks.render.mockResolvedValue({
    data: btoa('<svg xmlns="http://www.w3.org/2000/svg"></svg>'),
    mime: 'image/svg+xml',
    summary: [],
    warnings: [],
  });
});
afterEach(cleanup);

describe('Scientific figure user flow', () => {
  it('opens and closes advanced controls through the actual Arco collapse callback', () => {
    render(<Figure />);
    const disclosure = screen.getByRole('button', { name: prefix + 'uncertainty', exact: true });
    fireEvent.click(disclosure);
    expect(disclosure.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(disclosure);
    expect(disclosure.getAttribute('aria-expanded')).toBe('false');
  });
  it('waits for an explicit render action before starting local compute', () => {
    render(<Figure />);
    expect(mocks.render).not.toHaveBeenCalled();
  });
  it('renders the selected scientific plot rather than falling back to a line chart', async () => {
    render(<Figure />);
    fireEvent.click(screen.getByRole('combobox', { name: prefix + 'intent' }));
    fireEvent.click(await screen.findByRole('option', { name: prefix + 'intents.distribution' }));
    fireEvent.click(screen.getByRole('combobox', { name: prefix + 'plot' }));
    fireEvent.click(await screen.findByRole('option', { name: prefix + 'plots.histogram' }));
    fireEvent.click(screen.getByRole('button', { name: prefix + 'render' }));
    await screen.findByRole('img', { name: prefix + 'preview' });
    expect(mocks.render.mock.calls[0][0].spec.panels[0].kind).toBe('histogram');
  });
  it('creates four non-overlapping panels from the layout selector', async () => {
    render(<Figure />);
    fireEvent.click(screen.getByRole('combobox', { name: prefix + 'layout' }));
    fireEvent.click(await screen.findByRole('option', { name: '2 × 2' }));
    fireEvent.click(screen.getByRole('button', { name: prefix + 'render' }));
    await waitFor(() => expect(mocks.render).toHaveBeenCalledOnce());
    expect(
      mocks.render.mock.calls[0][0].spec.panels.map((panel: { row: number; column: number }) => [
        panel.row,
        panel.column,
      ])
    ).toEqual([
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ]);
  });
  it('reports a rejected computation and restores the render control', async () => {
    mocks.render.mockRejectedValue(new Error('FIGURE_UNEVEN_SAMPLING'));
    render(<Figure />);
    fireEvent.click(screen.getByRole('button', { name: prefix + 'render' }));
    await screen.findByText(prefix + 'samplingError', { exact: false });
    expect(screen.getByRole('button', { name: prefix + 'render' }).hasAttribute('disabled')).toBe(false);
  });
});
