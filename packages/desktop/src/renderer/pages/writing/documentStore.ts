export type WritingDocument = {
  id: string;
  title: string;
  markdown: string;
  references: string[];
  createdAt: number;
  updatedAt: number;
};

const KEY_PREFIX = 'writing-documents-v1:';

function storage(): Storage | null {
  return typeof localStorage === 'undefined' ? null : localStorage;
}

function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `doc-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function writingStorageKey(projectId: string | null): string {
  return `${KEY_PREFIX}${projectId ?? 'global'}`;
}

export function loadDocuments(projectId: string | null): WritingDocument[] {
  const raw = storage()?.getItem(writingStorageKey(projectId));
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as WritingDocument[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveDocuments(projectId: string | null, documents: WritingDocument[]): void {
  try {
    storage()?.setItem(writingStorageKey(projectId), JSON.stringify(documents));
  } catch {
    // Quota exceeded or storage unavailable; the page still works in memory.
  }
}

export function createDocument(): WritingDocument {
  const now = Date.now();
  return {
    id: newId(),
    title: '',
    markdown: '# Untitled\n\n',
    references: [],
    createdAt: now,
    updatedAt: now,
  };
}

/** Rough word count for the editor footer. */
export function wordCount(markdown: string): number {
  const text = markdown.replace(/[#*_>`~[\]()!-]/g, ' ');
  return text.split(/\s+/).filter(Boolean).length;
}

export type DocumentOutlineEntry = { level: number; text: string };

/** Heading outline extracted from Markdown. */
export function outlineFromMarkdown(markdown: string): DocumentOutlineEntry[] {
  const outline: DocumentOutlineEntry[] = [];
  for (const line of markdown.split('\n')) {
    const match = line.match(/^(#{1,6})\s+(.+)$/);
    if (match) outline.push({ level: match[1].length, text: match[2].trim() });
  }
  return outline;
}

const LATEX_ESCAPES: Record<string, string> = {
  '\\': '\\textbackslash{}',
  '{': '\\{',
  '}': '\\}',
  $: '\\$',
  '&': '\\&',
  '%': '\\%',
  '#': '\\#',
  _: '\\_',
  '^': '\\textasciicircum{}',
  '~': '\\textasciitilde{}',
};

function escapeLatex(value: string): string {
  return value.replace(/[\\{}$&%#_^~]/g, (character) => LATEX_ESCAPES[character]);
}

/**
 * Simple Markdown-to-LaTeX article export. Headings become sections and the
 * remaining lines become paragraphs; it is intentionally not a full Markdown
 * converter.
 */
export function documentToLatex(document: WritingDocument): string {
  const lines = [
    '\\documentclass{article}',
    '\\usepackage{hyperref}',
    `\\title{${escapeLatex(document.title || 'Untitled')}}`,
    '\\begin{document}',
    '\\maketitle',
  ];

  for (const raw of document.markdown.split('\n')) {
    const heading = raw.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      const level = Math.min(heading[1].length, 3);
      const command = level === 1 ? 'section' : level === 2 ? 'subsection' : 'subsubsection';
      lines.push(`\\${command}{${escapeLatex(heading[2].trim())}}`);
      continue;
    }
    const trimmed = raw.trim();
    if (!trimmed) {
      lines.push('');
      continue;
    }
    lines.push(escapeLatex(trimmed));
  }

  lines.push('\\end{document}', '');
  return lines.join('\n');
}
