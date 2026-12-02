export type SlideLayout = 'title' | 'content' | 'section';

export type PresentationSlide = {
  id: string;
  layout: SlideLayout;
  title: string;
  content: string[];
  notes: string;
};

export type PresentationDeck = {
  title: string;
  audience: string;
  slides: PresentationSlide[];
};

function newSlideId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `slide-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function createSlide(layout: SlideLayout = 'content', title = ''): PresentationSlide {
  return {
    id: newSlideId(),
    layout,
    title,
    content: [],
    notes: '',
  };
}

export function createEmptyDeck(): PresentationDeck {
  return {
    title: '',
    audience: '',
    slides: [createSlide('title')],
  };
}

/** Safe download name for the PPTX export. */
export function presentationFileName(deck: PresentationDeck): string {
  const stem = deck.title
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${stem || 'presentation'}.pptx`;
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

/** Escape user text so it can be embedded in a LaTeX document. */
export function escapeLatex(value: string): string {
  return value.replace(/[\\{}$&%#_^~]/g, (character) => LATEX_ESCAPES[character]);
}

function frameTitle(value: string): string {
  return escapeLatex(value.trim() || ' ');
}

/**
 * Build a Beamer document from the deck. This is the export format: compile it
 * with the authoring LaTeX engine to get a PDF.
 */
export function buildBeamerSource(deck: PresentationDeck): string {
  const title = deck.title.trim() || 'Presentation';
  const audience = deck.audience.trim();
  const lines: string[] = ['\\documentclass{beamer}', '\\usetheme{default}', `\\title{${escapeLatex(title)}}`];

  if (audience) {
    lines.push(`\\author{${escapeLatex(audience)}}`);
  }

  lines.push('\\begin{document}', '');

  if (deck.slides.length === 0) {
    lines.push('\\begin{frame}', `\\begin{center}{\\Large ${escapeLatex(title)}}\\end{center}`, '\\end{frame}', '');
  }

  for (const slide of deck.slides) {
    if (slide.layout === 'title') {
      lines.push('\\begin{frame}', '\\begin{center}');
      lines.push(`{\\Large ${escapeLatex(slide.title.trim() || title)}}`);
      if (audience) {
        lines.push('\\vspace{1em}', escapeLatex(audience));
      }
      lines.push('\\end{center}', '\\end{frame}', '');
      continue;
    }

    if (slide.layout === 'section') {
      const sectionTitle = frameTitle(slide.title);
      lines.push(`\\section{${sectionTitle}}`, `\\begin{frame}{${sectionTitle}}`, '\\end{frame}', '');
      continue;
    }

    lines.push(`\\begin{frame}{${frameTitle(slide.title)}}`);
    const bullets = slide.content.map((line) => line.trim()).filter(Boolean);
    if (bullets.length > 0) {
      lines.push('\\begin{itemize}');
      for (const bullet of bullets) {
        lines.push(`\\item ${escapeLatex(bullet)}`);
      }
      lines.push('\\end{itemize}');
    }
    if (slide.notes.trim()) {
      lines.push(`\\note{${escapeLatex(slide.notes)}}`);
    }
    lines.push('\\end{frame}', '');
  }

  lines.push('\\end{document}', '');
  return lines.join('\n');
}
