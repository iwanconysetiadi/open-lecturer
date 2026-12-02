import { describe, it, expect, afterEach } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { importStudioResults } from '@process/services/studio/results';

const temporary: string[] = [];
afterEach(async () => {
  for (const directory of temporary.splice(0)) await fs.rm(directory, { recursive: true, force: true });
});
async function setup() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'studio-test-'));
  temporary.push(root);
  const project = path.join(root, 'project');
  await fs.mkdir(project);
  const file = path.join(root, 'results.csv');
  await fs.writeFile(file, 'x,y\n1,2');
  return { root, project, file };
}

describe('import Studio results', () => {
  it('copies selected results and persists import provenance without modifying originals', async () => {
    const { project, file } = await setup();
    const result = await importStudioResults([file], project, 'colab');
    expect(await fs.readFile(file, 'utf8')).toBe('x,y\n1,2');
    expect(JSON.parse(await fs.readFile(path.join(result.directory, 'studio-import.json'), 'utf8'))).toMatchObject({
      reportedRuntime: 'colab',
      files: [{ originalFileName: 'results.csv' }],
    });
  });
  it('uses a fresh folder instead of overwriting existing project data', async () => {
    const { project, file } = await setup();
    await fs.writeFile(path.join(project, 'results.csv'), 'original');
    await importStudioResults([file], project, 'local');
    expect(await fs.readFile(path.join(project, 'results.csv'), 'utf8')).toBe('original');
  });
  it('rejects colliding basenames', async () => {
    const { root, project, file } = await setup();
    await fs.mkdir(path.join(root, 'another'));
    const other = path.join(root, 'another', 'results.csv');
    await fs.writeFile(other, 'different');
    await expect(importStudioResults([file, other], project, 'colab')).rejects.toThrow('DUPLICATE_RESULT_NAME');
  });
  it('rejects directories before creating any project output', async () => {
    const { root, project } = await setup();
    await expect(importStudioResults([root], project, 'local')).rejects.toThrow('RESULT_MUST_BE_FILE');
    expect(await fs.readdir(project)).toEqual([]);
  });
  it('rejects an empty selection', async () => {
    const { project } = await setup();
    await expect(importStudioResults([], project, 'local')).rejects.toThrow('INVALID_RESULT_SELECTION');
  });
});
