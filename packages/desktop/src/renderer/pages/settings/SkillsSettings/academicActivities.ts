type ActivityStep = {
  assistantId: string;
  skills: string[];
  approvalBefore?: boolean;
};

type AcademicActivity = {
  id:
    | 'analyze'
    | 'assess'
    | 'proposal'
    | 'report'
    | 'research'
    | 'review'
    | 'teach'
    | 'writing'
    | 'presentation'
    | 'supervision'
    | 'laboratory'
    | 'curriculum'
    | 'studentSupport'
    | 'library'
    | 'visualization'
    | 'simulation'
    | 'innovation'
    | 'communityService'
    | 'administration'
    | 'development'
    | 'projectManagement';
  steps: ActivityStep[];
  outputs: string[];
};

// Planning summaries follow the user's lecturer activity taxonomy.
// These describe suggested paths, not executable commands or live task status.
export const academicActivities: AcademicActivity[] = [
  {
    id: 'analyze',
    steps: [
      { assistantId: 'excel-creator', skills: ['data-inspection', 'data-validation'] },
      { assistantId: 'statistical-analysis', skills: ['analysis-plan'] },
      {
        assistantId: 'statistical-analysis',
        skills: ['scientific-python', 'statistical-analysis', 'analysis-diagnostics'],
        approvalBefore: true,
      },
      { assistantId: 'scientific-plotting', skills: ['scientific-plotting'] },
      { assistantId: 'statistical-analysis', skills: ['result-interpretation', 'scientific-validation'] },
    ],
    outputs: ['analysis/data-validation.md', 'analysis/analysis.py', 'figures/', 'results.md'],
  },
  {
    id: 'assess',
    steps: [
      { assistantId: 'word-form-creator', skills: ['assessment-blueprint'] },
      { assistantId: 'word-form-creator', skills: ['question-design'] },
      { assistantId: 'word-form-creator', skills: ['solution-check', 'rubric-design'] },
      { assistantId: 'word-form-creator', skills: ['assessment-review'] },
    ],
    outputs: ['assessment-blueprint.md', 'questions.md', 'solutions.md', 'rubric.md'],
  },
  {
    id: 'proposal',
    steps: [
      { assistantId: 'planning-with-files', skills: ['proposal-architecture', 'research-framing'] },
      { assistantId: 'literature-review', skills: ['novelty-claim-review'] },
      {
        assistantId: 'research-methodology',
        skills: ['methodology-design', 'methodology-audit'],
        approvalBefore: true,
      },
      {
        assistantId: 'planning-with-files',
        skills: ['work-package-design', 'timeline-design', 'budget-rationale'],
        approvalBefore: true,
      },
      { assistantId: 'academic-paper', skills: ['academic-writing', 'document-continuity'] },
      { assistantId: 'research-methodology', skills: ['proposal-review'] },
    ],
    outputs: ['objectives.md', 'methodology.md', 'timeline.md', 'proposal-draft.md', 'proposal-review.md'],
  },
  {
    id: 'report',
    steps: [
      { assistantId: 'academic-paper', skills: ['evidence-synthesis', 'results-to-findings'] },
      { assistantId: 'research-methodology', skills: ['limitation-analysis'] },
      { assistantId: 'planning-with-files', skills: ['recommendation-design'] },
      { assistantId: 'academic-paper', skills: ['academic-writing', 'document-continuity', 'scientific-validation'] },
    ],
    outputs: ['evidence-index.md', 'findings.md', 'limitations.md', 'report-draft.md'],
  },
  {
    id: 'research',
    steps: [
      { assistantId: 'planning-with-files', skills: ['research-framing'] },
      { assistantId: 'literature-review', skills: ['literature-mapping', 'research-gap-analysis'] },
      {
        assistantId: 'research-methodology',
        skills: ['research-question-design', 'hypothesis-design', 'methodology-design'],
      },
      {
        assistantId: 'research-methodology',
        skills: ['experimental-design', 'analysis-plan', 'methodology-audit'],
        approvalBefore: true,
      },
      { assistantId: 'planning-with-files', skills: ['work-package-design', 'timeline-design'] },
    ],
    outputs: [
      'research-questions.md',
      'literature-map.md',
      'research-design.md',
      'analysis-plan.md',
      'research-plan.md',
    ],
  },
  {
    id: 'review',
    steps: [
      { assistantId: 'reviewer-response', skills: ['scientific-review', 'evidence-check'] },
      { assistantId: 'research-methodology', skills: ['methodology-audit', 'proposal-review'] },
      { assistantId: 'reviewer-response', skills: ['revision', 'document-continuity'] },
    ],
    outputs: ['review-findings.md', 'revision-plan.md'],
  },
  {
    id: 'teach',
    steps: [
      {
        assistantId: 'learning-design',
        skills: ['learning-objectives', 'concept-sequencing', 'material-architecture'],
      },
      { assistantId: 'word-creator', skills: ['lecture-notes-writing', 'worked-example'], approvalBefore: true },
      { assistantId: 'ppt-creator', skills: ['slide-architecture', 'beamer-presentation'] },
      { assistantId: 'word-form-creator', skills: ['question-design', 'solution-check'] },
      { assistantId: 'learning-design', skills: ['pedagogical-review'] },
    ],
    outputs: ['learning-outcomes.md', 'outline.md', 'speaker-notes.md', 'questions.md'],
  },
  {
    id: 'writing',
    steps: [
      { assistantId: 'academic-paper', skills: ['section-structure', 'scientific-argumentation'] },
      { assistantId: 'academic-paper', skills: ['academic-writing', 'claim-evidence-alignment', 'revision'] },
      { assistantId: 'latex-author', skills: ['reference-management', 'document-export'] },
    ],
    outputs: ['outline.md', 'manuscript.md', 'final/main.tex', 'final/main.pdf'],
  },
  {
    id: 'presentation',
    steps: [
      { assistantId: 'ppt-creator', skills: ['slide-architecture'] },
      { assistantId: 'morph-ppt', skills: ['scientific-argumentation', 'evidence-synthesis'] },
      { assistantId: 'ppt-creator', skills: ['officecli-pptx', 'beamer-presentation'] },
      { assistantId: 'morph-ppt', skills: ['limitation-analysis'] },
    ],
    outputs: ['slide-map.md', 'speaker-notes.md', 'deck.pptx', 'slides.tex'],
  },
  {
    id: 'supervision',
    steps: [
      { assistantId: 'planning-with-files', skills: ['research-framing', 'work-package-design'] },
      { assistantId: 'research-methodology', skills: ['methodology-audit'] },
      { assistantId: 'academic-paper', skills: ['revision', 'document-continuity'] },
      { assistantId: 'planning-with-files', skills: ['timeline-design', 'recommendation-design'] },
    ],
    outputs: ['supervision-notes.md', 'progress-review.md', 'next-actions.md'],
  },
  {
    id: 'laboratory',
    steps: [
      { assistantId: 'lab-manual', skills: ['experimental-design'] },
      { assistantId: 'lab-manual', skills: ['measurement-uncertainty', 'data-validation'], approvalBefore: true },
      { assistantId: 'lab-manual', skills: ['analysis-plan', 'exercise-design'] },
      { assistantId: 'word-form-creator', skills: ['rubric-design', 'assessment-review'] },
    ],
    outputs: ['lab-manual.md', 'calibration-plan.md', 'worksheet.md', 'lab-rubric.md'],
  },
  {
    id: 'curriculum',
    steps: [
      { assistantId: 'learning-design', skills: ['learning-objectives', 'content-map'] },
      { assistantId: 'learning-design', skills: ['concept-sequencing', 'lesson-outline', 'timeline-design'] },
      { assistantId: 'word-form-creator', skills: ['assessment-blueprint'] },
      { assistantId: 'learning-design', skills: ['pedagogical-review'] },
    ],
    outputs: ['outcome-map.md', 'course-mapping.md', 'semester-plan.md'],
  },
  {
    id: 'studentSupport',
    steps: [
      { assistantId: 'learning-design', skills: ['misconception-check', 'learning-objectives'] },
      { assistantId: 'word-creator', skills: ['worked-example'] },
      { assistantId: 'learning-design', skills: ['lesson-outline', 'pedagogical-review'] },
    ],
    outputs: ['learning-needs.md', 'learning-plan.md', 'mentoring-notes.md'],
  },
  {
    id: 'library',
    steps: [
      { assistantId: 'zotero-references', skills: ['reference-management'] },
      { assistantId: 'research-reader', skills: ['paper-reading', 'evidence-check'] },
      { assistantId: 'literature-review', skills: ['literature-mapping', 'evidence-synthesis'] },
    ],
    outputs: ['references.bib', 'reading-notes.md', 'literature-map.md'],
  },
  {
    id: 'visualization',
    steps: [
      { assistantId: 'scientific-plotting', skills: ['data-inspection', 'scientific-plotting'] },
      { assistantId: 'beautiful-mermaid', skills: ['mermaid', 'scientific-validation'] },
    ],
    outputs: ['figure-plan.md', 'figures/', 'diagram.mmd'],
  },
  {
    id: 'simulation',
    steps: [
      { assistantId: 'research-methodology', skills: ['methodology-design', 'analysis-plan'] },
      {
        assistantId: 'statistical-analysis',
        skills: ['scientific-python', 'numerical-modeling'],
        approvalBefore: true,
      },
      { assistantId: 'statistical-analysis', skills: ['analysis-diagnostics', 'scientific-validation'] },
      { assistantId: 'scientific-plotting', skills: ['scientific-plotting'] },
    ],
    outputs: ['model-plan.md', 'simulation.py', 'validation.md', 'figures/'],
  },
  {
    id: 'innovation',
    steps: [
      { assistantId: 'planning-with-files', skills: ['research-framing', 'work-package-design'] },
      { assistantId: 'beautiful-mermaid', skills: ['mermaid', 'scientific-validation'] },
      { assistantId: 'academic-paper', skills: ['section-structure', 'claim-evidence-alignment'] },
      { assistantId: 'planning-with-files', skills: ['timeline-design'] },
    ],
    outputs: ['invention-notes.md', 'prototype-documentation.md', 'technology-roadmap.md'],
  },
  {
    id: 'communityService',
    steps: [
      { assistantId: 'planning-with-files', skills: ['work-package-design', 'timeline-design'] },
      { assistantId: 'learning-design', skills: ['learning-objectives', 'lesson-outline'] },
      { assistantId: 'word-creator', skills: ['lecture-notes-writing', 'worked-example'] },
      { assistantId: 'academic-paper', skills: ['evidence-synthesis', 'results-to-findings'] },
    ],
    outputs: ['outreach-plan.md', 'training-material.md', 'impact-report.md'],
  },
  {
    id: 'administration',
    steps: [
      { assistantId: 'planning-with-files', skills: ['document-continuity', 'work-package-design'] },
      { assistantId: 'academic-paper', skills: ['evidence-synthesis', 'section-structure', 'academic-writing'] },
      { assistantId: 'excel-creator', skills: ['officecli-xlsx', 'data-validation'] },
    ],
    outputs: ['meeting-notes.md', 'evidence-index.md', 'workload-records.xlsx'],
  },
  {
    id: 'development',
    steps: [
      { assistantId: 'planning-with-files', skills: ['recommendation-design', 'timeline-design'] },
      { assistantId: 'academic-paper', skills: ['academic-writing', 'document-continuity'] },
      { assistantId: 'morph-ppt', skills: ['slide-architecture'] },
    ],
    outputs: ['development-plan.md', 'academic-portfolio.md', 'conference-plan.md'],
  },
  {
    id: 'projectManagement',
    steps: [
      { assistantId: 'planning-with-files', skills: ['work-package-design', 'timeline-design'] },
      { assistantId: 'planning-with-files', skills: ['document-continuity', 'recommendation-design'] },
      { assistantId: 'dashboard-creator', skills: ['officecli-data-dashboard', 'results-to-findings'] },
    ],
    outputs: ['milestones.md', 'decision-log.md', 'risk-register.md', 'deliverables.md'],
  },
];
