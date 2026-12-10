/**
 * @license
 * Copyright 2026 Open Lecturer
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

/** Minimal translate signature so this copy does not depend on i18next. */
type TFunction = (key: string, options?: Record<string, unknown>) => string;

// Vendored from the desktop app (renderer/pages/settings/SkillsSettings/academicActivities.ts)
// so the landing page builds on its own. Keep in sync when activities change.

export type AcademicActivityCategory = 'research' | 'teaching' | 'analysis' | 'writing' | 'others';

/** Marker placed before a step that needs the user's approval before it starts. */
export const APPROVAL_STEP_MARKER = '[approval first]';

/**
 * Describe the suggested specialists, order and skills for the leader. Nora is
 * the lead, so the list starts at the first specialist. Assistant IDs are used
 * because they are locale-independent and match the catalog IDs the leader sees.
 */
function buildStepsBrief(activity: AcademicActivity, t: TFunction): string {
  const specialists = activity.steps.slice(1);
  if (specialists.length === 0) return '';
  const steps = specialists
    .map((step) => {
      const skills = step.skills.length > 0 ? ` (${step.skills.join(', ')})` : '';
      return `${step.approvalBefore ? `${APPROVAL_STEP_MARKER} ` : ''}${step.assistantId}${skills}`;
    })
    .join(' \u2192 ');
  const parts = [t('settings.skillsHub.activityMap.stepsBrief', { steps })];
  if (specialists.some((step) => step.approvalBefore)) {
    parts.push(t('settings.skillsHub.activityMap.approvalBrief', { marker: APPROVAL_STEP_MARKER }));
  }
  return parts.join(' ');
}

/** Prepare the same output discovery brief for Quick Start and academic rooms. */
export function buildActivityBrief(activity: AcademicActivity, t: TFunction, brief = ''): string {
  return [
    t(`settings.skillsHub.activityMap.activities.${activity.id}`),
    t('settings.skillsHub.activityMap.outputBrief', { outputs: activity.outputs.join(', ') }),
    buildStepsBrief(activity, t),
    brief.trim(),
  ]
    .filter(Boolean)
    .join('\n\n');
}

export type ActivityStep = {
  assistantId: string;
  skills: string[];
  approvalBefore?: boolean;
};

export type AcademicActivity = {
  id: string;
  category: AcademicActivityCategory;
  steps: ActivityStep[];
  outputs: string[];
};

export const ACADEMIC_ACTIVITY_CATEGORIES: ReadonlyArray<{
  id: AcademicActivityCategory;
  labelKey: string;
}> = [
  { id: 'research', labelKey: 'workspace.home.quickStartCategoryResearch' },
  { id: 'teaching', labelKey: 'workspace.home.quickStartCategoryTeaching' },
  { id: 'analysis', labelKey: 'workspace.home.quickStartCategoryAnalysis' },
  { id: 'writing', labelKey: 'workspace.home.quickStartCategoryWriting' },
  { id: 'others', labelKey: 'workspace.home.quickStartCategoryOthers' },
];

