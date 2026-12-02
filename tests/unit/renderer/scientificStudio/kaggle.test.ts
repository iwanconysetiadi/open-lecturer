import { describe, it, expect, vi } from 'vitest';
import { KaggleService } from '@process/services/studio/kaggle';
import type { KaggleDataset } from '@/common/adapter/ipcBridge';

const dataset: KaggleDataset = {
  ref: 'owner/dataset',
  title: 'Measurements',
  owner: 'owner',
  description: '',
  version: 3,
  license: 'CC0',
  updated: null,
  bytes: null,
};
const json = (value: unknown) => new Response(JSON.stringify(value));

describe('Kaggle public dataset connector', () => {
  it('preserves supplied ownership, version, and license metadata', async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        json([{ ref: dataset.ref, title: dataset.title, licenseName: 'CC0', currentVersionNumber: 3 }])
      );
    expect(await new KaggleService(request).search('optics', 'relevance')).toMatchObject([
      { ref: dataset.ref, version: 3, license: 'CC0' },
    ]);
  });
  it('pins selected dataset version when downloading a file', async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json({ datasetFiles: [{ name: 'data.csv', totalBytes: 12 }] }))
      .mockResolvedValueOnce(new Response('x,y\n1,2'));
    expect(await new KaggleService(request).download(dataset, 'data.csv')).toBe('x,y\n1,2');
    expect(request.mock.calls[1][0]).toContain('datasetVersionNumber=3');
  });
  it('rejects an unknown file instead of importing a guessed target', async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(json({ datasetFiles: [] }));
    await expect(new KaggleService(request).download(dataset, 'missing.csv')).rejects.toThrow('KAGGLE_FILE_NOT_FOUND');
  });
  it('rejects unsafe dataset identifiers before network access', async () => {
    const request = vi.fn<typeof fetch>();
    await expect(new KaggleService(request).files('../private/other')).rejects.toThrow('INVALID_KAGGLE_DATASET');
    expect(request).not.toHaveBeenCalled();
  });
  it('limits downloads before reading an oversized response', async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response('[]', { headers: { 'content-length': String(17 * 1024 ** 2) } }));
    await expect(new KaggleService(request).search('test', 'relevance')).rejects.toThrow('KAGGLE_FILE_TOO_LARGE');
  });
  it('reports access failures without returning fabricated datasets', async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(new Response('', { status: 403 }));
    await expect(new KaggleService(request).search('test', 'relevance')).rejects.toThrow('KAGGLE_HTTP_403');
  });
});
