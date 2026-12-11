import { beforeAll, describe, expect, it } from 'vitest';
import { createInstance } from 'i18next';
import enConversation from '@/renderer/services/i18n/locales/en-US/conversation.json';
import idConversation from '@/renderer/services/i18n/locales/id-ID/conversation.json';
import type { NormalizedToolCall } from '@/common/chat/normalizeToolCall';
import {
  collectRequestedSkillUsage,
  collectSkillUsage,
  mergeSkillUsage,
  readSkillName,
  stripLoadSkillTags,
} from '@/common/chat/skillUsage';
import {
  classifyActivityStep,
  deriveActivitySteps,
  formatActivityStepLabel,
} from '@/renderer/pages/conversation/Messages/components/activitySteps';

const tool = (overrides: Partial<NormalizedToolCall>): NormalizedToolCall => ({
  key: 'tool-1',
  name: 'read_file',
  status: 'completed',
  ...overrides,
});

const skillContent = (name: string) => `<skill_content name="${name}">\n# Skill: ${name}\n</skill_content>`;

describe('contextual progress labels', () => {
  const i18n = createInstance();
  beforeAll(async () => {
    await i18n.init({
      lng: 'en-US',
      fallbackLng: 'en-US',
      resources: {
        'en-US': { translation: { conversation: enConversation } },
        'id-ID': { translation: { conversation: idConversation } },
      },
    });
  });
  const label = (item: NormalizedToolCall, context = {}, language = 'en-US') =>
    formatActivityStepLabel(deriveActivitySteps([item], context)[0], i18n.getFixedT(language));

  it('uses real Windows file metadata and its chapter number ahead of specialty', () => {
    const item = tool({ input: JSON.stringify({ file_path: 'D:\\Optika\\chapters\\ch05.tex' }) });
    expect(label(item, { agentName: 'Lina' })).toBe('Read Chapter 5 · ch05.tex');
  });

  it('prefers explicit result progress metadata to a generic operation or filename', () => {
    const item = tool({
      description: 'chapter-5.md',
      output: JSON.stringify({ progress: { completedLabel: 'Reviewed Chapter 5' } }),
    });
    expect(label(item)).toBe('Reviewed Chapter 5');
  });

  it('retains slide progress only when the actual metadata supplies it', () => {
    const item = tool({
      name: 'execute',
      status: 'running',
      input: JSON.stringify({ progress: { label: 'Building slide 10 of 12...' } }),
    });
    expect(label(item, { agentName: 'Lina' })).toBe('Building slide 10 of 12...');
  });

  it('uses a file target instead of the usual assistant vocabulary', () => {
    expect(
      label(tool({ name: 'edit', input: JSON.stringify({ path: '/slides/layout.html' }) }), { agentName: 'Sita' })
    ).toBe('Updated layout.html');
  });

  it.each([
    ['Risa', 'manuscript source'],
    ['Lina', 'presentation source'],
    ['Sita', 'dataset'],
    ['Dira', 'diagram'],
    ['Rena', 'research plan'],
  ])('uses %s vocabulary without inventing quantities', (agentName, subject) => {
    expect(label(tool({ name: 'execute' }), { agentName })).toBe(`Prepared ${subject}`);
  });

  it('uses generic labels for Nora instead of a vague workspace subject', () => {
    expect(label(tool({ name: 'execute' }), { agentName: 'Nora' })).toBe('Next step prepared');
    expect(label(tool({ name: 'read' }), { agentName: 'Nora' })).toBe('Read source');
  });

  it('uses the requested artifact ahead of the assistant specialty', () => {
    expect(label(tool({ name: 'execute' }), { agentName: 'Risa', userTask: 'Prepare an SVG diagram' })).toBe(
      'Prepared diagram'
    );
  });

  it('uses useful generic fallbacks for malformed or absent metadata', () => {
    expect(label(tool({ input: '{invalid', description: 'the current task' }))).toBe('Read source');
    expect(label(tool({ name: 'edit' }))).toBe('Updated content');
    expect(label(tool({ name: 'execute', status: 'running' }))).toBe('Preparing next step…');
  });

  it('does not convert task text into unproven execution details', () => {
    const text = label(tool({ name: 'execute' }), { agentName: 'Lina', userTask: 'Make 12 slides about chapter 6' });
    expect(text).toBe('Prepared presentation source');
    expect(text).not.toMatch(/12|6|current task/);
  });

  it('deduplicates equivalent labels without exposing commands', () => {
    const steps = deriveActivitySteps(
      [1, 2, 3].map((id) =>
        tool({ key: String(id), name: 'execute', description: 'Select-String -Path main.log -Pattern Error' })
      )
    );
    expect(steps).toHaveLength(1);
    expect(formatActivityStepLabel(steps[0], i18n.getFixedT('en-US'))).toBe('Checked result');
  });

  it('localizes safe fallbacks and includes failure targets', () => {
    expect(label(tool({ name: 'edit' }), {}, 'id-ID')).toBe('Konten diperbarui');
    expect(label(tool({ status: 'error', input: JSON.stringify({ path: 'manuscript.tex' }) }))).toBe(
      'Could not finish manuscript.tex'
    );
  });
});

