import {
  Book,
  BookOne,
  ChartLine,
  CheckOne,
  EditName,
  Experiment,
  FolderOpen,
  Lightning,
  ListCheckbox,
  Peoples,
  Pic,
  Robot,
  Slide,
} from '@icon-park/react';
import React from 'react';
import {
  academicActivities,
  ACADEMIC_ACTIVITY_CATEGORIES,
  type AcademicActivityCategory,
} from '@renderer/pages/settings/SkillsSettings/academicActivities';
import { NORA_ASSISTANT_ID } from './createActivityTeam';
import styles from './Home.module.css';

export type QuickStartCategoryId = AcademicActivityCategory;

export type QuickStartCategory = {
  id: QuickStartCategoryId;
  labelKey: string;
  tone: string;
};

export type QuickStartItem = {
  id: string;
  titleKey: string;
  descKey: string;
  outputs: string[];
  icon: React.ReactNode;
  /** Distinct activity assistants; Nora is added as the team leader. */
  assistantIds?: string[];
};

const CATEGORY_TONES: Record<QuickStartCategoryId, string> = {
  research: styles.qsBlue,
  teaching: styles.qsTeal,
  analysis: styles.qsOrange,
  writing: styles.qsRed,
  others: styles.qsNeutral,
};

const CATEGORY_ICONS: Record<QuickStartCategoryId, React.ReactNode> = {
  research: <Experiment theme='outline' size='20' />,
  teaching: <BookOne theme='outline' size='20' />,
  analysis: <ChartLine theme='outline' size='20' />,
  writing: <EditName theme='outline' size='20' />,
  others: <ListCheckbox theme='outline' size='20' />,
};

const ACTIVITY_ICON_OVERRIDES: Record<string, React.ReactNode> = {
  reviewPaper: <CheckOne theme='outline' size='20' />,
  literatureReview: <Book theme='outline' size='20' />,
  researchGap: <Book theme='outline' size='20' />,
  planResearch: <FolderOpen theme='outline' size='20' />,
  researchMethodology: <Experiment theme='outline' size='20' />,
  researchProposal: <FolderOpen theme='outline' size='20' />,
  manageReferences: <Book theme='outline' size='20' />,
  reviewResearchWork: <CheckOne theme='outline' size='20' />,
  lectureSlides: <Slide theme='outline' size='20' />,
  teachingPresentation: <Slide theme='outline' size='20' />,
  scientificPresentation: <Slide theme='outline' size='20' />,
  technicalDiagram: <Pic theme='outline' size='20' />,
  teachingDiagram: <Pic theme='outline' size='20' />,
  supervisionSupport: <Peoples theme='outline' size='20' />,
  communityService: <Peoples theme='outline' size='20' />,
  innovationIp: <Lightning theme='outline' size='20' />,
  configureOpenLecturer: <Robot theme='outline' size='20' />,
  configureAssistants: <Robot theme='outline' size='20' />,
  troubleshootIntegration: <Robot theme='outline' size='20' />,
};

const iconFor = (activityId: string, category: QuickStartCategoryId): React.ReactNode =>
  ACTIVITY_ICON_OVERRIDES[activityId] ?? CATEGORY_ICONS[category];

export const QUICK_START_CATEGORIES: QuickStartCategory[] = ACADEMIC_ACTIVITY_CATEGORIES.map((category) => ({
  id: category.id,
  labelKey: category.labelKey,
  tone: CATEGORY_TONES[category.id],
}));

const itemsFor = (category: QuickStartCategoryId): QuickStartItem[] =>
  academicActivities
    .filter((activity) => activity.category === category)
    .map((activity) => {
      const assistantIds = Array.from(
        new Set(activity.steps.map((step) => step.assistantId).filter((id) => id !== NORA_ASSISTANT_ID))
      );
      return {
        id: activity.id,
        titleKey: `settings.skillsHub.activityMap.activities.${activity.id}`,
        descKey: `settings.skillsHub.activityMap.examples.${activity.id}`,
        outputs: activity.outputs,
        assistantIds,
        icon: iconFor(activity.id, category),
      };
    });

export const QUICK_START_ITEMS_BY_CATEGORY: Record<QuickStartCategoryId, QuickStartItem[]> = {
  research: itemsFor('research'),
  teaching: itemsFor('teaching'),
  analysis: itemsFor('analysis'),
  writing: itemsFor('writing'),
  others: itemsFor('others'),
};
