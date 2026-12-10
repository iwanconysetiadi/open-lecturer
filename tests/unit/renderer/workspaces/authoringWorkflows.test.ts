import { describe, expect, it } from 'vitest';
import type { ProjectSourceFile } from '@/renderer/components/workspace/ProjectSourceBrowser';
import {
  assetKind,
  bibliographyKeys,
  buildFileTree,
  diagnosticFile,
  documentStructure,
} from '@renderer/components/studio/documentModel';
import { buildPaperOrchestraBrief } from '@/renderer/pages/team/workflows/paperOrchestra';
import {
  DEFAULT_TEMPLATE_PREFERENCES,
  migrateTemplatePreferences,
  saveTemplate,
  setDefaultTemplate,
} from '@/renderer/pages/settings/ToolsSettings/templates/templatePreferences';
import type { AuthoringTemplatePreferences } from '@/common/adapter/ipcBridge';

const file = (path: string, root = 'project'): ProjectSourceFile => ({
  name: path.split(/[\\/]/).pop()!,
  relativePath: path,
  fullPath: `D:/Projects/${root}/${path}`,
  peId: root,
  rootName: root,
  rootPath: `D:/Projects/${root}`,
});

describe('LaTeX source navigation', () => {
  it('preserves nested Windows folders and separates project roots', () => {
    const tree = buildFileTree([
      file('chapters\\archive\\ch01.tex'),
      file('chapters\\ch01.tex'),
      file('main.tex', 'other'),
    ]);
    expect(tree).toHaveLength(2);
    expect(tree.find((node) => node.key === 'project')?.children?.[0].children?.[0].title).toBe('archive');
    expect(tree.find((node) => node.key === 'other')?.children?.[0].file?.relativePath).toBe('main.tex');
  });

  it('resolves a chapter diagnostic independently of the selected editor file', () => {
    const main = file('main.tex');
    const chapter = file('chapters\\ch01.tex');
    expect(
      diagnosticFile({ severity: 'error', message: 'Error', file: 'chapters/ch01.tex', line: 6 }, [main, chapter], main)
    ).toEqual(chapter);
    expect(diagnosticFile({ severity: 'error', message: 'Error', line: 6 }, [main, chapter], main)).toEqual(main);
  });

  it('does not jump to an arbitrary basename match in another folder', () => {
    const main = file('main.tex');
    expect(
      diagnosticFile(
        { severity: 'error', message: 'Error', file: 'ch01.tex' },
        [file('draft/ch01.tex'), file('archive/ch01.tex')],
        main
      )
    ).toBeNull();
  });

  it('ignores commented commands and extracts real labels and citation keys', () => {
    const result = documentStructure(
      '% \\section{Old}\n\\section{Methods} % \\label{hidden}\n\\label{sec:methods}\n\\cite[p. 2]{sourceA, sourceB}'
    );
    expect(result.outline).toEqual([{ title: 'Methods', line: 2, level: 1 }]);
    expect(result.labels.map((entry) => entry.title)).toEqual(['sec:methods']);
    expect(result.citations).toEqual(['sourceA', 'sourceB']);
  });

  it('classifies tables separately from data and excludes compiled output from figures', () => {
    expect(assetKind(file('tables/parameters.tex'))).toBe('tables');
    expect(assetKind(file('data/measurements.csv'))).toBe('data');
    expect(assetKind(file('.open-lecturer/latex-build/main.pdf'))).toBe('other');
  });

  it('extracts citation keys without treating BibTeX directives as publications', () => {
    expect(
      bibliographyKeys(
        '@string{journal = "Journal"}\n@article{smith2025, title={A {Nested} Title}}\n@comment{ignore,}\n@preamble{"header"}\n@book{bookKey, title={Book}}'
      )
    ).toEqual(['smith2025', 'bookKey']);
  });
});

describe('native Paper Orchestra brief', () => {
  const options = {
    brief: 'Write a paper from measured results',
    materials: 'data/results.csv',
    guidelines: 'Use the project template',
    plotting: false,
    reviewRounds: 1,
  };

  it('keeps visuals optional and bounds excessive review rounds', () => {
    const prompt = buildPaperOrchestraBrief({ ...options, reviewRounds: 99 });
    expect(prompt).toContain('at most 3 review/revision round(s)');
    expect(prompt).toContain('Do not commission new plots');
    expect(prompt).toContain('data/results.csv');
  });

  it('enables visual work from real project evidence when configured', () => {
    const prompt = buildPaperOrchestraBrief({ ...options, plotting: true, reviewRounds: Number.NaN });
    expect(prompt).toContain('at most 1 review/revision round(s)');
    expect(prompt).toContain('explicitly labeled conceptual diagrams');
  });

  it('rejects an empty research objective', () => {
    expect(() => buildPaperOrchestraBrief({ ...options, brief: '  ' })).toThrow();
  });
});

