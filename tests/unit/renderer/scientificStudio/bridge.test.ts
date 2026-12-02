import { afterEach, describe, expect, it } from 'vitest';
import { bridge, type BridgeEventEmitter } from '@/common/platform/bridge';
import { scientificStudio } from '@/common/adapter/ipcBridge';

afterEach(() => {
  bridge.adapter({ emit: () => undefined, on: () => undefined });
});

function connect() {
  let emitter: BridgeEventEmitter;
  bridge.adapter({
    emit: (name, data) => emitter.emit(name, data),
    on: (value) => {
      emitter = value;
    },
  });
}

describe('Studio native request completion', () => {
  it('rejects oversized notebooks before the transport can silently drop them', async () => {
    await expect(
      scientificStudio.saveAnalysis.invoke({ name: 'analysis.ipynb', notebook: 'x'.repeat(41 * 1024 ** 2) })
    ).rejects.toThrow('STUDIO_PAYLOAD_TOO_LARGE');
  });
  it('rejects failed provider operations instead of leaving the UI waiting', async () => {
    connect();
    const dispose = scientificStudio.searchKaggle.provider(() => {
      throw new Error('KAGGLE_HTTP_403');
    });
    try {
      await expect(scientificStudio.searchKaggle.invoke({ search: 'iris', sort: 'relevance' })).rejects.toThrow(
        'KAGGLE_HTTP_403'
      );
    } finally {
      dispose();
    }
  });
  it('completes cancelled native dialogs with null', async () => {
    connect();
    const dispose = scientificStudio.selectResults.provider(async () => null);
    try {
      await expect(scientificStudio.selectResults.invoke()).resolves.toBeNull();
    } finally {
      dispose();
    }
  });
  it('returns a stable error code without leaking file paths', async () => {
    connect();
    const dispose = scientificStudio.importResults.provider(() => {
      throw new Error('Permission denied: private/project');
    });
    try {
      await expect(scientificStudio.importResults.invoke({ token: 'test', runtime: 'colab' })).rejects.toThrow(
        'STUDIO_OPERATION_FAILED'
      );
    } finally {
      dispose();
    }
  });
});
