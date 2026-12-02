import { describe, expect, it } from 'vitest';
import {
  buildBeamerSource,
  createEmptyDeck,
  escapeLatex,
  presentationFileName,
} from '@/renderer/pages/presentation/deck';

describe('presentation deck', () => {
  it('escapes LaTeX special characters', () => {
    expect(escapeLatex('100% & #1_$x')).toBe('100\\% \\& \\#1\\_\\$x');
  });

  it('builds a beamer frame per content slide with notes', () => {
    const source = buildBeamerSource({
      title: 'Study',
      audience: 'Class',
      slides: [
        { id: 'a', layout: 'title', title: 'Hello', content: [], notes: '' },
        { id: 'b', layout: 'content', title: 'Results', content: ['One', 'Two'], notes: 'Explain' },
      ],
    });
    expect(source).toContain('\\documentclass{beamer}');
    expect(source).toContain('\\title{Study}');
    expect(source).toContain('\\author{Class}');
    expect(source).toContain('\\begin{frame}{Results}');
    expect(source).toContain('\\item One');
    expect(source).toContain('\\item Two');
    expect(source).toContain('\\note{Explain}');
    expect(source).toContain('\\end{document}');
  });

  it('emits a title frame for an empty deck', () => {
    const source = buildBeamerSource({ ...createEmptyDeck(), title: 'Empty' });
    expect(source).toContain('\\begin{frame}');
    expect(source).toContain('Empty');
  });

  it('builds a safe pptx file name', () => {
    expect(presentationFileName({ ...createEmptyDeck(), title: 'My Deck: 2026' })).toBe('My-Deck-2026.pptx');
    expect(presentationFileName({ ...createEmptyDeck(), title: '   ' })).toBe('presentation.pptx');
  });
});
