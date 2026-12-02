import { constants } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';

/** Copy user-selected result files into a fresh project subdirectory, preserving originals. */
export async function importStudioResults(
  paths: string[],
  destination: string,
  runtime: string
): Promise<{ directory: string; files: string[] }> {
  if (!paths.length || paths.length > 100) throw new Error('INVALID_RESULT_SELECTION');
  const names = paths.map((file) => path.basename(file));
  if (new Set(names.map((name) => name.toLowerCase())).size !== names.length) throw new Error('DUPLICATE_RESULT_NAME');
  if (names.some((name) => name.toLowerCase() === 'studio-import.json')) throw new Error('RESERVED_RESULT_NAME');
  const sizes = await Promise.all(
    paths.map(async (file) => {
      const stat = await fs.lstat(file);
      if (!stat.isFile() || stat.isSymbolicLink()) throw new Error('RESULT_MUST_BE_FILE');
      return stat.size;
    })
  );
  if (sizes.reduce((sum, size) => sum + size, 0) > 1024 ** 3) throw new Error('RESULTS_TOO_LARGE');
  const directory = await fs.mkdtemp(path.join(destination, 'studio-results-'));
  try {
    for (let index = 0; index < paths.length; index += 1) {
      await fs.copyFile(paths[index], path.join(directory, names[index]), constants.COPYFILE_EXCL);
    }
    await fs.writeFile(
      path.join(directory, 'studio-import.json'),
      JSON.stringify(
        {
          schema: 'open-lecturer.studio-import/v1',
          importedAt: new Date().toISOString(),
          reportedRuntime: runtime,
          executionProvenance: names.includes('provenance.json') ? 'provenance.json' : null,
          files: names.map((name, index) => ({ originalFileName: name, size: sizes[index] })),
        },
        null,
        2
      ),
      { flag: 'wx' }
    );
    return { directory, files: [...names, 'studio-import.json'] };
  } catch (error) {
    // Only remove files created by this import; never recurse into a user-selected directory.
    await Promise.all(
      [...names, 'studio-import.json'].map((name) => fs.unlink(path.join(directory, name)).catch((): void => undefined))
    );
    await fs.rmdir(directory).catch((): void => undefined);
    throw error;
  }
}
