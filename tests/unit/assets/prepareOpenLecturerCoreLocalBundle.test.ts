import { describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const { prepareOpenLecturerCore } = require('../../../packages/shared-scripts/src/prepare-open-lecturer-core');

describe('prepare-open-lecturer-core local bundle input', () => {
  it('hard fails local bundle input that lacks managed-resources manifest', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'open-lecturer-local-bundle-'));
    const projectRoot = join(tmp, 'project');
    const localBundle = join(tmp, 'bundle');
    mkdirSync(join(localBundle, 'managed-resources'), { recursive: true });
    writeFileSync(join(localBundle, 'open-lecturer-core.exe'), '');

    const previous = process.env.OPEN_LECTURER_BACKEND_LOCAL_BUNDLE_DIR;
    process.env.OPEN_LECTURER_BACKEND_LOCAL_BUNDLE_DIR = localBundle;
    try {
      expect(() =>
        prepareOpenLecturerCore({
          projectRoot,
          platform: 'win32',
          arch: 'x64',
          version: 'v0.1.46',
        })
      ).toThrow(/managed-resources\/manifest\.json/);
    } finally {
      if (previous === undefined) delete process.env.OPEN_LECTURER_BACKEND_LOCAL_BUNDLE_DIR;
      else process.env.OPEN_LECTURER_BACKEND_LOCAL_BUNDLE_DIR = previous;
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
