export type WorkspaceActivity = {
  id: string;
  /** Existing activity label in the settings namespace. */
  labelKey: string;
  /** Existing activity example in the settings namespace. */
  exampleKey: string;
  /** Real assistant id used by the conversation composer. */
  assistantId: string;
};

const labelKey = (id: string) => `settings.skillsHub.activityMap.activities.${id}`;
const exampleKey = (id: string) => `settings.skillsHub.activityMap.examples.${id}`;

/**
 * Entry actions for the four academic workspaces. Labels and examples reuse the
 * already-translated activity map, so these pages add no duplicated copy.
 */
export const WORKSPACE_ACTIVITIES: Record<'research' | 'teaching' | 'writing' | 'review', WorkspaceActivity[]> = {
  research: [
    {
      id: 'research',
      labelKey: labelKey('research'),
      exampleKey: exampleKey('research'),
      assistantId: 'research-methodology',
    },
    {
      id: 'library',
      labelKey: labelKey('library'),
      exampleKey: exampleKey('library'),
      assistantId: 'literature-review',
    },
    {
      id: 'proposal',
      labelKey: labelKey('proposal'),
      exampleKey: exampleKey('proposal'),
      assistantId: 'planning-with-files',
    },
    { id: 'report', labelKey: labelKey('report'), exampleKey: exampleKey('report'), assistantId: 'academic-paper' },
  ],
  teaching: [
    { id: 'teach', labelKey: labelKey('teach'), exampleKey: exampleKey('teach'), assistantId: 'learning-design' },
    { id: 'assess', labelKey: labelKey('assess'), exampleKey: exampleKey('assess'), assistantId: 'word-form-creator' },
    {
      id: 'curriculum',
      labelKey: labelKey('curriculum'),
      exampleKey: exampleKey('curriculum'),
      assistantId: 'learning-design',
    },
    {
      id: 'laboratory',
      labelKey: labelKey('laboratory'),
      exampleKey: exampleKey('laboratory'),
      assistantId: 'lab-manual',
    },
  ],
  writing: [
    { id: 'writing', labelKey: labelKey('writing'), exampleKey: exampleKey('writing'), assistantId: 'academic-paper' },
    {
      id: 'presentation',
      labelKey: labelKey('presentation'),
      exampleKey: exampleKey('presentation'),
      assistantId: 'ppt-creator',
    },
    { id: 'report', labelKey: labelKey('report'), exampleKey: exampleKey('report'), assistantId: 'academic-paper' },
  ],
  review: [
    { id: 'review', labelKey: labelKey('review'), exampleKey: exampleKey('review'), assistantId: 'reviewer-response' },
    {
      id: 'analyze',
      labelKey: labelKey('analyze'),
      exampleKey: exampleKey('analyze'),
      assistantId: 'statistical-analysis',
    },
  ],
};
