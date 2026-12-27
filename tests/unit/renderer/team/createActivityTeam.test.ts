/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Assistant } from '@/common/types/agent/assistantTypes';
import { createInstance } from 'i18next';
import {
  academicActivities,
  APPROVAL_STEP_MARKER,
  buildActivityBrief,
} from '@/renderer/pages/settings/SkillsSettings/academicActivities';
import enSettings from '@/renderer/services/i18n/locales/en-US/settings.json';
import idSettings from '@/renderer/services/i18n/locales/id-ID/settings.json';

const createTeamInvokeMock = vi.fn();
const resolveDefaultTeamAgentModelMock = vi.fn();

vi.mock('@/common', () => ({
  ipcBridge: {
    team: {
      create: { invoke: (...args: unknown[]) => createTeamInvokeMock(...args) },
    },
  },
}));

vi.mock('@renderer/pages/team/components/teamCreateModelResolver', () => ({
  resolveDefaultTeamAgentModel: (...args: unknown[]) => resolveDefaultTeamAgentModelMock(...args),
}));

import { createActivityTeam, NORA_ASSISTANT_ID } from '@/renderer/pages/home/createActivityTeam';

const assistant = (id: string, name: string, backend = 'open-lecturer') =>
  ({
    id,
    name,
    name_i18n: { 'en-US': name },
    agent: { type: backend },
  }) as unknown as Assistant;

describe('core activity deliverables', () => {
  const briefFor = async (lng: 'id-ID' | 'en-US', id: string) => {
    const i18n = createInstance();
    await i18n.init({
      lng,
      fallbackLng: 'en-US',
      // Same as the app: file paths must reach Nora unescaped.
      interpolation: { escapeValue: false },
      resources: {
        'en-US': { translation: { settings: enSettings } },
        'id-ID': { translation: { settings: idSettings } },
      },
    });
    return buildActivityBrief(academicActivities.find((item) => item.id === id)!, i18n.t);
  };

  it('names the final files in the Indonesian results folder', async () => {
    const brief = await briefFor('id-ID', 'writeManuscript');
    expect(brief).toContain('Hasil/naskah.docx, Hasil/pustaka.bib');
    expect(brief).not.toContain('Results/');
  });

  it('names the final files in the English results folder', async () => {
    expect(await briefFor('en-US', 'writeBook')).toContain('Results/book.docx');
  });

  it('marks the checking step and tells the leader it must not rewrite', async () => {
    const brief = await briefFor('en-US', 'statisticalAnalysis');
    expect(brief).toContain('[check only] research-methodology');
    expect(brief).toContain('report findings without rewriting');
  });
});

