import type { AuthoringTemplate, AuthoringTemplatePreferences } from '@/common/adapter/ipcBridge';

export const DEFAULT_TEMPLATE_PREFERENCES: AuthoringTemplatePreferences = {
  version: 1,
  templates: [
    {
      id: 'beamer-academic',
      name: 'Academic Beamer',
      category: 'slides',
      source: 'builtin',
      location: 'beamer-presentation/assets/templates',
      entrypoint: 'beamerthemeAcademic.sty',
      isDefault: true,
    },
  ],
};

/** Keep one default per output type and preserve every other registered template. */
export function setDefaultTemplate(
  preferences: AuthoringTemplatePreferences,
  id: string
): AuthoringTemplatePreferences {
  const target = preferences.templates.find((template) => template.id === id);
  if (!target) return preferences;
  return {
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
    version: 1 as const,
    templates: [...preferences.templates.filter((item) => item.id !== template.id), template],
  };
  return template.isDefault ? setDefaultTemplate(updated, template.id) : updated;
}
