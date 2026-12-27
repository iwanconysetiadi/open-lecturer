/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import type { TFunction } from 'i18next';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  buildTeamPatternBrief,
  patternMemberIds,
  readTeamPattern,
  saveTeamPattern,
  TEAM_PATTERN_ACTIVITIES,
} from '@/renderer/pages/team/utils/teamActivityPattern';
import { TEAM_STORAGE_PREFIXES } from '@/renderer/pages/team/utils/teamStorage';

const NORA = 'open-lecturer-assistant';

// Echo the key and interpolation values so the brief's step list is visible.
const t = ((key: string, options?: Record<string, unknown>) =>
  options ? `${key} ${Object.values(options).join(' ')}` : key) as unknown as TFunction;

describe('teamActivityPattern', () => {
  beforeEach(() => localStorage.clear());

  it('lists Nora first and every other assistant of the activity once', () => {
    expect(patternMemberIds('writeBook')).toEqual([
      NORA,
      'word-creator',
      'scientific-plotting',
      'zotero-references',
      'research-reader',
    ]);
    expect(patternMemberIds('unknown')).toEqual([NORA]);
    expect(patternMemberIds('')).toEqual([NORA]);
  });

  it('does not offer activities that only involve Nora', () => {
    const ids = TEAM_PATTERN_ACTIVITIES.map((activity) => activity.id);
    expect(ids).toContain('writeBook');
    expect(ids).not.toContain('configureOpenLecturer');
  });

  it('remembers the pattern per team', () => {
    saveTeamPattern('team-1', { activityId: 'writeBook', memberIds: [NORA, 'word-creator'] });

    expect(readTeamPattern('team-1')).toEqual({ activityId: 'writeBook', memberIds: [NORA, 'word-creator'] });
    expect(readTeamPattern('team-2')).toBeNull();
    expect(TEAM_STORAGE_PREFIXES).toContain('team-activity-pattern-');
  });

  it.each(['not json', '{"activityId":"gone","memberIds":[]}', '{"activityId":"writeBook"}'])(
    'ignores an unusable stored value: %s',
    (value) => {
      localStorage.setItem('team-activity-pattern-team-1', value);
      expect(readTeamPattern('team-1')).toBeNull();
    }
  );

  it('leaves removed members out of the work order', () => {
    const brief = buildTeamPatternBrief({ activityId: 'writeBook', memberIds: [NORA, 'word-creator'] }, t);

    expect(brief).toContain('word-creator (textbook-chapter-writing)');
    expect(brief).not.toContain('scientific-plotting');
    expect(brief).not.toContain('research-reader');
    expect(brief).not.toContain('reviewBrief');
  });
});
