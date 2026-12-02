import { useSyncExternalStore } from 'react';
import type { ScientificFigureSpec } from '@/common/adapter/ipcBridge';
import { defaultFigureSpec } from './components/figure/figureCatalog';
import { SAMPLE_DATASET, type DataOperation, type PlotKind, type ScientificDataset } from './dataUtils';
import { getSelectedStudioProjectId, loadPersistedStudioState } from './studioPersistence';

export type StudioState = {
  dataset: ScientificDataset;
  sourceDataset: ScientificDataset;
  figureSpec: ScientificFigureSpec;
  xColumn: string;
  yColumns: string[];
  plotKind: PlotKind;
  showUncertainty: boolean;
  showFit: boolean;
  operations: DataOperation[];
};

export function createDefaultStudioState(): StudioState {
  return {
    dataset: SAMPLE_DATASET,
    sourceDataset: SAMPLE_DATASET,
    figureSpec: defaultFigureSpec('day', ['control', 'treatment']),
    xColumn: 'day',
    yColumns: ['control', 'treatment'],
    plotKind: 'line',
    showUncertainty: true,
    showFit: false,
    operations: [],
  };
}

const initialState: StudioState = {
  ...createDefaultStudioState(),
  ...loadPersistedStudioState(getSelectedStudioProjectId()),
};

let state: StudioState = initialState;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

export function getStudioState(): StudioState {
  return state;
}

export function setStudioState(patch: Partial<StudioState> | ((current: StudioState) => Partial<StudioState>)): void {
  const next = typeof patch === 'function' ? patch(state) : patch;
  state = { ...state, ...next };
  emit();
}

export function subscribeStudioState(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Shared dataset + figure definition. Scientific Data and Figure are separate
 * routes but render the same studio state, so switching views never asks the
 * user to reimport data or rebuild the figure.
 */
export function useStudioState(): StudioState {
  return useSyncExternalStore(subscribeStudioState, getStudioState, getStudioState);
}
