import type { AuthoringTemplate, AuthoringTemplatePreferences } from '@/common/adapter/ipcBridge';

/** Local example template set registered out of the box. Change this path to point at another collection. */
const EXAMPLE_TEMPLATE_LOCATION = 'C:/Users/User/Downloads/templates';

type ExampleTemplateSeed = {
  slug: string;
  name: string;
  category: AuthoringTemplate['category'];
  entrypoint: string;
  isDefault?: boolean;
};

const EXAMPLE_TEMPLATES: ExampleTemplateSeed[] = [
  { slug: 'book', name: 'Book', category: 'book', entrypoint: 'book.tex', isDefault: true },
  { slug: 'thesis', name: 'Thesis / Dissertation', category: 'book', entrypoint: 'thesis.tex' },
  {
    slug: 'academic-paper',
    name: 'Academic Paper',
    category: 'paper',
    entrypoint: 'academic-paper.tex',
    isDefault: true,
  },
  {
    slug: 'presentation',
    name: 'Beamer Presentation',
    category: 'slides',
    entrypoint: 'presentation.tex',
    isDefault: true,
  },
  { slug: 'poster', name: 'Scientific Poster (Portrait)', category: 'slides', entrypoint: 'poster.tex' },
  {
    slug: 'poster-landscape',
    name: 'Scientific Poster (Landscape)',
    category: 'slides',
    entrypoint: 'poster-landscape.tex',
  },
  { slug: 'report', name: 'Business Report', category: 'report', entrypoint: 'report.tex', isDefault: true },
  { slug: 'lab-report', name: 'Lab Report', category: 'report', entrypoint: 'lab-report.tex' },
  { slug: 'lecture-notes', name: 'Lecture Notes', category: 'report', entrypoint: 'lecture-notes.tex' },
  { slug: 'academic-cv', name: 'Academic CV', category: 'others', entrypoint: 'academic-cv.tex' },
  {
    slug: 'conditional-document',
    name: 'Conditional Document',
    category: 'others',
    entrypoint: 'conditional-document.tex',
  },
  { slug: 'cover-letter', name: 'Cover Letter', category: 'others', entrypoint: 'cover-letter.tex' },
  { slug: 'exam', name: 'Exam / Quiz', category: 'others', entrypoint: 'exam.tex' },
  { slug: 'fillable-form', name: 'Fillable PDF Form', category: 'others', entrypoint: 'fillable-form.tex' },
  { slug: 'homework', name: 'Homework / Assignment', category: 'others', entrypoint: 'homework.tex' },
  { slug: 'invoice', name: 'Invoice', category: 'others', entrypoint: 'invoice.tex' },
  { slug: 'letter', name: 'Business Letter', category: 'others', entrypoint: 'letter.tex' },
  { slug: 'mail-merge-letter', name: 'Mail Merge Letter', category: 'others', entrypoint: 'mail-merge-letter.tex' },
  { slug: 'resume', name: 'Resume (Legacy)', category: 'others', entrypoint: 'resume.tex' },
  {
    slug: 'resume-classic-ats',
    name: 'Resume — Classic ATS',
    category: 'others',
    entrypoint: 'resume-classic-ats.tex',
  },
  {
    slug: 'resume-entry-level',
    name: 'Resume — Entry Level',
    category: 'others',
    entrypoint: 'resume-entry-level.tex',
  },
  { slug: 'resume-executive', name: 'Resume — Executive', category: 'others', entrypoint: 'resume-executive.tex' },
  {
    slug: 'resume-modern-professional',
    name: 'Resume — Modern Professional',
    category: 'others',
    entrypoint: 'resume-modern-professional.tex',
  },
  { slug: 'resume-technical', name: 'Resume — Technical', category: 'others', entrypoint: 'resume-technical.tex' },
  { slug: 'cheatsheet', name: 'Cheat Sheet', category: 'others', entrypoint: 'cheatsheet.tex' },
  { slug: 'cheatsheet-code', name: 'Cheat Sheet — Code', category: 'others', entrypoint: 'cheatsheet-code.tex' },
  { slug: 'cheatsheet-exam', name: 'Cheat Sheet — Exam', category: 'others', entrypoint: 'cheatsheet-exam.tex' },
];

const exampleTemplate = (seed: ExampleTemplateSeed): AuthoringTemplate => ({
  id: `latex-example-${seed.slug}`,
  name: seed.name,
  category: seed.category,
  source: 'folder',
  location: EXAMPLE_TEMPLATE_LOCATION,
  entrypoint: seed.entrypoint,
  isDefault: seed.isDefault ?? false,
});

export const DEFAULT_TEMPLATE_PREFERENCES: AuthoringTemplatePreferences = {
  version: 1,
  examplesSeeded: true,
  templates: [
    {
      id: 'beamer-academic',
      name: 'Academic Beamer',
      category: 'slides',
      source: 'builtin',
      location: 'beamer-presentation/assets/templates',
      entrypoint: 'beamerthemeAcademic.sty',
      isDefault: false,
    },
    ...EXAMPLE_TEMPLATES.map(exampleTemplate),
  ],
};

/** Add the bundled example templates once, without replacing saved registrations. */
export function mergeExampleTemplates(preferences: AuthoringTemplatePreferences): AuthoringTemplatePreferences {
  if (preferences.examplesSeeded) return preferences;
  const existing = new Set(preferences.templates.map((template) => template.id));
  const defaultCategories = new Set(
    preferences.templates.filter((template) => template.isDefault).map((template) => template.category)
  );
  const additions = EXAMPLE_TEMPLATES.filter((seed) => !existing.has(`latex-example-${seed.slug}`)).map((seed) => {
    const template = exampleTemplate(seed);
    if (!template.isDefault) return template;
    if (defaultCategories.has(template.category)) return Object.assign({}, template, { isDefault: false });
    defaultCategories.add(template.category);
    return template;
  });
  return {
    ...preferences,
    examplesSeeded: true,
    templates: [...preferences.templates, ...additions],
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
