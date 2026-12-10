import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { existsSync, readFileSync } from 'node:fs';
import release from './release.json';

// Prefer the desktop app's version when built inside the monorepo; fall back to this package.
const appPackageUrl = new URL('../../package.json', import.meta.url);
const versionSource = existsSync(appPackageUrl) ? appPackageUrl : new URL('./package.json', import.meta.url);
const appPackage = JSON.parse(readFileSync(versionSource, 'utf8')) as {
  version: string;
};

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: './',
  define: { __DESKTOP_RELEASE__: JSON.stringify({ ...release, version: appPackage.version }) },
  server: { port: 4173 },
  build: { outDir: 'dist', target: 'es2022' },
});