describe('activity output discovery', () => {
  it('preserves explicit format and template choices alongside suggested outputs', async () => {
    const i18n = createInstance();
    await i18n.init({ lng: 'en-US', resources: { 'en-US': { translation: { settings: enSettings } } } });
    const activity = academicActivities.find((item) => item.id === 'literatureReview')!;
    const request = 'Write a 2,000-word English review in DOCX using the attached journal-template.docx.';
    const brief = buildActivityBrief(activity, i18n.t, request);
    expect(brief).toContain(request);
    expect(brief).toContain('literature-map.md, synthesis.md');
    expect(brief).toContain('not fixed formats');
  });

  it('uses the selected language for a Quick Start without a user brief', async () => {
    const i18n = createInstance();
    await i18n.init({ lng: 'id-ID', resources: { 'id-ID': { translation: { settings: idSettings } } } });
    const activity = academicActivities.find((item) => item.id === 'literatureReview')!;
    const brief = buildActivityBrief(activity, i18n.t);
    expect(brief).toContain('wawancara brief');
    expect(brief).toContain('literature-map.md, synthesis.md');
    expect(brief).not.toMatch(/\{\{outputs\}\}|undefined/);
  });

  it('keeps the interview rules in the leader prompt instead of repeating them in the message', async () => {
    const i18n = createInstance();
    await i18n.init({ lng: 'en-US', resources: { 'en-US': { translation: { settings: enSettings } } } });
    const activity = academicActivities.find((item) => item.id === 'literatureReview')!;
    const outputBrief = i18n.t('settings.skillsHub.activityMap.outputBrief', { outputs: 'a.md, b.md' });
    expect(outputBrief).toContain('a.md, b.md');
    expect(outputBrief).toContain('discovery interview');
    // The detailed interview rules live in the leader prompt; repeating them here costs tokens on every start.
    expect(outputBrief).not.toContain('three to five');
    expect(outputBrief.length).toBeLessThan(200);
    expect(buildActivityBrief(activity, i18n.t)).not.toContain('three to five');
  });

  it('lists the suggested specialists in order, without repeating the lead', async () => {
    const i18n = createInstance();
    await i18n.init({ lng: 'en-US', resources: { 'en-US': { translation: { settings: enSettings } } } });
    const activity = academicActivities.find((item) => item.id === 'literatureReview')!;
    const brief = buildActivityBrief(activity, i18n.t);
    expect(brief).toContain(
      'literature-review (literature-mapping, research-gap-analysis) → ' +
        'research-reader (paper-reading, evidence-check) → ' +
        'zotero-references (reference-management, literature-mapping)'
    );
    expect(brief).not.toContain('open-lecturer-assistant');
    // No checkpoint is configured for this activity, so no approval wording is added.
    expect(brief).not.toContain(APPROVAL_STEP_MARKER);
    expect(brief).not.toContain('without an owner');
  });

  it('marks approval checkpoints and tells the lead to gate that step', async () => {
    const i18n = createInstance();
    await i18n.init({ lng: 'en-US', resources: { 'en-US': { translation: { settings: enSettings } } } });
    const activity = academicActivities.find((item) => item.id === 'researchProposal')!;
    const brief = buildActivityBrief(activity, i18n.t);
    expect(brief).toContain(`${APPROVAL_STEP_MARKER} academic-paper (academic-writing, section-structure)`);
    expect(brief).toContain(`Before a step marked ${APPROVAL_STEP_MARKER}`);
    expect(brief).toContain('without an owner');
    // Only the gated step carries the marker.
    expect(brief.split(APPROVAL_STEP_MARKER).length - 1).toBe(2);
  });

  it('adds no step list for lead-only configuration activities', async () => {
    const i18n = createInstance();
    await i18n.init({ lng: 'en-US', resources: { 'en-US': { translation: { settings: enSettings } } } });
    const activity = academicActivities.find((item) => item.id === 'configureOpenLecturer')!;
    expect(buildActivityBrief(activity, i18n.t)).not.toContain('Suggested specialists');
  });

  it('localizes the step and approval wording', async () => {
    const i18n = createInstance();
    await i18n.init({ lng: 'id-ID', resources: { 'id-ID': { translation: { settings: idSettings } } } });
    const activity = academicActivities.find((item) => item.id === 'writeManuscript')!;
    const brief = buildActivityBrief(activity, i18n.t);
    expect(brief).toContain('Spesialis, urutan, dan skill yang disarankan');
    expect(brief).toContain('tanpa owner');
    expect(brief).not.toMatch(/\{\{|undefined/);
  });
});

describe('createActivityTeam', () => {
  beforeEach(() => {
    createTeamInvokeMock.mockReset();
    createTeamInvokeMock.mockResolvedValue({ id: 'team-1', assistants: [] });
    resolveDefaultTeamAgentModelMock.mockReset();
    resolveDefaultTeamAgentModelMock.mockImplementation(({ assistant_id }: { assistant_id: string }) =>
      Promise.resolve(`model-${assistant_id}`)
    );
  });

  it('creates Nora-led team with deduped activity assistants', async () => {
    const assistants = [
      assistant(NORA_ASSISTANT_ID, 'Nora'),
      assistant('excel-creator', 'Excel Creator'),
      assistant('statistical-analysis', 'Statistical Analysis'),
      assistant('scientific-plotting', 'Scientific Plotting', 'claude'),
    ];

    await createActivityTeam({
      name: 'Data Analysis',
      assistantIds: ['excel-creator', 'statistical-analysis', 'statistical-analysis', 'scientific-plotting'],
      assistants,
      locale: 'en-US',
      userId: 'user-1',
      workspace: '/workspace',
    });

    expect(createTeamInvokeMock).toHaveBeenCalledWith({
      user_id: 'user-1',
      name: 'Data Analysis',
      workspace: '/workspace',
      workspace_mode: 'shared',
      agents: [
        {
          role: 'leader',
          assistant_name: 'Nora',
          assistant_id: NORA_ASSISTANT_ID,
          model: `model-${NORA_ASSISTANT_ID}`,
        },
        {
          role: 'teammate',
          assistant_name: 'Excel Creator',
          assistant_id: 'excel-creator',
          model: 'model-excel-creator',
        },
        {
          role: 'teammate',
          assistant_name: 'Statistical Analysis',
          assistant_id: 'statistical-analysis',
          model: 'model-statistical-analysis',
        },
        {
          role: 'teammate',
          assistant_name: 'Scientific Plotting',
          assistant_id: 'scientific-plotting',
          model: 'model-scientific-plotting',
        },
      ],
    });
  });

  it('never duplicates Nora when an activity references the leader id', async () => {
    await createActivityTeam({
      name: 'Review',
      assistantIds: [NORA_ASSISTANT_ID, 'reviewer-response'],
      assistants: [assistant(NORA_ASSISTANT_ID, 'Nora'), assistant('reviewer-response', 'Reviewer')],
      locale: 'en-US',
      userId: 'user-1',
      workspace: '',
    });

    const agents = createTeamInvokeMock.mock.calls[0][0].agents as Array<{ assistant_id: string; role: string }>;
    expect(agents.filter((agent) => agent.assistant_id === NORA_ASSISTANT_ID)).toHaveLength(1);
    expect(agents[0].role).toBe('leader');
  });

  it('throws the bridge error message when team creation fails', async () => {
    createTeamInvokeMock.mockResolvedValue({ __bridgeError: true, message: 'Team create failed' });

    await expect(
      createActivityTeam({
        name: 'Teaching',
        assistantIds: ['learning-design'],
        assistants: [assistant(NORA_ASSISTANT_ID, 'Nora'), assistant('learning-design', 'Learning Design')],
        locale: 'en-US',
        userId: 'user-1',
        workspace: '',
      })
    ).rejects.toThrow('Team create failed');
  });

  it('normalizes file URI workspaces before creating the team', async () => {
    await createActivityTeam({
      name: 'Optika',
      assistantIds: ['research-methodology'],
      assistants: [assistant(NORA_ASSISTANT_ID, 'Nora'), assistant('research-methodology', 'Methodology')],
      locale: 'en-US',
      userId: 'user-1',
      workspace: 'file:///D:/Optika',
    });

    expect(createTeamInvokeMock).toHaveBeenCalledWith(expect.objectContaining({ workspace: 'D:\\Optika' }));
  });

  it('creates a Nora-only team when an activity has no specialist', async () => {
    await createActivityTeam({
      name: 'Configure Open Lecturer',
      assistantIds: [],
      assistants: [assistant(NORA_ASSISTANT_ID, 'Nora')],
      locale: 'en-US',
      userId: 'user-1',
      workspace: '',
    });

    const agents = createTeamInvokeMock.mock.calls[0][0].agents as Array<{ role: string; assistant_id: string }>;
    expect(agents).toHaveLength(1);
    expect(agents[0]).toMatchObject({ role: 'leader', assistant_id: NORA_ASSISTANT_ID });
  });
});