describe('skill usage', () => {
  const i18n = createInstance();
  beforeAll(async () => {
    await i18n.init({
      lng: 'en-US',
      fallbackLng: 'en-US',
      resources: {
        'en-US': { translation: { conversation: enConversation } },
        'id-ID': { translation: { conversation: idConversation } },
      },
    });
  });
  const label = (item: NormalizedToolCall, language = 'en-US') =>
    formatActivityStepLabel(deriveActivitySteps([item])[0], i18n.getFixedT(language));

  it('names a skill invoked through the opencode-style raw input', () => {
    const item = tool({
      name: 'skill',
      status: 'completed',
      input: JSON.stringify({ id: 'lecture-notes' }),
      output: skillContent('lecture-notes'),
    });

    expect(readSkillName(item)).toBe('lecture-notes');
    expect(deriveActivitySteps([item])[0]).toMatchObject({ skill: 'lecture-notes', kind: 'prepare' });
    expect(label(item)).toBe('Used skill lecture-notes');
    expect(collectSkillUsage([item])).toEqual([{ name: 'lecture-notes', status: 'completed' }]);
  });

  it('names a skill from a labeled tool description and from recorded skill content', () => {
    expect(readSkillName(tool({ name: 'Skill', description: 'Skill scientific-validation' }))).toBe(
      'scientific-validation'
    );
    expect(readSkillName(tool({ name: 'skill', input: '{}', output: skillContent('i18n') }))).toBe('i18n');
  });

  it('names a skill loaded through the CLI helper fallback', () => {
    const command = 'echo \'{"name":"academic-writing"}\' | & $env:OPEN_LECTURER_HELPER_BIN skills show';
    const item = tool({
      name: command,
      status: 'completed',
      input: JSON.stringify({ command, cwd: 'D:\\Data' }),
      output: JSON.stringify({ success: true, data: { name: 'academic-writing', body: 'rules' } }),
    });

    expect(readSkillName(item)).toBe('academic-writing');
    expect(collectSkillUsage([item])).toEqual([{ name: 'academic-writing', status: 'completed' }]);
    expect(deriveActivitySteps([item])[0].skill).toBe('academic-writing');
  });

  it('does not report a failed CLI helper attempt as a loaded skill', () => {
    const command = 'printf \'%s\' \'{"name":"academic-writing"}\' | skills show';
    const item = tool({
      name: command,
      status: 'completed',
      input: JSON.stringify({ command }),
      output: 'printf : The term is not recognized. Exit code: 1',
    });

    expect(readSkillName(item)).toBeUndefined();
    expect(collectSkillUsage([item])).toEqual([]);
  });

  it('collects [LOAD_SKILL] requests from assistant text and thinking', () => {
    const usage = collectRequestedSkillUsage([
      'I will use [LOAD_SKILL: academic-writing].',
      'Need [load_skill: pdf] and [LOAD_SKILL: academic-writing] again.',
    ]);

    expect(usage).toEqual([
      { name: 'academic-writing', status: 'completed' },
      { name: 'pdf', status: 'completed' },
    ]);
  });

  it('lets a successful app load override an earlier native skill failure', () => {
    const nativeFailure = collectSkillUsage([
      tool({ name: 'skill', status: 'error', input: JSON.stringify({ id: 'academic-writing' }) }),
    ]);
    const requested = collectRequestedSkillUsage(['[LOAD_SKILL: academic-writing]']);

    expect(mergeSkillUsage(nativeFailure, requested)).toEqual([{ name: 'academic-writing', status: 'completed' }]);
  });

  it('strips [LOAD_SKILL] tags from user-visible text', () => {
    const text = 'Before [LOAD_SKILL: academic-writing] after';

    expect(stripLoadSkillTags(text)).not.toContain('LOAD_SKILL');
    expect(stripLoadSkillTags(text)).toContain('Before');
    expect(stripLoadSkillTags(text)).toContain('after');
  });

  it('shows skill progress labels instead of generic preparation text', () => {
    const item = tool({ name: 'skill', status: 'running', input: JSON.stringify({ id: 'testing' }) });
    expect(label(item)).toBe('Using skill testing');
    expect(label(tool({ name: 'skill', status: 'error', input: JSON.stringify({ id: 'testing' }) }))).toBe(
      'Skill testing failed'
    );
    expect(label(tool({ name: 'skill', status: 'canceled', input: JSON.stringify({ id: 'testing' }) }))).toBe(
      'Stopped skill testing'
    );
  });

  it('deduplicates repeated skills while keeping different skills separate', () => {
    const tools = [
      tool({ key: 'a1', name: 'skill', status: 'completed', input: JSON.stringify({ skill: 'lecture-notes' }) }),
      tool({ key: 'a2', name: 'skill', status: 'running', input: JSON.stringify({ skill: 'lecture-notes' }) }),
      tool({ key: 'b1', name: 'skill', status: 'completed', input: JSON.stringify({ skill: 'testing' }) }),
    ];

    expect(deriveActivitySteps(tools).map((step) => step.skill)).toEqual(['lecture-notes', 'testing']);
    expect(collectSkillUsage(tools)).toEqual([
      { name: 'lecture-notes', status: 'running' },
      { name: 'testing', status: 'completed' },
    ]);
  });

  it('does not treat skill-like output from another tool as a skill invocation', () => {
    const item = tool({ name: 'read_file', output: skillContent('lecture-notes') });
    expect(readSkillName(item)).toBeUndefined();
    expect(collectSkillUsage([item])).toEqual([]);
    expect(deriveActivitySteps([item])[0].skill).toBeUndefined();
  });

  it('localizes skill labels', () => {
    const item = tool({ name: 'skill', status: 'completed', input: JSON.stringify({ id: 'lecture-notes' }) });
    expect(label(item, 'id-ID')).toBe('Skill lecture-notes digunakan');
  });
});

