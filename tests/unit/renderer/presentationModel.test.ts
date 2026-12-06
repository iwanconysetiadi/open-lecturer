import { describe, expect, it } from 'vitest';
import type { ProjectSourceFile } from '@renderer/components/workspace/ProjectSourceBrowser';
import {
  beamerRootPriority,
  fileIdentity,
  isSlidesFile,
  isTexFile,
  normalizedPath,
} from '@renderer/pages/presentation/presentationModel';

const file = (relativePath: string, peId = 'pe-1'): ProjectSourceFile =>
  ({
    peId,
    name: relativePath.split('/').pop() ?? relativePath,
    relativePath,
  }) as ProjectSourceFile;

describe('presentationModel', () => {
  it('normalizes Windows paths and drops the leading ./', () => {
    expect(normalizedPath('.\\slides\\main.tex')).toBe('slides/main.tex');
    expect(normalizedPath('./slides/intro.tex')).toBe('slides/intro.tex');
  });

  it('detects files inside a slides directory', () => {
    expect(isSlidesFile(file('slides/intro.tex'))).toBe(true);
    expect(isSlidesFile(file('deck/slides/intro.tex'))).toBe(true);
    expect(isSlidesFile(file('manuscript/intro.tex'))).toBe(false);
    expect(isSlidesFile(file('slides-notes/intro.tex'))).toBe(false);
  });

  it('detects tex files case-insensitively', () => {
    expect(isTexFile(file('slides/MAIN.TEX'))).toBe(true);
    expect(isTexFile(file('slides/notes.md'))).toBe(false);
  });

  it('orders beamer roots by conventional names', () => {
    const sorted = [
      file('slides/other.tex'),
      file('slides/presentation.tex'),
      file('slides/slides.tex'),
      file('slides/main.tex'),
    ].toSorted((left, right) => beamerRootPriority(left) - beamerRootPriority(right));

    expect(sorted.map((entry) => entry.name)).toEqual(['main.tex', 'slides.tex', 'presentation.tex', 'other.tex']);
  });

  it('builds a stable identity from the project entry and path', () => {
    expect(fileIdentity(file('.\\slides\\main.tex', 'pe-9'))).toBe('pe-9:slides/main.tex');
  });
});
