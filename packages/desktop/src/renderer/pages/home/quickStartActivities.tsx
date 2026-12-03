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
  /** Shared icon tint for every activity in this category. */
  tone: string;
};

const ACTIVITY_ICONS: Record<ActivityId, React.ReactNode> = {
  analyze: <ChartLine theme='outline' size='20' />,
  assess: <CheckOne theme='outline' size='20' />,
  proposal: <FolderOpen theme='outline' size='20' />,
  report: <EditName theme='outline' size='20' />,
  research: <Experiment theme='outline' size='20' />,
  review: <CheckOne theme='outline' size='20' />,
  teach: <BookOne theme='outline' size='20' />,
  writing: <EditName theme='outline' size='20' />,
  presentation: <Slide theme='outline' size='20' />,
  supervision: <Peoples theme='outline' size='20' />,
  laboratory: <Experiment theme='outline' size='20' />,
  curriculum: <Book theme='outline' size='20' />,
  studentSupport: <User theme='outline' size='20' />,
  library: <Book theme='outline' size='20' />,
  visualization: <ChartLine theme='outline' size='20' />,
  simulation: <Brain theme='outline' size='20' />,
  innovation: <Lightning theme='outline' size='20' />,
  communityService: <Peoples theme='outline' size='20' />,
  administration: <ListCheckbox theme='outline' size='20' />,
  development: <BookOne theme='outline' size='20' />,
  projectManagement: <Table theme='outline' size='20' />,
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
  /** Distinct activity assistants; Nora is added as the team leader. */
  assistantIds?: string[];
};

const ACTIVITY_ITEMS = Object.fromEntries(
  academicActivities.map((activity) => {
    const assistantIds = Array.from(
      new Set(activity.steps.map((step) => step.assistantId).filter((id) => id !== NORA_ASSISTANT_ID))
    );
    const item: QuickStartItem = {
      id: activity.id,
      titleKey: TITLE_KEY_OVERRIDES[activity.id] ?? `settings.skillsHub.activityMap.activities.${activity.id}`,
      descKey: `settings.skillsHub.activityMap.examples.${activity.id}`,
      assistantIds,
      icon: ACTIVITY_ICONS[activity.id],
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
    tone: styles.qsBlue,
  },
  {
    id: 'teaching',
    labelKey: 'workspace.home.quickStartCategoryTeaching',
    activityIds: ['teach', 'assess', 'curriculum', 'presentation', 'studentSupport'],
    tone: styles.qsTeal,
  },
  {
    id: 'analysis',
    labelKey: 'workspace.home.quickStartCategoryAnalysis',
    activityIds: ['analyze', 'visualization', 'simulation'],
    tone: styles.qsOrange,
  },
  {
    id: 'writing',
    labelKey: 'workspace.home.quickStartCategoryWriting',
    activityIds: ['writing', 'report', 'library', 'development'],
    tone: styles.qsPurple,
  },
  {
    id: 'others',
    labelKey: 'workspace.home.quickStartCategoryOthers',
    activityIds: ['administration', 'communityService', 'innovation', 'projectManagement'],
    tone: styles.qsNeutral,
  },
];

export const QUICK_START_ITEMS_BY_CATEGORY: Record<QuickStartCategoryId, QuickStartItem[]> = {
  research: itemsFor('research', 'proposal', 'review', 'laboratory', 'supervision'),
  teaching: itemsFor('teach', 'assess', 'curriculum', 'presentation', 'studentSupport'),
  analysis: itemsFor('analyze', 'visualization', 'simulation'),
  writing: itemsFor('writing', 'report', 'library', 'development'),
  others: itemsFor('administration', 'communityService', 'innovation', 'projectManagement'),
};
