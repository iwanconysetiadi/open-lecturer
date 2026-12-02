import { BrowserWindow, dialog, nativeImage } from 'electron';
import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { scientificStudio } from '@/common/adapter/ipcBridge';
import { importStudioResults } from './results';
import { KaggleService } from './kaggle';
import { renderScientificFigure } from './figure';

/** Register native file handoff for Scientific Data Studio. Paths originate in OS dialogs. */
export function initStudioBridge(): void {
  const kaggle = new KaggleService();
  const datasets = new Map<string, import('@/common/adapter/ipcBridge').KaggleDataset>();
  const selections = new Map<string, string[]>();
  const showOpen = (options: Electron.OpenDialogOptions) => {
    const parent = BrowserWindow.getFocusedWindow();
    return parent ? dialog.showOpenDialog(parent, options) : dialog.showOpenDialog(options);
  };
  scientificStudio.renderFigure.provider(renderScientificFigure);
  scientificStudio.selectFigureImage.provider(async () => {
    const selected = await showOpen({
      properties: ['openFile'],
      filters: [{ name: 'PNG / JPEG / TIFF / BMP', extensions: ['png', 'jpg', 'jpeg', 'tif', 'tiff', 'bmp'] }],
    });
    const file = selected.filePaths[0];
    if (selected.canceled || !file) return null;
    if ((await fs.stat(file)).size > 32 * 1024 ** 2) throw new Error('FIGURE_IMAGE_TOO_LARGE');
    const image = nativeImage.createFromPath(file);
    const { width, height } = image.getSize();
    if (image.isEmpty() || width * height > 16000000) throw new Error('FIGURE_IMAGE_TOO_LARGE');
    return { data: image.toDataURL(), name: path.basename(file) };
  });
  scientificStudio.saveAnalysis.provider(async ({ name, notebook }) => {
    if (!/^[\w-]+\.ipynb$/.test(name) || Buffer.byteLength(notebook, 'utf8') > 64 * 1024 ** 2)
      throw new Error('INVALID_ANALYSIS_EXPORT');
    const parsed: unknown = JSON.parse(notebook);
    if (!parsed || typeof parsed !== 'object' || !('nbformat' in parsed) || parsed.nbformat !== 4)
      throw new Error('INVALID_NOTEBOOK');
    const destination = await showOpen({ properties: ['openDirectory'] });
    if (destination.canceled || !destination.filePaths[0]) return null;
    const directory = await fs.mkdtemp(path.join(destination.filePaths[0], 'studio-analysis-'));
    try {
      await fs.writeFile(path.join(directory, name), notebook, { flag: 'wx' });
      return directory;
    } catch (error) {
      await fs.unlink(path.join(directory, name)).catch((): void => undefined);
      await fs.rmdir(directory).catch((): void => undefined);
      throw error;
    }
  });
  scientificStudio.searchKaggle.provider(async ({ search, sort }) => {
    const result = await kaggle.search(search, sort);
    datasets.clear();
    for (const dataset of result) datasets.set(dataset.ref, dataset);
    return result;
  });
  scientificStudio.kaggleFiles.provider(({ ref }) => kaggle.files(ref));
  scientificStudio.importKaggle.provider(async ({ dataset, file }) => {
    const trusted = datasets.get(dataset.ref);
    if (!trusted) throw new Error('KAGGLE_SELECTION_EXPIRED');
    const destination = await showOpen({ properties: ['openDirectory'] });
    if (destination.canceled || !destination.filePaths[0]) return null;
    const text = await kaggle.download(trusted, file);
    const name = path.basename(file);
    const provenance = {
      platform: 'kaggle',
      dataset: trusted.ref,
      version: trusted.version,
      owner: trusted.owner,
      license: trusted.license,
      retrievedAt: new Date().toISOString(),
      originalFileName: file,
    };
    const directory = await fs.mkdtemp(path.join(destination.filePaths[0], 'studio-dataset-'));
    try {
      await fs.writeFile(path.join(directory, name), text, { flag: 'wx' });
      await fs.writeFile(path.join(directory, 'dataset-provenance.json'), JSON.stringify(provenance, null, 2), {
        flag: 'wx',
      });
      return { text, name, provenance, directory };
    } catch (error) {
      await Promise.all(
        [name, 'dataset-provenance.json'].map((entry) =>
          fs.unlink(path.join(directory, entry)).catch((): void => undefined)
        )
      );
      await fs.rmdir(directory).catch((): void => undefined);
      throw error;
    }
  });
  scientificStudio.selectResults.provider(async () => {
    const selected = await showOpen({
      properties: ['openFile', 'multiSelections'],
      filters: [
        {
          name: 'CSV / JSON / SVG / PNG / PDF / IPYNB',
          extensions: ['csv', 'tsv', 'json', 'svg', 'png', 'pdf', 'ipynb', 'md', 'txt', 'pkl', 'joblib', 'h5', 'onnx'],
        },
      ],
    });
    if (selected.canceled || !selected.filePaths.length) return null;
    if (selected.filePaths.length > 100) throw new Error('TOO_MANY_RESULT_FILES');
    const files = await Promise.all(
      selected.filePaths.map(async (file) => ({ name: path.basename(file), size: (await fs.stat(file)).size }))
    );
    let provenance: Record<string, unknown> | null = null;
    const provenancePath = selected.filePaths.find((file) => path.basename(file) === 'provenance.json');
    if (provenancePath && (await fs.stat(provenancePath)).size < 1024 * 1024) {
      try {
        const parsed: unknown = JSON.parse(await fs.readFile(provenancePath, 'utf8'));
        if (
          parsed &&
          typeof parsed === 'object' &&
          'schema' in parsed &&
          parsed.schema === 'open-lecturer.scientific-analysis/v1'
        )
          provenance = parsed as Record<string, unknown>;
      } catch {
        /* A malformed sidecar does not prevent importing raw results. */
      }
    }
    const token = randomUUID();
    selections.clear();
    selections.set(token, selected.filePaths);
    return { token, files, provenance };
  });
  scientificStudio.importResults.provider(async ({ token, runtime }) => {
    const files = selections.get(token);
    if (!files) throw new Error('RESULT_SELECTION_EXPIRED');
    if (!['local', 'jupyter', 'colab', 'kaggle'].includes(runtime)) throw new Error('INVALID_RUNTIME');
    const destination = await showOpen({ properties: ['openDirectory'] });
    if (destination.canceled || !destination.filePaths[0]) return null;
    const result = await importStudioResults(files, destination.filePaths[0], runtime);
    selections.delete(token);
    return result;
  });
}
