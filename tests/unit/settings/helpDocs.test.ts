import fs from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';
import { describe, expect, it } from 'vitest';

const helpDir = path.resolve(process.cwd(), 'docs/help');
const contentDir = path.join(helpDir, 'content');
const config = yaml.load(fs.readFileSync(path.join(helpDir, 'mkdocs.yml'), 'utf8')) as { nav?: unknown };

function collectNavFiles(node: unknown, files: string[] = []): string[] {
  if (typeof node === 'string') {
    if (node.endsWith('.md')) files.push(node);
    return files;
  }
  if (Array.isArray(node)) {
    node.forEach((item) => collectNavFiles(item, files));
    return files;
  }
  if (node && typeof node === 'object') {
    Object.values(node).forEach((value) => collectNavFiles(value, files));
  }
  return files;
}

function listArticles(locale: string): string[] {
  return fs
    .readdirSync(path.join(contentDir, locale))
    .filter((file) => file.endsWith('.md') && file !== 'index.md')
    .toSorted();
}

describe('MkDocs Help navigation', () => {
  const navFiles = collectNavFiles(config.nav).toSorted();
  const navArticles = navFiles.filter((file) => file !== 'index.md');

  it('lists every article in both locales exactly once', () => {
    expect(new Set(navFiles).size, 'duplicate nav entries').toBe(navFiles.length);
    for (const locale of ['en', 'id']) {
      expect(navArticles, `${locale} nav`).toEqual(listArticles(locale));
      expect(navFiles).toContain('index.md');
    }
  });

  it('does not point at missing files', () => {
    for (const file of navFiles) {
      for (const locale of ['en', 'id']) {
        expect(fs.existsSync(path.join(contentDir, locale, file)), `${locale}/${file}`).toBe(true);
      }
    }
  });
});
