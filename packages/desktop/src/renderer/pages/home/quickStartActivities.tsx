import {
  Book,
  BookOne,
  Brain,
  ChartLine,
  CheckOne,
  EditName,
  Experiment,
  FolderOpen,
  Lightning,
  ListCheckbox,
  Peoples,
  Plus,
  Slide,
  Table,
  User,
} from '@icon-park/react';
import React from 'react';
import { academicActivities } from '@renderer/pages/settings/SkillsSettings/academicActivities';
import { NORA_ASSISTANT_ID } from './createActivityTeam';
import styles from './Home.module.css';

type ActivityId = (typeof academicActivities)[number]['id'];

export type QuickStartCategoryId = 'research' | 'teaching' | 'analysis' | 'writing' | 'others';

export type QuickStartCategory = {
  id: QuickStartCategoryId;
  labelKey: string;
  activityIds: ActivityId[];
};

type ActivityVisual = {
  icon: React.ReactNode;
  tone: string;
};

const ACTIVITY_VISUALS: Record<ActivityId, ActivityVisual> = {
  analyze: { icon: <ChartLine theme='outline' size='16' />, tone: styles.qsTeal },
  assess: { icon: <CheckOne theme='outline' size='16' />, tone: styles.qsRed },
  proposal: { icon: <FolderOpen theme='outline' size='16' />, tone: styles.qsOrange },
  report: { icon: <EditName theme='outline' size='16' />, tone: styles.qsBlue },
  research: { icon: <Experiment theme='outline' size='16' />, tone: styles.qsTeal },
  review: { icon: <CheckOne theme='outline' size='16' />, tone: styles.qsPurple },
  teach: { icon: <BookOne theme='outline' size='16' />, tone: styles.qsRed },
  writing: { icon: <EditName theme='outline' size='16' />, tone: styles.qsBlue },
  presentation: { icon: <Slide theme='outline' size='16' />, tone: styles.qsOrange },
  supervision: { icon: <Peoples theme='outline' size='16' />, tone: styles.qsPurple },
  laboratory: { icon: <Experiment theme='outline' size='16' />, tone: styles.qsTeal },
  curriculum: { icon: <Book theme='outline' size='16' />, tone: styles.qsBlue },
  studentSupport: { icon: <User theme='outline' size='16' />, tone: styles.qsPurple },
  library: { icon: <Book theme='outline' size='16' />, tone: styles.qsOrange },
  visualization: { icon: <ChartLine theme='outline' size='16' />, tone: styles.qsTeal },
  simulation: { icon: <Brain theme='outline' size='16' />, tone: styles.qsBlue },
  innovation: { icon: <Lightning theme='outline' size='16' />, tone: styles.qsOrange },
  communityService: { icon: <Peoples theme='outline' size='16' />, tone: styles.qsRed },
  administration: { icon: <ListCheckbox theme='outline' size='16' />, tone: styles.qsPurple },
  development: { icon: <BookOne theme='outline' size='16' />, tone: styles.qsBlue },
  projectManagement: { icon: <Table theme='outline' size='16' />, tone: styles.qsTeal },
};

// Two activity labels are phrased for the Quick Start context while keeping the
// activity map examples and assistant assignments unchanged.
const TITLE_KEY_OVERRIDES: Partial<Record<ActivityId, string>> = {
  library: 'workspace.home.quickStartReferenceTitle',
  development: 'workspace.home.quickStartProfessionalDocumentsTitle',
};

export type QuickStartItem = {
  id: string;
  titleKey: string;
  descKey: string;
  icon: React.ReactNode;
  tone: string;
  /** Distinct activity assistants; Nora is added as the team leader. */
  assistantIds?: string[];
  /** Number of activity assistants; Nora is added as the team leader. */
  memberCount?: number;
  focusOnly?: boolean;
};

const ACTIVITY_ITEMS = Object.fromEntries(
  academicActivities.map((activity) => {
    const assistantIds = Array.from(
      new Set(activity.steps.map((step) => step.assistantId).filter((id) => id !== NORA_ASSISTANT_ID))
    );
    const visual = ACTIVITY_VISUALS[activity.id];
    const item: QuickStartItem = {
      id: activity.id,
      titleKey: TITLE_KEY_OVERRIDES[activity.id] ?? `settings.skillsHub.activityMap.activities.${activity.id}`,
      descKey: `settings.skillsHub.activityMap.examples.${activity.id}`,
      assistantIds,
      memberCount: assistantIds.length,
      icon: visual.icon,
      tone: visual.tone,
    };
    return [activity.id, item];
  })
) as Record<ActivityId, QuickStartItem>;

const itemsFor = (...ids: ActivityId[]): QuickStartItem[] => ids.map((id) => ACTIVITY_ITEMS[id]);

export const QUICK_START_CATEGORIES: QuickStartCategory[] = [
  {
    id: 'research',
    labelKey: 'workspace.home.quickStartCategoryResearch',
    activityIds: ['research', 'proposal', 'review', 'laboratory', 'supervision'],
  },
  {
    id: 'teaching',
    labelKey: 'workspace.home.quickStartCategoryTeaching',
    activityIds: ['teach', 'assess', 'curriculum', 'presentation', 'studentSupport'],
  },
  {
    id: 'analysis',
    labelKey: 'workspace.home.quickStartCategoryAnalysis',
    activityIds: ['analyze', 'visualization', 'simulation'],
  },
  {
    id: 'writing',
    labelKey: 'workspace.home.quickStartCategoryWriting',
    activityIds: ['writing', 'report', 'library', 'development'],
  },
  {
    id: 'others',
    labelKey: 'workspace.home.quickStartCategoryOthers',
    activityIds: ['administration', 'communityService', 'innovation', 'projectManagement'],
  },
];

export const QUICK_START_ITEMS_BY_CATEGORY: Record<QuickStartCategoryId, QuickStartItem[]> = {
  research: itemsFor('research', 'proposal', 'review', 'laboratory', 'supervision'),
  teaching: itemsFor('teach', 'assess', 'curriculum', 'presentation', 'studentSupport'),
  analysis: itemsFor('analyze', 'visualization', 'simulation'),
  writing: itemsFor('writing', 'report', 'library', 'development'),
  others: itemsFor('administration', 'communityService', 'innovation', 'projectManagement'),
};

/** Custom entry that always sits after the category-filtered activities. */
export const QUICK_START_CUSTOM_ITEM: QuickStartItem = {
  id: 'custom',
  titleKey: 'workspace.home.quickStartMoreTitle',
  descKey: 'workspace.home.quickStartMoreDesc',
  icon: <Plus theme='outline' size='16' />,
  tone: styles.qsMuted,
  focusOnly: true,
};