describe('template preferences', () => {
  const preferences: AuthoringTemplatePreferences = {
    version: 1,
    templates: [
      {
        id: 'paperA',
        name: 'Paper A',
        category: 'paper',
        source: 'folder',
        location: 'D:/Templates/A',
        entrypoint: 'main.tex',
        isDefault: true,
      },
      {
        id: 'paperB',
        name: 'Paper B',
        category: 'paper',
        source: 'folder',
        location: 'D:/Templates/B',
        entrypoint: 'main.tex',
        isDefault: false,
      },
      {
        id: 'slides',
        name: 'Slides',
        category: 'slides',
        source: 'builtin',
        location: 'beamer-presentation/assets/templates/open-lecturer-slides',
        entrypoint: 'lecture.tex',
        isDefault: true,
      },
    ],
  };

  it('changes one category default while preserving other output defaults', () => {
    const next = setDefaultTemplate(preferences, 'paperB');
    expect(next.templates.filter((template) => template.isDefault).map((template) => template.id)).toEqual([
      'paperB',
      'slides',
    ]);
    expect(preferences.templates[0].isDefault).toBe(true);
  });

  it('preserves registrations when an unknown default is requested', () => {
    expect(setDefaultTemplate(preferences, 'missing')).toEqual(preferences);
  });

  it('editing a template into another category does not leave two category defaults', () => {
    const next = saveTemplate(preferences, { ...preferences.templates[1], category: 'slides', isDefault: true });
    expect(
      next.templates
        .filter((template) => template.category === 'slides' && template.isDefault)
        .map((template) => template.id)
    ).toEqual(['paperB']);
    expect(next.templates.find((template) => template.id === 'paperA')?.isDefault).toBe(true);
  });
});

describe('Bundled template registry', () => {
  const slidesDefaults = (preferences: AuthoringTemplatePreferences) =>
    preferences.templates.filter((template) => template.category === 'slides' && template.isDefault);

  it('ships both slide formats and both palettes, with one slides default', () => {
    const templates = DEFAULT_TEMPLATE_PREFERENCES.templates.filter((template) => template.category === 'slides');
    expect(templates.map((template) => template.entrypoint).sort()).toEqual([
      'academic-seminar.pptx',
      'academic-seminar.tex',
      'lecture.pptx',
      'lecture.tex',
    ]);
    expect(slidesDefaults(DEFAULT_TEMPLATE_PREFERENCES)).toHaveLength(1);
    expect(slidesDefaults(DEFAULT_TEMPLATE_PREFERENCES)[0].entrypoint).toBe('lecture.tex');
    expect(templates.every((template) => template.source === 'builtin')).toBe(true);
  });

  it('ships one LaTeX and one Word journal template per venue style, with a paper default', () => {
    const papers = DEFAULT_TEMPLATE_PREFERENCES.templates.filter((template) => template.category === 'paper');
    const latex = papers.filter((template) => template.entrypoint.endsWith('.tex'));
    const word = papers.filter((template) => template.entrypoint.endsWith('.docx'));
    expect(latex.map((template) => template.entrypoint).sort()).toEqual([
      'artikel.tex',
      'cas-dc.tex',
      'main.tex',
      'main.tex',
      'main.tex',
      'main.tex',
      'main.tex',
      'main.tex',
      'main.tex',
    ]);
    expect(word).toHaveLength(8);
    const defaults = papers.filter((template) => template.isDefault);
    expect(defaults).toHaveLength(1);
    expect(defaults[0].id).toBe('open-lecturer-journal-latex-umum');
    expect(latex.every((template) => template.location.startsWith('document-export/assets/templates/journal/'))).toBe(
      true
    );
    expect(word.every((template) => template.location === 'officecli-academic-paper/assets/templates/journal')).toBe(
      true
    );
  });

  it('references bundled asset locations only, never a machine-local folder', () => {
    for (const template of DEFAULT_TEMPLATE_PREFERENCES.templates) {
      expect(/^[A-Za-z]:[\\/]/.test(template.location)).toBe(false);
      expect(
        ['beamer-presentation/', 'officecli-pptx/', 'document-export/', 'officecli-academic-paper/'].some((prefix) =>
          template.location.startsWith(prefix)
        )
      ).toBe(true);
    }
  });

  it('drops retired templates from saved preferences and keeps user defaults', () => {
    const saved: AuthoringTemplatePreferences = {
      version: 1,
      examplesSeeded: true,
      templates: [
        {
          id: 'my-paper',
          name: 'My paper',
          category: 'paper',
          source: 'folder',
          location: 'D:/Templates/Paper',
          entrypoint: 'main.tex',
          isDefault: true,
        },
        {
          id: 'latex-example-book',
          name: 'Book',
          category: 'book',
          source: 'folder',
          location: 'C:/Users/User/Downloads/templates',
          entrypoint: 'book.tex',
          isDefault: true,
        },
        {
          id: 'beamer-academic',
          name: 'Academic Beamer',
          category: 'slides',
          source: 'builtin',
          location: 'beamer-presentation/assets/templates',
          entrypoint: 'beamerthemeAcademic.sty',
          isDefault: false,
        },
      ],
    };
    const migrated = migrateTemplatePreferences(saved);
    expect(migrated.templates.find((template) => template.id === 'my-paper')?.isDefault).toBe(true);
    expect(migrated.templates.some((template) => template.id === 'latex-example-book')).toBe(false);
    expect(migrated.templates.some((template) => template.id === 'beamer-academic')).toBe(false);
    expect(slidesDefaults(migrated)).toHaveLength(1);
    expect(slidesDefaults(migrated)[0].entrypoint).toBe('lecture.tex');
  });

  it('keeps an existing user slides default instead of forcing the bundled one', () => {
    const saved: AuthoringTemplatePreferences = {
      version: 1,
      templates: [
        {
          id: 'my-deck',
          name: 'My deck',
          category: 'slides',
          source: 'folder',
          location: 'D:/Templates/Deck',
          entrypoint: 'deck.tex',
          isDefault: true,
        },
      ],
    };
    const migrated = migrateTemplatePreferences(saved);
    expect(slidesDefaults(migrated)).toHaveLength(1);
    expect(slidesDefaults(migrated)[0].id).toBe('my-deck');
  });

  it('is idempotent', () => {
    const once = migrateTemplatePreferences({ version: 1, templates: [] });
    expect(migrateTemplatePreferences(once)).toEqual(once);
  });
});
