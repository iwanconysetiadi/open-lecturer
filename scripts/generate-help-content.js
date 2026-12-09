#!/usr/bin/env node
/**
 * Build the in-app Help data from the MkDocs source in docs/help/content.
 *
 * Authors write Markdown (and can preview it with MkDocs). This script turns
 * every `<locale>/<article>.md` into the structured JSON the native Help
 * workspace renders. Run it after editing documentation:
 *
 *   bun run help:build
 *
 * Pass --check to verify the generated file is up to date without writing it.
 */
const fs = require('node:fs');
const path = require('node:path');
const yaml = require('js-yaml');

const ROOT = process.cwd();
const CONTENT_DIR = path.join(ROOT, 'docs/help/content');
const OUTPUT = path.join(ROOT, 'packages/desktop/src/renderer/pages/settings/HelpSettings/helpContent.generated.json');
const ROUTES_OUTPUT = path.join(
  ROOT,
  'packages/desktop/src/renderer/pages/settings/HelpSettings/helpRoutes.generated.json'
);
const APP_VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;

const CATEGORY_IDS = new Set([
  'start',
  'workspaces',
  'studios',
  'references',
  'collaboration',
  'settings',
  'tutorials',
  'support',
]);
const CALLOUT_LABELS = { note: 'Note', tip: 'Tip', important: 'Important', warning: 'Warning' };

function readFrontmatter(source, file) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) throw new Error(`Missing frontmatter: ${file}`);
  const data = yaml.load(match[1]);
  if (!data || typeof data !== 'object') throw new Error(`Invalid frontmatter: ${file}`);
  return { data, body: source.slice(match[0].length) };
}

/** Convert MkDocs admonitions into blockquotes ReactMarkdown can render. */
function convertAdmonitions(markdown) {
  const lines = markdown.split('\n');
  const out = [];

  for (let index = 0; index < lines.length; index += 1) {
    const match = lines[index].match(/^!!!\s+([a-zA-Z]+)(?:\s+"([^"]*)")?\s*$/);
    if (!match) {
      out.push(lines[index]);
      continue;
    }

    const kind = match[1].toLowerCase();
    const label = match[2] || CALLOUT_LABELS[kind] || 'Note';
    const body = [];

    index += 1;
    while (index < lines.length) {
      const line = lines[index];
      if (line.trim() === '') {
        const next = lines[index + 1];
        if (next && next.startsWith('    ')) {
          body.push('');
          index += 1;
          continue;
        }
        break;
      }
      if (!line.startsWith('    ')) break;
      body.push(line.slice(4));
      index += 1;
    }
    index -= 1;

    while (body.length > 0 && body[0] === '') body.shift();
    while (body.length > 0 && body[body.length - 1] === '') body.pop();

    if (body.length === 0) {
      out.push(`> **${label}:**`);
      continue;
    }

    out.push(`> **${label}:** ${body[0]}`);
    for (const line of body.slice(1)) {
      out.push(line ? `> ${line}` : '>');
    }
  }

  return out.join('\n');
}

function splitSections(body) {
  const lines = body.split('\n');
  const raw = [{ title: '', lines: [] }];
  let inFence = false;

  for (const line of lines) {
    if (line.trimStart().startsWith('```')) inFence = !inFence;
    if (!inFence && line.startsWith('## ')) {
      raw.push({ title: line.slice(3).trim(), lines: [] });
      continue;
    }
    raw[raw.length - 1].lines.push(line);
  }

  return raw
    .map((section) => ({
      title: section.title,
      markdown: convertAdmonitions(section.lines.join('\n').trim()),
    }))
    .filter((section) => section.title || section.markdown);
}

function stripMarkdown(markdown) {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/^[-*]\s+/gm, '')
    .replace(/^\d+\.\s+/gm, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function toArticle(locale, file) {
  const source = fs.readFileSync(file, 'utf8');
  const { data, body } = readFrontmatter(source, file);
  const id = typeof data.id === 'string' ? data.id.trim() : '';
  const title = typeof data.title === 'string' ? data.title.trim() : '';
  const summary = typeof data.summary === 'string' ? data.summary.trim() : '';
  const category = typeof data.category === 'string' ? data.category.trim() : '';
  const order = Number(data.order);

  if (!id) throw new Error(`Missing id: ${file}`);
  if (!title) throw new Error(`Missing title: ${file}`);
  if (!summary) throw new Error(`Missing summary: ${file}`);
  if (!CATEGORY_IDS.has(category)) throw new Error(`Unknown category "${category}": ${file}`);
  if (!Number.isFinite(order)) throw new Error(`Missing numeric order: ${file}`);

  const sections = splitSections(body);
  if (sections.length === 0) throw new Error(`Empty article: ${file}`);
  const keywordSource = Array.isArray(data.keywords)
    ? data.keywords
    : typeof data.keywords === 'string'
      ? data.keywords.split(',')
      : [];
  const keywords = keywordSource.map((keyword) => String(keyword).trim()).filter(Boolean);
  const explicitRelated = Array.isArray(data.related)
    ? data.related.map((related) => String(related).trim()).filter(Boolean)
    : [];
  const searchText = [
    title,
    summary,
    ...keywords,
    ...sections.map((section) => `${section.title} ${stripMarkdown(section.markdown)}`),
  ]
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    id,
    order,
    category,
    ...(typeof data.route === 'string' && data.route.trim() ? { route: data.route.trim() } : {}),
    title,
    summary,
    keywords,
    related: explicitRelated,
    sections,
    searchText,
    locale,
  };
}

