/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import type { TFunction } from 'i18next';
import { NORA_ASSISTANT_ID } from '@renderer/pages/home/createActivityTeam';
import {
  academicActivities,
  buildActivityBrief,
  type AcademicActivity,
} from '@renderer/pages/settings/SkillsSettings/academicActivities';

const STORAGE_PREFIX = 'team-activity-pattern-';

/** The activity a team was created from, and the assistants it started with. */
export type TeamPattern = {
  activityId: string;
  memberIds: string[];
};

/** Activities that can shape a team: they name at least one specialist besides Nora. */
export const TEAM_PATTERN_ACTIVITIES: AcademicActivity[] = academicActivities.filter((activity) =>
  activity.steps.some((step) => step.assistantId !== NORA_ASSISTANT_ID)
);

const findActivity = (activityId: string) => TEAM_PATTERN_ACTIVITIES.find((activity) => activity.id === activityId);

/** Assistant IDs for a pattern: Nora first, then each specialist once. */
export function patternMemberIds(activityId: string): string[] {
  const specialists = findActivity(activityId)?.steps.map((step) => step.assistantId) ?? [];
  return Array.from(new Set([NORA_ASSISTANT_ID, ...specialists]));
}

export function saveTeamPattern(teamId: string, pattern: TeamPattern): void {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${teamId}`, JSON.stringify(pattern));
  } catch {
    // The team works without the suggestion card.
  }
}

/** Returns null when nothing usable is stored for the team. */
export function readTeamPattern(teamId: string): TeamPattern | null {
  try {
    const value = JSON.parse(localStorage.getItem(`${STORAGE_PREFIX}${teamId}`) ?? 'null') as TeamPattern | null;
    if (!value || !Array.isArray(value.memberIds) || !findActivity(value.activityId)) return null;
    return value;
  } catch {
    return null;
  }
}

/** The activity's work order, limited to the assistants the team started with. */
export function buildTeamPatternBrief(pattern: TeamPattern, t: TFunction): string {
  const activity = findActivity(pattern.activityId);
  if (!activity) return '';
  const [lead, ...specialists] = activity.steps;
  const steps = [lead, ...specialists.filter((step) => pattern.memberIds.includes(step.assistantId))];
  return buildActivityBrief({ ...activity, steps }, t);
}
