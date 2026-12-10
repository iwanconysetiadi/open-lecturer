import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import release from './release.json';

const appPackage = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as {
  version: string;
};

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: './',
  define: { __DESKTOP_RELEASE__: JSON.stringify({ ...release, version: appPackage.version }) },
  server: { port: 4173 },
  build: { outDir: 'dist', target: 'es2022' },
});
