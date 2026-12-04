import { createSlide, type PresentationDeck, type SlideLayout } from './deck';

/** Parse structured deck JSON or a Markdown outline without executing source content. */
export function importDeck(content: string, fileName: string, invalidMessage: string): PresentationDeck {
  if (/\.json$/i.test(fileName)) {
    let value: unknown;
    try {
      value = JSON.parse(content);
    } catch {
      throw new Error(invalidMessage);
    }
    if (!value || typeof value !== 'object') throw new Error(invalidMessage);
    const record = value as Record<string, unknown>;
    if (
      typeof record.title !== 'string' ||
      !Array.isArray(record.slides) ||
      record.slides.length === 0 ||
      record.slides.length > 500
    ) {
      throw new Error(invalidMessage);
    }
    if (record.audience !== undefined && typeof record.audience !== 'string') throw new Error(invalidMessage);
    const slides = record.slides.map((entry: unknown) => {
      if (!entry || typeof entry !== 'object') throw new Error(invalidMessage);
      const slide = entry as Record<string, unknown>;
      if (
        typeof slide.title !== 'string' ||
        !['title', 'content', 'section'].includes(String(slide.layout)) ||
        !Array.isArray(slide.content) ||
        !slide.content.every((line: unknown) => typeof line === 'string') ||
        (slide.notes !== undefined && typeof slide.notes !== 'string')
      )
        throw new Error(invalidMessage);
      return {
        ...createSlide(slide.layout as SlideLayout, slide.title),
        content: slide.content as string[],
        notes: (slide.notes as string | undefined) ?? '',
      };
    });
    return { title: record.title, audience: (record.audience as string | undefined) ?? '', slides };
  }

  const title = /^#\s+(.+)$/m.exec(content)?.[1]?.trim() || fileName.replace(/\.[^.]+$/, '');
  const slides: PresentationDeck['slides'] = [];
  let current = createSlide('content', title);
  for (const line of content.split(/\r?\n/)) {
    if (/^#\s+/.test(line)) continue;
    if (/^##\s+/.test(line) || /^---\s*$/.test(line)) {
      if (current.content.length || slides.length) slides.push(current);
      current = createSlide(
        'content',
        line
          .replace(/^##\s+/, '')
          .replace(/^---\s*$/, '')
          .trim()
      );
    } else if (line.trim()) {
      current.content.push(line.replace(/^\s*[-*+]\s+/, ''));
    }
  }
  if (current.content.length || current.title) slides.push(current);
  if (!slides.length || slides.length > 500) throw new Error(invalidMessage);
  return { title, audience: '', slides };
}
