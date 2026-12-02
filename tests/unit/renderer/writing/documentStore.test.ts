import { describe, expect, it } from 'vitest';
import {
  createDocument,
  documentToLatex,
  outlineFromMarkdown,
  wordCount,
} from '@/renderer/pages/writing/documentStore';

describe('writing document store', () => {
  it('counts words without markdown punctuation noise', () => {
    expect(wordCount('Hello world\n\n# Title')).toBe(3);
  });

  it('extracts a heading outline', () => {
    expect(outlineFromMarkdown('# A\nbody\n### B')).toEqual([
      { level: 1, text: 'A' },
      { level: 3, text: 'B' },
    ]);
  });

  it('converts headings and body into a LaTeX article', () => {
    const latex = documentToLatex({
      ...createDocument(),
      title: 'Draft',
      markdown: '# Intro\n\nBody text',
    });
    expect(latex).toContain('\\title{Draft}');
    expect(latex).toContain('\\section{Intro}');
    expect(latex).toContain('Body text');
    expect(latex).toContain('\\end{document}');
  });
});
