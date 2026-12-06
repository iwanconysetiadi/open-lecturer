import { describe, expect, it } from 'vitest';
import type { ProjectSourceFile } from '@/renderer/components/workspace/ProjectSourceBrowser';
import {
  assetKind,
  bibliographyKeys,
  buildFileTree,
  diagnosticFile,
  documentStructure,
} from '@/renderer/pages/latex/documentModel';
import { buildPaperOrchestraBrief } from '@/renderer/pages/team/workflows/paperOrchestra';
import {
  DEFAULT_TEMPLATE_PREFERENCES,
  mergeExampleTemplates,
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
        location: 'beamer-presentation/assets/templates',
        entrypoint: 'beamerthemeAcademic.sty',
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

describe('Example template registry', () => {
  it('covers every category with at most one default per category', () => {
    const categories = new Set(DEFAULT_TEMPLATE_PREFERENCES.templates.map((template) => template.category));
    expect(categories).toEqual(new Set(['book', 'paper', 'slides', 'report', 'others']));
    for (const category of ['book', 'paper', 'slides', 'report'] as const) {
      expect(
        DEFAULT_TEMPLATE_PREFERENCES.templates.filter(
          (template) => template.category === category && template.isDefault
        )
      ).toHaveLength(1);
    }
  });

  it('registers the local example collection by file entrypoint', () => {
    const examples = DEFAULT_TEMPLATE_PREFERENCES.templates.filter((template) =>
      template.id.startsWith('latex-example-')
    );
    expect(examples).toHaveLength(27);
    expect(new Set(examples.map((template) => template.id)).size).toBe(27);
    expect(new Set(examples.map((template) => template.entrypoint)).size).toBe(27);
    expect(examples.every((template) => template.location === 'C:/Users/User/Downloads/templates')).toBe(true);
  });

  it('merges examples into saved preferences once without duplicating defaults', () => {
    const saved: AuthoringTemplatePreferences = {
      version: 1,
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
      ],
    };
    const merged = mergeExampleTemplates(saved);
    expect(merged.examplesSeeded).toBe(true);
    expect(merged.templates.find((template) => template.id === 'my-paper')?.isDefault).toBe(true);
    expect(merged.templates.find((template) => template.id === 'latex-example-academic-paper')?.isDefault).toBe(false);
    expect(merged.templates.find((template) => template.id === 'latex-example-book')?.isDefault).toBe(true);
    expect(mergeExampleTemplates(merged)).toBe(merged);
  });
});
