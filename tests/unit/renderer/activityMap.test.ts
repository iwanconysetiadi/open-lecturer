import { describe, expect, it } from 'vitest';
import {
  academicActivities,
  ACADEMIC_ACTIVITY_CATEGORIES,
  type AcademicActivityCategory,
} from '@/renderer/pages/settings/SkillsSettings/academicActivities';

const EXPECTED_COUNTS: Record<AcademicActivityCategory, number> = {
  research: 8,
  teaching: 8,
  analysis: 9,
  writing: 9,
  others: 9,
};

describe('academic activity map', () => {
  it('contains the full activity table', () => {
    expect(academicActivities).toHaveLength(43);
    for (const category of ACADEMIC_ACTIVITY_CATEGORIES) {
      expect(academicActivities.filter((activity) => activity.category === category.id)).toHaveLength(
        EXPECTED_COUNTS[category.id]
      );
    }
  });

  it('starts every activity with Nora as lead', () => {
    for (const activity of academicActivities) {
      expect(activity.steps[0]?.assistantId).toBe('open-lecturer-assistant');
    }
  });

  it('never puts an approval checkpoint on the lead step', () => {
    for (const activity of academicActivities) {
      expect(activity.steps[0]?.approvalBefore).toBeUndefined();
    }
  });

  it('configures approval checkpoints for the writing, proposal, cleaning and course-design activities', () => {
    const gated = Object.fromEntries(
      academicActivities
        .filter((activity) => activity.steps.some((step) => step.approvalBefore))
        .map((activity) => [
          activity.id,
          activity.steps.filter((step) => step.approvalBefore).map((step) => step.assistantId),
        ])
    );
    expect(gated).toEqual({
      researchProposal: ['academic-paper'],
      designCourse: ['word-creator'],
      cleanData: ['excel-creator'],
      writeManuscript: ['academic-paper'],
      reviseManuscript: ['academic-paper'],
      thesisSection: ['academic-paper'],
      proposalDocument: ['academic-paper'],
      respondReviewers: ['academic-paper'],
    });
  });

  it('keeps the configuration activities lead-only', () => {
    for (const id of ['configureOpenLecturer', 'configureAssistants', 'troubleshootIntegration']) {
      const activity = academicActivities.find((item) => item.id === id);
      expect(activity?.steps).toHaveLength(1);
    }
  });
});
