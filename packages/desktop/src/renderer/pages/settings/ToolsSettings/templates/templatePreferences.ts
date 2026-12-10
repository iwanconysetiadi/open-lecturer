import type { AuthoringTemplate, AuthoringTemplatePreferences } from '@/common/adapter/ipcBridge';

/**
 * Templates that ship with the app. They resolve inside the bundled skill
 * asset folders, so they exist on every installation.
 */

type JournalStyle = { slug: string; name: string; folder: string; entrypoint: string };

const JOURNAL_LATEX_STYLES: JournalStyle[] = [
  { slug: 'umum', name: 'General', folder: 'umum', entrypoint: 'artikel.tex' },
  { slug: 'ieee', name: 'IEEE', folder: 'ieee', entrypoint: 'main.tex' },
  { slug: 'elsevier', name: 'Elsevier', folder: 'elsevier', entrypoint: 'main.tex' },
  { slug: 'elsevier-cas', name: 'Elsevier CAS', folder: 'elsevier/cas', entrypoint: 'cas-dc.tex' },
  { slug: 'springer', name: 'Springer LNCS', folder: 'springer', entrypoint: 'main.tex' },
  { slug: 'acm', name: 'ACM', folder: 'acm', entrypoint: 'main.tex' },
  { slug: 'apa7', name: 'APA 7', folder: 'apa7', entrypoint: 'main.tex' },
  { slug: 'aps-aip', name: 'APS / AIP', folder: 'aps-aip', entrypoint: 'main.tex' },
  { slug: 'acs', name: 'ACS', folder: 'acs', entrypoint: 'main.tex' },
];

const JOURNAL_WORD_STYLES: JournalStyle[] = [
  { slug: 'umum', name: 'General', folder: '', entrypoint: 'umum.docx' },
  { slug: 'ieee', name: 'IEEE', folder: '', entrypoint: 'ieee.docx' },
  { slug: 'elsevier', name: 'Elsevier', folder: '', entrypoint: 'elsevier.docx' },
  { slug: 'springer-lncs', name: 'Springer LNCS', folder: '', entrypoint: 'springer-lncs.docx' },
  { slug: 'acm', name: 'ACM', folder: '', entrypoint: 'acm.docx' },
  { slug: 'apa7', name: 'APA 7', folder: '', entrypoint: 'apa7.docx' },
  { slug: 'aps-aip', name: 'APS / AIP', folder: '', entrypoint: 'aps-aip.docx' },
  { slug: 'acs', name: 'ACS', folder: '', entrypoint: 'acs.docx' },
];

const JOURNAL_LATEX_LOCATION = 'document-export/assets/templates/journal';
const JOURNAL_WORD_LOCATION = 'officecli-academic-paper/assets/templates/journal';

export const BUILTIN_TEMPLATES: AuthoringTemplate[] = [
  {
    id: 'open-lecturer-slides-latex-lecture',
    name: 'Open Lecturer Slides — Lecture (LaTeX)',
    category: 'slides',
    source: 'builtin',
    location: 'beamer-presentation/assets/templates/open-lecturer-slides',
    entrypoint: 'lecture.tex',
    isDefault: true,
  },
  {
    id: 'open-lecturer-slides-latex-seminar',
    name: 'Open Lecturer Slides — Seminar (LaTeX)',
    category: 'slides',
    source: 'builtin',
    location: 'beamer-presentation/assets/templates/open-lecturer-slides',
    entrypoint: 'academic-seminar.tex',
    isDefault: false,
  },
  {
    id: 'open-lecturer-slides-ppt-lecture',
    name: 'Open Lecturer Slides — Lecture (PPTX)',
    category: 'slides',
    source: 'builtin',
    location: 'officecli-pptx/assets/templates/open-lecturer-slides',
    entrypoint: 'lecture.pptx',
    isDefault: false,
  },
  {
    id: 'open-lecturer-slides-ppt-seminar',
    name: 'Open Lecturer Slides — Seminar (PPTX)',
    category: 'slides',
    source: 'builtin',
    location: 'officecli-pptx/assets/templates/open-lecturer-slides',
    entrypoint: 'academic-seminar.pptx',
    isDefault: false,
  },
  ...JOURNAL_LATEX_STYLES.map((style) => ({
    id: `open-lecturer-journal-latex-${style.slug}`,
    name: `Open Lecturer Journal — ${style.name} (LaTeX)`,
    category: 'paper' as const,
    source: 'builtin' as const,
    location: `${JOURNAL_LATEX_LOCATION}/${style.folder}`,
    entrypoint: style.entrypoint,
    isDefault: style.slug === 'umum',
  })),
  ...JOURNAL_WORD_STYLES.map((style) => ({
    id: `open-lecturer-journal-word-${style.slug}`,
    name: `Open Lecturer Journal — ${style.name} (Word)`,
    category: 'paper' as const,
    source: 'builtin' as const,
    location: JOURNAL_WORD_LOCATION,
    entrypoint: style.entrypoint,
    isDefault: false,
  })),
];