describe('activity step derivation', () => {
  it('turns a file read into a semantic step with the file name', () => {
    const [step] = deriveActivitySteps([tool({ description: '/workspace/chapter-06.md' })]);

    expect(step).toMatchObject({ kind: 'read', target: 'chapter-06.md', targetKind: 'file' });
  });

  it('never exposes a raw shell command as the step target', () => {
    const command = 'Invoke-WebRequest https://example.com/image.png -OutFile C:\\tmp\\asset.png';
    const [step] = deriveActivitySteps([
      tool({
        name: 'shell',
        description: command,
      }),
    ]);

    expect(step.kind).toBe('prepare');
    expect(step.target).toBeUndefined();
    expect(JSON.stringify(step)).not.toContain('Invoke-WebRequest');
  });

  it('marks image generation as a reference-image step', () => {
    const [step] = deriveActivitySteps([
      tool({
        name: 'Image generation',
        description: 'Create a reference illustration',
      }),
    ]);

    expect(step.targetKind).toBe('image');
  });

  it('keeps PowerShell log inspection commands behind activity details', () => {
    const [step] = deriveActivitySteps([
      tool({ name: 'execute', description: "Select-String -Path main.log -Pattern 'Error'" }),
    ]);
    expect(step.target).toBeUndefined();
  });

  it('updates the same semantic step in place instead of duplicating it', () => {
    const steps = deriveActivitySteps([
      tool({ key: 'edit-1', name: 'edit', description: '/workspace/chapter-06.md', status: 'running' }),
      tool({ key: 'edit-2', name: 'edit', description: '/workspace/chapter-06.md', status: 'completed' }),
    ]);

    expect(steps).toHaveLength(1);
    expect(steps[0]).toMatchObject({ kind: 'update', status: 'completed', target: 'chapter-06.md' });
  });

  it('classifies validation and search tools without showing their arguments', () => {
    expect(classifyActivityStep(tool({ name: 'validate_document' }))).toBe('check');
    expect(classifyActivityStep(tool({ name: 'grep', description: 'needle in chapter-06.md' }))).toBe('search');
  });
});
