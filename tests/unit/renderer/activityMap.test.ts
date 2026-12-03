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

  it('keeps the configuration activities lead-only', () => {
    for (const id of ['configureOpenLecturer', 'configureAssistants', 'troubleshootIntegration']) {
      const activity = academicActivities.find((item) => item.id === id);
      expect(activity?.steps).toHaveLength(1);
    }
  });
});