/** Template ids that older versions registered and this version no longer offers. */
const RETIRED_TEMPLATE_IDS = new Set(['beamer-academic']);

/** Example registrations seeded by older versions pointed at a machine-local folder. */
const RETIRED_TEMPLATE_PREFIX = 'latex-example-';

export const DEFAULT_TEMPLATE_PREFERENCES: AuthoringTemplatePreferences = {
  version: 1,
  templates: BUILTIN_TEMPLATES,
};

function isRetired(template: AuthoringTemplate): boolean {
  return RETIRED_TEMPLATE_IDS.has(template.id) || template.id.startsWith(RETIRED_TEMPLATE_PREFIX);
}

function withOneDefaultPerCategory(templates: AuthoringTemplate[]): AuthoringTemplate[] {
  const seen = new Set<string>();
  return templates.map((template) => {
    if (!template.isDefault) return template;
    if (seen.has(template.category)) return { ...template, isDefault: false };
    seen.add(template.category);
    return template;
  });
}

/**
 * Drop retired registrations, add bundled templates that are missing, and keep
 * at most one default per output category. Saved user templates are preserved.
 */
export function migrateTemplatePreferences(preferences: AuthoringTemplatePreferences): AuthoringTemplatePreferences {
  const kept = preferences.templates.filter((template) => !isRetired(template));
  const existing = new Set(kept.map((template) => template.id));
  const merged = [...kept, ...BUILTIN_TEMPLATES.filter((template) => !existing.has(template.id))];
  const withDefaults = withOneDefaultPerCategory(merged);
  const hasSlidesDefault = withDefaults.some((template) => template.category === 'slides' && template.isDefault);
  return {
    version: 1,
    templates: hasSlidesDefault
      ? withDefaults
      : withDefaults.map((template) =>
          template.id === 'open-lecturer-slides-latex-lecture' ? { ...template, isDefault: true } : template
        ),
  };
}

/** Keep one default per output type and preserve every other registered template. */
export function setDefaultTemplate(
  preferences: AuthoringTemplatePreferences,
  id: string
): AuthoringTemplatePreferences {
  const target = preferences.templates.find((template) => template.id === id);
  if (!target) return preferences;
  return {
    ...preferences,
    version: 1,
    templates: preferences.templates.map((template) =>
      template.category === target.category ? { ...template, isDefault: template.id === id } : template
    ),
  };
}

/** Register a template reference; changing a category cannot leave two defaults behind. */
export function saveTemplate(
  preferences: AuthoringTemplatePreferences,
  template: AuthoringTemplate
): AuthoringTemplatePreferences {
  const updated = {
    ...preferences,
    version: 1 as const,
    templates: [...preferences.templates.filter((item) => item.id !== template.id), template],
  };
  return template.isDefault ? setDefaultTemplate(updated, template.id) : updated;
}