// Each activity starts with Nora as the lead, followed by the specialists from
// the activity map. Skills are the assistant-owned skills shown in the map.
export const academicActivities: AcademicActivity[] = [
  {
    id: 'reviewPaper',
    category: 'research',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'research-reader', skills: ['paper-reading', 'evidence-check'] },
      { assistantId: 'literature-review', skills: ['literature-mapping', 'research-gap-analysis'] },
      { assistantId: 'zotero-references', skills: ['reference-management', 'literature-mapping'] },
    ],
    outputs: ['paper-review.md', 'evidence-notes.md'],
  },
  {
    id: 'literatureReview',
    category: 'research',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'literature-review', skills: ['literature-mapping', 'research-gap-analysis'] },
      { assistantId: 'research-reader', skills: ['paper-reading', 'evidence-check'] },
      { assistantId: 'zotero-references', skills: ['reference-management', 'literature-mapping'] },
    ],
    outputs: ['literature-map.md', 'synthesis.md'],
  },
  {
    id: 'researchGap',
    category: 'research',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'literature-review', skills: ['literature-mapping', 'research-gap-analysis'] },
      { assistantId: 'research-reader', skills: ['paper-reading', 'evidence-check'] },
      { assistantId: 'research-methodology', skills: ['methodology-design', 'research-gap-analysis'] },
    ],
    outputs: ['gap-analysis.md', 'research-questions.md'],
  },
  {
    id: 'planResearch',
    category: 'research',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'planning-with-files', skills: ['research-framing', 'work-package-design'] },
      { assistantId: 'research-methodology', skills: ['methodology-design', 'research-gap-analysis'] },
    ],
    outputs: ['research-plan.md', 'timeline.md'],
  },
  {
    id: 'researchMethodology',
    category: 'research',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'research-methodology', skills: ['methodology-design', 'research-gap-analysis'] },
      { assistantId: 'planning-with-files', skills: ['research-framing', 'work-package-design'] },
      { assistantId: 'statistical-analysis', skills: ['statistical-analysis', 'analysis-plan'] },
    ],
    outputs: ['methodology.md', 'analysis-plan.md'],
  },
  {
    id: 'researchProposal',
    category: 'research',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'planning-with-files', skills: ['research-framing', 'work-package-design'] },
      { assistantId: 'research-methodology', skills: ['methodology-design', 'research-gap-analysis'] },
      { assistantId: 'academic-paper', skills: ['academic-writing', 'section-structure'], approvalBefore: true },
    ],
    outputs: ['proposal.md', 'budget.md'],
  },
  {
    id: 'manageReferences',
    category: 'research',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'zotero-references', skills: ['reference-management', 'literature-mapping'] },
      { assistantId: 'research-reader', skills: ['paper-reading', 'evidence-check'] },
      { assistantId: 'literature-review', skills: ['literature-mapping', 'research-gap-analysis'] },
    ],
    outputs: ['references.bib', 'citation-check.md'],
  },
  {
    id: 'reviewResearchWork',
    category: 'research',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'reviewer-response', skills: ['revision', 'scientific-review'] },
      { assistantId: 'research-methodology', skills: ['methodology-design', 'research-gap-analysis'] },
      { assistantId: 'academic-paper', skills: ['academic-writing', 'section-structure'] },
    ],
    outputs: ['review-report.md', 'revision-plan.md'],
  },
  {
    id: 'designCourse',
    category: 'teaching',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'learning-design', skills: ['learning-objectives', 'lesson-outline'] },
      { assistantId: 'word-creator', skills: ['lecture-notes-writing', 'chapter-outline'], approvalBefore: true },
      { assistantId: 'word-form-creator', skills: ['assessment-blueprint', 'question-design'] },
    ],
    outputs: ['course-outcomes.md', 'rps.md'],
  },
  {
    id: 'lectureNotes',
    category: 'teaching',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'word-creator', skills: ['lecture-notes-writing', 'chapter-outline'] },
      { assistantId: 'learning-design', skills: ['learning-objectives', 'lesson-outline'] },
    ],
    outputs: ['lecture-notes.md', 'examples.md'],
  },
  {
    id: 'lectureSlides',
    category: 'teaching',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'ppt-creator', skills: ['slide-architecture', 'officecli-pptx'] },
      { assistantId: 'word-creator', skills: ['lecture-notes-writing', 'chapter-outline'] },
      { assistantId: 'beautiful-mermaid', skills: ['mermaid', 'content-map'] },
    ],
    outputs: ['lecture-deck.pptx', 'speaker-notes.md'],
  },
  {
    id: 'designAssessment',
    category: 'teaching',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'word-form-creator', skills: ['assessment-blueprint', 'question-design'] },
      { assistantId: 'learning-design', skills: ['learning-objectives', 'lesson-outline'] },
    ],
    outputs: ['assessment-blueprint.md', 'rubric.md'],
  },
  {
    id: 'questionBank',
    category: 'teaching',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'word-form-creator', skills: ['assessment-blueprint', 'question-design'] },
      { assistantId: 'learning-design', skills: ['learning-objectives', 'lesson-outline'] },
    ],
    outputs: ['question-bank.md', 'answer-key.md'],
  },
  {
    id: 'labManual',
    category: 'teaching',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'lab-manual', skills: ['experimental-design', 'measurement-uncertainty'] },
      { assistantId: 'learning-design', skills: ['learning-objectives', 'lesson-outline'] },
      { assistantId: 'beautiful-mermaid', skills: ['mermaid', 'content-map'] },
    ],
    outputs: ['lab-manual.md', 'worksheet.md'],
  },
  {
    id: 'teachingDiagram',
    category: 'teaching',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'beautiful-mermaid', skills: ['mermaid', 'content-map'] },
      { assistantId: 'word-creator', skills: ['lecture-notes-writing', 'chapter-outline'] },
      { assistantId: 'ppt-creator', skills: ['slide-architecture', 'officecli-pptx'] },
    ],
    outputs: ['concept-map.mmd', 'diagram.png'],
  },
  {
    id: 'teachingPresentation',
    category: 'teaching',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'morph-ppt', skills: ['scientific-argumentation', 'evidence-synthesis'] },
      { assistantId: 'scientific-plotting', skills: ['scientific-plotting', 'data-inspection'] },
      { assistantId: 'beautiful-mermaid', skills: ['mermaid', 'content-map'] },
    ],
    outputs: ['talk-outline.md', 'slides.pptx'],
  },
  {
    id: 'inspectDataset',
    category: 'analysis',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'excel-creator', skills: ['data-inspection', 'data-validation'] },
      { assistantId: 'statistical-analysis', skills: ['statistical-analysis', 'analysis-plan'] },
    ],
    outputs: ['data-profile.md', 'validation.md'],
  },
  {
    id: 'cleanData',
    category: 'analysis',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'excel-creator', skills: ['data-inspection', 'data-validation'], approvalBefore: true },
      { assistantId: 'statistical-analysis', skills: ['statistical-analysis', 'analysis-plan'] },
    ],
    outputs: ['cleaned-data.csv', 'cleaning-log.md'],
  },
  {
    id: 'statisticalAnalysis',
    category: 'analysis',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'statistical-analysis', skills: ['statistical-analysis', 'analysis-plan'] },
      { assistantId: 'excel-creator', skills: ['data-inspection', 'data-validation'] },
      { assistantId: 'research-methodology', skills: ['methodology-design', 'research-gap-analysis'] },
    ],
    outputs: ['statistics.md', 'analysis.py'],
  },
  {
    id: 'analyzeExperiment',
    category: 'analysis',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'statistical-analysis', skills: ['statistical-analysis', 'analysis-plan'] },
      { assistantId: 'research-methodology', skills: ['methodology-design', 'research-gap-analysis'] },
      { assistantId: 'excel-creator', skills: ['data-inspection', 'data-validation'] },
    ],
    outputs: ['experiment-analysis.md', 'diagnostics.md'],
  },
  {
    id: 'fitModel',
    category: 'analysis',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'statistical-analysis', skills: ['statistical-analysis', 'analysis-plan'] },
      { assistantId: 'scientific-plotting', skills: ['scientific-plotting', 'data-inspection'] },
      { assistantId: 'excel-creator', skills: ['data-inspection', 'data-validation'] },
    ],
    outputs: ['model-fit.md', 'fit.py'],
  },
  {
    id: 'scientificFigure',
    category: 'analysis',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'scientific-plotting', skills: ['scientific-plotting', 'data-inspection'] },
      { assistantId: 'excel-creator', skills: ['data-inspection', 'data-validation'] },
    ],
    outputs: ['figure.svg', 'figure-notes.md'],
  },
  {
    id: 'technicalDiagram',
    category: 'analysis',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'beautiful-mermaid', skills: ['mermaid', 'content-map'] },
      { assistantId: 'research-methodology', skills: ['methodology-design', 'research-gap-analysis'] },
    ],
    outputs: ['diagram.mmd', 'diagram.png'],
  },
  {
    id: 'researchDashboard',
    category: 'analysis',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'dashboard-creator', skills: ['officecli-data-dashboard', 'results-to-findings'] },
      { assistantId: 'excel-creator', skills: ['data-inspection', 'data-validation'] },
      { assistantId: 'scientific-plotting', skills: ['scientific-plotting', 'data-inspection'] },
    ],
    outputs: ['dashboard.xlsx', 'summary.md'],
  },
  {
    id: 'interpretResults',
    category: 'analysis',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'statistical-analysis', skills: ['statistical-analysis', 'analysis-plan'] },
      { assistantId: 'research-methodology', skills: ['methodology-design', 'research-gap-analysis'] },
      { assistantId: 'scientific-plotting', skills: ['scientific-plotting', 'data-inspection'] },
    ],
    outputs: ['interpretation.md', 'limitations.md'],
  },
  {
    id: 'writeManuscript',
    category: 'writing',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'academic-paper', skills: ['academic-writing', 'section-structure'], approvalBefore: true },
      { assistantId: 'zotero-references', skills: ['reference-management', 'literature-mapping'] },
      { assistantId: 'latex-author', skills: ['document-export', 'reference-management'] },
    ],
    outputs: ['manuscript.md', 'references.bib'],
  },
  {
    id: 'reviseManuscript',
    category: 'writing',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'academic-paper', skills: ['academic-writing', 'section-structure'], approvalBefore: true },
      { assistantId: 'reviewer-response', skills: ['revision', 'scientific-review'] },
      { assistantId: 'zotero-references', skills: ['reference-management', 'literature-mapping'] },
    ],
    outputs: ['revised-manuscript.md', 'revision-notes.md'],
  },
  {
    id: 'thesisSection',
    category: 'writing',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'academic-paper', skills: ['academic-writing', 'section-structure'], approvalBefore: true },
      { assistantId: 'zotero-references', skills: ['reference-management', 'literature-mapping'] },
      { assistantId: 'latex-author', skills: ['document-export', 'reference-management'] },
    ],
    outputs: ['chapter.md', 'citations.bib'],
  },
  {
    id: 'technicalReport',
    category: 'writing',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'academic-paper', skills: ['academic-writing', 'section-structure'] },
      { assistantId: 'scientific-plotting', skills: ['scientific-plotting', 'data-inspection'] },
      { assistantId: 'beautiful-mermaid', skills: ['mermaid', 'content-map'] },
    ],
    outputs: ['report.md', 'figures/'],
  },
  {
    id: 'proposalDocument',
    category: 'writing',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'planning-with-files', skills: ['research-framing', 'work-package-design'] },
      { assistantId: 'academic-paper', skills: ['academic-writing', 'section-structure'], approvalBefore: true },
      { assistantId: 'research-methodology', skills: ['methodology-design', 'research-gap-analysis'] },
    ],
    outputs: ['proposal.docx', 'budget.xlsx'],
  },
  {
    id: 'latexWriting',
    category: 'writing',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'latex-author', skills: ['document-export', 'reference-management'] },
      { assistantId: 'academic-paper', skills: ['academic-writing', 'section-structure'] },
      { assistantId: 'zotero-references', skills: ['reference-management', 'literature-mapping'] },
    ],
    outputs: ['main.tex', 'main.pdf'],
  },
  {
    id: 'citationBibliography',
    category: 'writing',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'zotero-references', skills: ['reference-management', 'literature-mapping'] },
      { assistantId: 'latex-author', skills: ['document-export', 'reference-management'] },
      { assistantId: 'academic-paper', skills: ['academic-writing', 'section-structure'] },
    ],
    outputs: ['references.bib', 'citation-audit.md'],
  },
  {
    id: 'respondReviewers',
    category: 'writing',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'reviewer-response', skills: ['revision', 'scientific-review'] },
      { assistantId: 'academic-paper', skills: ['academic-writing', 'section-structure'], approvalBefore: true },
      { assistantId: 'research-methodology', skills: ['methodology-design', 'research-gap-analysis'] },
    ],
    outputs: ['response-letter.md', 'revision-plan.md'],
  },
  {
    id: 'scientificPresentation',
    category: 'writing',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'morph-ppt', skills: ['scientific-argumentation', 'evidence-synthesis'] },
      { assistantId: 'scientific-plotting', skills: ['scientific-plotting', 'data-inspection'] },
      { assistantId: 'beautiful-mermaid', skills: ['mermaid', 'content-map'] },
    ],
    outputs: ['slides.pptx', 'speaker-notes.md'],
  },
  {
    id: 'projectPlanning',
    category: 'others',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'planning-with-files', skills: ['research-framing', 'work-package-design'] },
    ],
    outputs: ['project-plan.md', 'milestones.md'],
  },
  {
    id: 'projectRoadmap',
    category: 'others',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'planning-with-files', skills: ['research-framing', 'work-package-design'] },
      { assistantId: 'dashboard-creator', skills: ['officecli-data-dashboard', 'results-to-findings'] },
    ],
    outputs: ['roadmap.md', 'dependency-map.md'],
  },
  {
    id: 'academicAdministration',
    category: 'others',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'academic-paper', skills: ['academic-writing', 'section-structure'] },
    ],
    outputs: ['meeting-notes.md', 'workload.xlsx'],
  },
  {
    id: 'supervisionSupport',
    category: 'others',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'learning-design', skills: ['learning-objectives', 'lesson-outline'] },
      { assistantId: 'planning-with-files', skills: ['research-framing', 'work-package-design'] },
    ],
    outputs: ['supervision-plan.md', 'progress-review.md'],
  },
  {
    id: 'innovationIp',
    category: 'others',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'beautiful-mermaid', skills: ['mermaid', 'content-map'] },
      { assistantId: 'planning-with-files', skills: ['research-framing', 'work-package-design'] },
      { assistantId: 'academic-paper', skills: ['academic-writing', 'section-structure'] },
    ],
    outputs: ['invention-disclosure.md', 'ip-roadmap.md'],
  },
  {
    id: 'communityService',
    category: 'others',
    steps: [
      { assistantId: 'open-lecturer-assistant', skills: [] },
      { assistantId: 'learning-design', skills: ['learning-objectives', 'lesson-outline'] },
      { assistantId: 'academic-paper', skills: ['academic-writing', 'section-structure'] },
    ],
    outputs: ['outreach-plan.md', 'impact-report.md'],
  },
  {
    id: 'configureOpenLecturer',
    category: 'others',
    steps: [{ assistantId: 'open-lecturer-assistant', skills: ['open-lecturer-config'] }],
    outputs: ['settings-summary.md'],
  },
  {
    id: 'configureAssistants',
    category: 'others',
    steps: [{ assistantId: 'open-lecturer-assistant', skills: ['open-lecturer-config'] }],
    outputs: ['assistant-config.md'],
  },
  {
    id: 'troubleshootIntegration',
    category: 'others',
    steps: [{ assistantId: 'open-lecturer-assistant', skills: ['open-lecturer-troubleshooting'] }],
    outputs: ['diagnosis.md'],
  },
];
