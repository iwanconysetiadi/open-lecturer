import PptxGenJS from 'pptxgenjs';
import type { PresentationDeck } from './deck';

/** Build a 16:9 PPTX from the deck. Runs in the renderer (browser build). */
export async function buildPptxBlob(deck: PresentationDeck): Promise<Blob> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';

  const titleText = deck.title.trim() || 'Presentation';
  const titleSlide = pptx.addSlide();
  titleSlide.addText(titleText, {
    x: 0.5,
    y: 2.1,
    w: 9,
    h: 1.2,
    fontSize: 32,
    bold: true,
    align: 'center',
  });
  if (deck.audience.trim()) {
    titleSlide.addText(deck.audience.trim(), {
      x: 0.5,
      y: 3.3,
      w: 9,
      h: 0.6,
      fontSize: 18,
      align: 'center',
      color: '666666',
    });
  }

  for (const slide of deck.slides) {
    // The deck metadata already produced the title slide.
    if (slide.layout === 'title') continue;

    const target = pptx.addSlide();

    if (slide.layout === 'section') {
      target.addText(slide.title.trim() || 'Section', {
        x: 0.5,
        y: 2.3,
        w: 9,
        h: 1,
        fontSize: 30,
        bold: true,
        align: 'center',
      });
      continue;
    }

    target.addText(slide.title.trim() || ' ', {
      x: 0.5,
      y: 0.4,
      w: 9,
      h: 0.8,
      fontSize: 26,
      bold: true,
    });

    const bullets = slide.content.map((line) => line.trim()).filter(Boolean);
    if (bullets.length > 0) {
      target.addText(
        bullets.map((text) => ({ text, options: { bullet: true } })),
        { x: 0.6, y: 1.4, w: 8.8, h: 4.2, fontSize: 18 }
      );
    }

    if (slide.notes.trim()) {
      target.addNotes(slide.notes.trim());
    }
  }

  return (await pptx.write({ outputType: 'blob' })) as Blob;
}

export function downloadPresentationFile(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}
