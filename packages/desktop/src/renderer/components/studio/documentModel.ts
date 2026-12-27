import type { LatexDiagnosticDto } from '@/common/adapter/ipcBridge';
import type { ProjectSourceFile } from '@renderer/components/workspace/ProjectSourceBrowser';

export type AssetKind = 'manuscript' | 'figures' | 'tables' | 'references' | 'data' | 'templates' | 'other';
export type DocumentItem = { title: string; line: number; level: number };
export type FileTreeNode = { key: string; title: string; file?: ProjectSourceFile; children?: FileTreeNode[] };

export const normalizedPath = (path: string): string => path.replaceAll('\\', '/').replace(/^\.\//, '');
export const fileIdentity = (file: ProjectSourceFile): string => `${file.peId}:${file.relativePath}`;
export const fileName = (file: ProjectSourceFile): string =>
  normalizedPath(file.relativePath).split('/').pop() ?? file.name;

/** Assign each project file to one semantic group, without duplicate table/data rows. */
export function assetKind(file: ProjectSourceFile): AssetKind {
  const path = normalizedPath(file.relativePath).toLowerCase();
  const ext = path.split('.').pop();
  if (path.startsWith('.open-lecturer/')) return 'other';
  if (ext === 'bib') return 'references';
  if (ext && ['sty', 'cls', 'bst'].includes(ext)) return 'templates';
  if (/(^|\/)(tables?|tabular)\//.test(path) && ext && ['tex', 'csv', 'tsv', 'xlsx', 'xls'].includes(ext))
    return 'tables';
  if (ext === 'tex') return 'manuscript';
  if (ext && ['pdf', 'png', 'jpg', 'jpeg', 'svg', 'webp', 'eps'].includes(ext)) return 'figures';
  if (ext && ['csv', 'tsv', 'xlsx', 'xls', 'json'].includes(ext)) return 'data';
  return 'other';
}

/** Build a hierarchy that keeps identically named files from different project roots separate. */
export function buildFileTree(files: ProjectSourceFile[]): FileTreeNode[] {
  const roots: FileTreeNode[] = [];
  for (const file of files) {
    let root = roots.find((node) => node.key === file.peId);
    if (!root) {
      root = { key: file.peId, title: file.rootName, children: [] };
      roots.push(root);
    }
    let nodes = root.children!;
    const parts = normalizedPath(file.relativePath).split('/');
    let parentKey = file.peId;
    for (const [index, part] of parts.entries()) {
      const key = `${parentKey}/${part}`;
      if (index === parts.length - 1) {
        nodes.push({ key: fileIdentity(file), title: part, file });
      } else {
        let folder = nodes.find((node) => node.key === key);
        if (!folder) {
          folder = { key, title: part, children: [] };
          nodes.push(folder);
        }
        nodes = folder.children!;
      }
      parentKey = key;
    }
  }
  const sort = (nodes: FileTreeNode[]): FileTreeNode[] =>
    nodes
      .toSorted((a, b) => Number(Boolean(b.children)) - Number(Boolean(a.children)) || a.title.localeCompare(b.title))
      .map((node) => ({ ...node, children: node.children ? sort(node.children) : undefined }));
  return sort(roots);
}

/** Extract navigation anchors from the active source, ignoring TeX line comments. */
export function documentStructure(source: string): {
  outline: DocumentItem[];
  labels: DocumentItem[];
  citations: string[];
} {
  const outline: DocumentItem[] = [];
  const labels: DocumentItem[] = [];
  const citations = new Set<string>();
  source.split('\n').forEach((raw, index) => {
    const line = raw.replace(/(?<!\\)%.*/, '');
    for (const match of line.matchAll(/\\(chapter|section|subsection|subsubsection)\*?(?:\[[^\]]*\])?\{([^}]+)\}/g)) {
      outline.push({
        title: match[2],
        line: index + 1,
        level: ['chapter', 'section', 'subsection', 'subsubsection'].indexOf(match[1]),
      });
    }
    for (const match of line.matchAll(/\\label\{([^}]+)\}/g))
      labels.push({ title: match[1], line: index + 1, level: 0 });
    for (const match of line.matchAll(/\\(?:cite\w*|parencite|textcite)\*?(?:\[[^\]]*\])*\{([^}]+)\}/g)) {
      match[1]
        .split(',')
        .map((key) => key.trim())
        .filter(Boolean)
        .forEach((key) => citations.add(key));
    }
  });
  return { outline, labels, citations: [...citations] };
}

/** Resolve compiler paths without guessing between ambiguous basename matches. */
export function diagnosticFile(
  diagnostic: LatexDiagnosticDto,
  files: ProjectSourceFile[],
  root: ProjectSourceFile | null
): ProjectSourceFile | null {
  if (!diagnostic.file) return root;
  const path = normalizedPath(diagnostic.file).toLowerCase();
  const candidates = files.filter((file) => !root || file.peId === root.peId);
  const exact = candidates.find((file) => normalizedPath(file.fullPath).toLowerCase() === path);
  if (exact) return exact;
  const rootPath = root ? normalizedPath(root.relativePath).split('/').slice(0, -1).join('/') : '';
  const relative = candidates.find(
    (file) => normalizedPath(file.relativePath).toLowerCase() === `${rootPath ? `${rootPath}/` : ''}${path}`
  );
  if (relative) return relative;
  const matches = candidates.filter((file) => {
    const candidate = normalizedPath(file.relativePath).toLowerCase();
    return candidate === path || candidate.endsWith(`/${path}`);
  });
  return matches.length === 1 ? matches[0] : null;
}

/** Read citation keys from a project BibTeX file; BibTeX directives are not citations. */
export function bibliographyKeys(source: string): string[] {
  return [
    ...new Set(
      [...source.matchAll(/^\s*@(?!comment\b|string\b|preamble\b)[\w-]+\s*[{(]\s*([^\s,]+)\s*,/gim)].map(
        (match) => match[1]
      )
    ),
  ];
}
