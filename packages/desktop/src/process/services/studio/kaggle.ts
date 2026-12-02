import * as yauzl from 'yauzl';
import type { KaggleDataset, KaggleFile } from '@/common/adapter/ipcBridge';

const API = 'https://www.kaggle.com/api/v1/datasets';
const MAX_BYTES = 16 * 1024 * 1024;
const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
const string = (value: unknown): string => (typeof value === 'string' ? value : '');
const number = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? value : null);

function datasetPath(ref: string): string {
  if (!/^[\w-]+\/[\w.-]+$/.test(ref)) throw new Error('INVALID_KAGGLE_DATASET');
  return ref.split('/').map(encodeURIComponent).join('/');
}

async function limitedBody(response: Response): Promise<Buffer> {
  if (!response.ok) throw new Error(`KAGGLE_HTTP_${response.status}`);
  if (Number(response.headers.get('content-length')) > MAX_BYTES) throw new Error('KAGGLE_FILE_TOO_LARGE');
  const reader = response.body?.getReader();
  if (!reader) throw new Error('KAGGLE_EMPTY_RESPONSE');
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.length;
      if (size > MAX_BYTES) throw new Error('KAGGLE_FILE_TOO_LARGE');
      chunks.push(chunk.value);
    }
  } finally {
    await reader.cancel().catch((): void => undefined);
  }
  return Buffer.concat(chunks);
}

/** Public Kaggle API adapter. Network and decompressed payloads have explicit size limits. */
export class KaggleService {
  constructor(private readonly request: typeof fetch = fetch) {}

  private async get(route: string): Promise<Buffer> {
    const response = await this.request(`${API}/${route}`, {
      signal: AbortSignal.timeout(30000),
      headers: { Accept: 'application/json' },
    });
    return limitedBody(response);
  }

  async search(search: string, sort: 'relevance' | 'hottest' | 'updated'): Promise<KaggleDataset[]> {
    if (!search.trim() || search.length > 200 || !['relevance', 'hottest', 'updated'].includes(sort))
      throw new Error('INVALID_KAGGLE_SEARCH');
    const result: unknown = JSON.parse(
      (await this.get(`list?${new URLSearchParams({ search: search.trim(), sortBy: sort, pageSize: '20' })}`)).toString(
        'utf8'
      )
    );
    if (!Array.isArray(result)) throw new Error('INVALID_KAGGLE_RESPONSE');
    return result.map((item) => {
      const value = record(item);
      const ref = string(value.ref);
      datasetPath(ref);
      return {
        ref,
        title: string(value.title) || ref,
        owner: string(value.ownerName) || ref.split('/')[0],
        description: string(value.subtitle) || string(value.description),
        license: string(value.licenseName) || null,
        version: number(value.currentVersionNumber) ?? number(value.versionNumber),
        updated: string(value.lastUpdated) || null,
        bytes: number(value.totalBytes),
      };
    });
  }

  async files(ref: string): Promise<KaggleFile[]> {
    const result = record(JSON.parse((await this.get(`list/${datasetPath(ref)}`)).toString('utf8')));
    const files: unknown = result.datasetFiles ?? result.files;
    if (!Array.isArray(files)) throw new Error('INVALID_KAGGLE_RESPONSE');
    return files
      .map((file) => ({ name: string(record(file).name), bytes: number(record(file).totalBytes) }))
      .filter((file) => file.name);
  }

  async download(dataset: KaggleDataset, file: string): Promise<string> {
    const ref = datasetPath(dataset.ref);
    if (
      !file ||
      file.length > 1024 ||
      file.includes('\\') ||
      file.split('/').some((part) => part === '..') ||
      !/\.(csv|tsv|json|txt)$/i.test(file)
    )
      throw new Error('UNSUPPORTED_KAGGLE_FILE');
    const files = await this.files(dataset.ref);
    if (!files.some((candidate) => candidate.name === file)) throw new Error('KAGGLE_FILE_NOT_FOUND');
    const query = dataset.version == null ? '' : `?datasetVersionNumber=${encodeURIComponent(dataset.version)}`;
    const body = await this.get(`download/${ref}/${file.split('/').map(encodeURIComponent).join('/')}${query}`);
    if (body.length < 2 || body.readUInt16LE(0) !== 0x4b50) return body.toString('utf8');
    return new Promise<string>((resolve, reject) => {
      yauzl.fromBuffer(body, { lazyEntries: true }, (error, zip) => {
        if (error || !zip) {
          reject(error ?? new Error('INVALID_KAGGLE_ARCHIVE'));
          return;
        }
        let found = false;
        zip.on('error', reject);
        zip.on('end', () => {
          if (!found) reject(new Error('KAGGLE_FILE_NOT_FOUND'));
        });
        zip.on('entry', (entry: yauzl.Entry) => {
          if (entry.fileName !== file && entry.fileName !== file.split('/').pop()) {
            zip.readEntry();
            return;
          }
          found = true;
          if (entry.uncompressedSize > MAX_BYTES) {
            zip.close();
            reject(new Error('KAGGLE_FILE_TOO_LARGE'));
            return;
          }
          zip.openReadStream(entry, (streamError, stream) => {
            if (streamError || !stream) {
              zip.close();
              reject(streamError ?? new Error('INVALID_KAGGLE_ARCHIVE'));
              return;
            }
            const chunks: Buffer[] = [];
            let size = 0;
            stream.on('data', (chunk: Buffer) => {
              size += chunk.length;
              if (size > MAX_BYTES) {
                stream.destroy(new Error('KAGGLE_FILE_TOO_LARGE'));
                return;
              }
              chunks.push(chunk);
            });
            stream.on('error', (failure) => {
              zip.close();
              reject(failure);
            });
            stream.on('end', () => {
              zip.close();
              resolve(Buffer.concat(chunks).toString('utf8'));
            });
          });
        });
        zip.readEntry();
      });
    });
  }
}