function loadLocale(locale) {
  const dir = path.join(CONTENT_DIR, locale);
  if (!fs.existsSync(dir)) return [];

  const articles = fs
    .readdirSync(dir)
    .filter((name) => name.endsWith('.md') && name !== 'index.md')
    .map((name) => toArticle(locale, path.join(dir, name)))
    .sort((left, right) => left.order - right.order);

  const ids = new Set();
  const orders = new Set();
  for (const article of articles) {
    if (ids.has(article.id)) throw new Error(`Duplicate article id "${article.id}" in ${locale}`);
    if (orders.has(article.order)) throw new Error(`Duplicate order ${article.order} in ${locale}`);
    ids.add(article.id);
    orders.add(article.order);
  }

  for (const article of articles) {
    const explicit = article.related.filter((id) => id !== article.id && ids.has(id));
    const siblings = articles.filter((other) => other.id !== article.id && other.category === article.category);
    const candidates = siblings.length > 0 ? siblings : articles.filter((other) => other.id !== article.id);
    article.related =
      explicit.length > 0
        ? explicit.slice(0, 3)
        : candidates
            .toSorted(
              (left, right) =>
                Math.abs(left.order - article.order) - Math.abs(right.order - article.order) || left.order - right.order
            )
            .slice(0, 3)
            .map((other) => other.id);
  }

  return articles;
}

function main() {
  if (!fs.existsSync(CONTENT_DIR)) {
    console.error(`Help content directory not found: ${CONTENT_DIR}`);
    process.exit(1);
  }

  const locales = fs
    .readdirSync(CONTENT_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  const bundle = { version: APP_VERSION, defaultLocale: 'en', locales: {} };
  for (const locale of locales) {
    const articles = loadLocale(locale);
    if (articles.length === 0) continue;
    bundle.locales[locale] = { articles };
    console.log(`${locale}: ${articles.length} articles`);
  }

  if (!bundle.locales.en) {
    console.error('Missing required en content');
    process.exit(1);
  }

  const routeEntries = {};
  const routeCandidates = bundle.locales.en.articles.toSorted((left, right) => {
    const leftTutorial = left.category === 'tutorials' ? 1 : 0;
    const rightTutorial = right.category === 'tutorials' ? 1 : 0;
    return leftTutorial - rightTutorial || left.order - right.order;
  });
  for (const article of routeCandidates) {
    if (article.route && !routeEntries[article.route]) routeEntries[article.route] = article.id;
  }
  // A few routes are documented by more than one article; choose the page
  // guide over an introductory or tutorial article.
  const routeOverrides = {
    '/guid': 'new-task',
    '/home': 'home',
    '/settings/model': 'providers',
  };
  for (const [route, id] of Object.entries(routeOverrides)) {
    if (bundle.locales.en.articles.some((article) => article.id === id)) routeEntries[route] = id;
  }
  const routes = Object.fromEntries(Object.entries(routeEntries).sort(([left], [right]) => left.localeCompare(right)));

  const serialized = `${JSON.stringify(bundle, null, 2)}\n`;
  const routesSerialized = `${JSON.stringify(routes, null, 2)}\n`;
  const check = process.argv.includes('--check');

  if (check) {
    const current = fs.existsSync(OUTPUT) ? fs.readFileSync(OUTPUT, 'utf8') : '';
    const currentRoutes = fs.existsSync(ROUTES_OUTPUT) ? fs.readFileSync(ROUTES_OUTPUT, 'utf8') : '';
    if (current !== serialized || currentRoutes !== routesSerialized) {
      console.error('Help content is out of date. Run: bun run help:build');
      process.exit(1);
    }
    console.log('Help content is up to date');
    return;
  }

  fs.writeFileSync(OUTPUT, serialized);
  fs.writeFileSync(ROUTES_OUTPUT, routesSerialized);
  console.log(`Wrote ${path.relative(ROOT, OUTPUT)}`);
  console.log(`Wrote ${path.relative(ROOT, ROUTES_OUTPUT)}`);
}

main();
