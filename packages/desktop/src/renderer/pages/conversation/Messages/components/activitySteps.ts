import type { TFunction } from 'i18next';
import type { NormalizedToolCall, NormalizedToolStatus } from '@/common/chat/normalizeToolCall';
import { readSkillName } from '@/common/chat/skillUsage';

export type ActivityStepKind = 'read' | 'update' | 'search' | 'prepare' | 'check';
export type ActivityTargetKind = 'file' | 'image';
export type ActivityProgressContext = { agentName?: string; userTask?: string };
type ProgressSubject = 'manuscript' | 'presentation' | 'dataset' | 'diagram' | 'researchPlan' | 'workspace';
type ProgressLabel = { active?: string; done?: string };

export type ActivityStep = {
  key: string;
  kind: ActivityStepKind;
  target?: string;
  targetKind?: ActivityTargetKind;
  subject?: ProgressSubject;
  label?: ProgressLabel;
  /** Invoked skill name, when this tool call is a Skill invocation. */
  skill?: string;
  status: NormalizedToolStatus;
  order: number;
};

const FILE_TOKEN =
  /(?:[A-Za-z]:)?[^\s"'<>|;]+?\.(?:md|markdown|mdx|tex|bib|rst|txt|log|toc|py|ts|tsx|js|jsx|json|ya?ml|toml|html?|css|scss|less|pdf|pptx?|docx?|xlsx?|csv|ipynb|png|jpe?g|gif|webp|svg|mmd|drawio)\b/i;
const FILE_END =
  /\.(?:md|markdown|mdx|tex|bib|rst|txt|log|toc|py|ts|tsx|js|jsx|json|ya?ml|toml|html?|css|scss|less|pdf|pptx?|docx?|xlsx?|csv|ipynb|png|jpe?g|gif|webp|svg|mmd|drawio)$/i;
const RAW_COMMAND =
  /(?:^\s*[&$]|Invoke-|Select-String|Select-Object|Get-Content|Get-ChildItem|ForEach-Object|powershell|cmd\.exe|curl\s|wget\s|python\s|py\s|pip\s|npm\s|pnpm\s|bun\s|node\s|git\s|\|\s*Out-|&&|\|\|)/i;
const GENERIC_LABEL =
  /^(?:(?:read|reading|write|writing|edit|editing|update|updating|prepare|preparing|check|checking|execute|executing|run|running|search|searching)(?:[_ -]*(?:file|files|tool|command|content|source|step|task))?|shell command|function call)$/i;
const basename = (value: string): string => value.split(/[\\/]/).pop() || value;

const parseRecord = (value?: string): Record<string, unknown> => {
  if (!value || value.length > 64000) return {};
  try {
    const parsed: unknown = JSON.parse(value);
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
};

const recordValue = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

const safeLabel = (value: unknown): string | undefined => {
  if (typeof value !== 'string') return undefined;
  const label = value.trim();
  if (
    !label ||
    label.length > 160 ||
    /[\n\r{}]/.test(label) ||
    RAW_COMMAND.test(label) ||
    GENERIC_LABEL.test(label) ||
    /the current task|tugas saat ini/i.test(label) ||
    !/\s/.test(label) ||
    /^[A-Za-z]:[\\/]|^[./\\]/.test(label)
  )
    return undefined;
  return label;
};

const metadataLabel = (input: Record<string, unknown>, output: Record<string, unknown>): ProgressLabel | undefined => {
  for (const record of [output, input]) {
    const progress = recordValue(record.progress ?? record.progress_metadata);
    const metadata = recordValue(record.metadata);
    const label = safeLabel(progress.label ?? progress.message ?? record.progress_label ?? metadata.progress_label);
    const active = safeLabel(progress.active ?? progress.runningLabel ?? record.running_label) ?? label;
    const done = safeLabel(progress.done ?? progress.completedLabel ?? record.completed_label) ?? label;
    if (active || done) return { active, done };
  }
  return undefined;
};

const classifyAction = (value: string): ActivityStepKind | undefined => {
  const name = value
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .replace(/[_-]+/g, ' ');
  if (/\b(?:read|open|view|load|cat|get content)\b/.test(name)) return 'read';
  if (/\b(?:check|lint|validate|verify|test|inspect|audit|select string)\b/.test(name)) return 'check';
  if (/\b(?:write|edit|update|replace|patch|save|modify|append|apply)\b/.test(name)) return 'update';
  if (/\b(?:search|grep|glob|find|query|scan|lookup|research)\b/.test(name)) return 'search';
  return undefined;
};

export const classifyActivityStep = (tool: NormalizedToolCall): ActivityStepKind =>
  classifyAction(tool.name) ?? classifyAction(tool.description ?? '') ?? 'prepare';

const fileTarget = (value: unknown): string | undefined => {
  if (typeof value !== 'string') return undefined;
  const path = value.trim().replace(/^["']|["']$/g, '');
  return path.length <= 500 && !/[\n\r|;]/.test(path) && FILE_END.test(path) && !RAW_COMMAND.test(path)
    ? path
    : undefined;
};

const resolveTarget = (
  tool: NormalizedToolCall,
  input: Record<string, unknown>,
  output: Record<string, unknown>
): string | undefined => {
  for (const record of [input, output]) {
    for (const key of ['file_path', 'path', 'file_name', 'filename', 'target_file', 'artifact_path']) {
      const path = fileTarget(record[key]);
      if (path) return path;
    }
  }
  const description = tool.description?.trim() ?? '';
  const path = fileTarget(description);
  if (path) return path;
  if (!RAW_COMMAND.test(description)) {
    const match = description.match(FILE_TOKEN);
    if (match) return match[0];
  }
  // Explicit diff output supplies a real target even when the action title is generic.
  return tool.output?.match(/^\[diff\]\s+([^\r\n]+)/m)?.[1]?.trim();
};

const resolveSubject = (context: ActivityProgressContext): ProgressSubject | undefined => {
  const task = context.userTask?.toLowerCase() ?? '';
  // Task artifact context takes priority over the assistant's usual specialty.
  if (/\b(?:slides?|slide deck|presentation|presentasi|pptx?)\b/.test(task)) return 'presentation';
  if (/\b(?:dataset|observations?|statisti\w*|csv|spreadsheet)\b/.test(task)) return 'dataset';
  if (/\b(?:diagram|schematic|svg|skematik)\b/.test(task)) return 'diagram';
  if (/\b(?:manuscript|chapter|bab|naskah|section|paper)\b/.test(task)) return 'manuscript';
  const subjects: Record<string, ProgressSubject> = {
    risa: 'manuscript',
    lina: 'presentation',
    sita: 'dataset',
    dira: 'diagram',
    rena: 'researchPlan',
    nora: 'workspace',
  };
  return subjects[context.agentName?.trim().toLowerCase() ?? ''];
};

/** Derives concise display context without changing tool execution or persisted messages. */
export const deriveActivitySteps = (
  tools: NormalizedToolCall[],
  context: ActivityProgressContext = {}
): ActivityStep[] => {
  const steps = new Map<string, ActivityStep>();
  tools.forEach((tool, order) => {
    const input = parseRecord(tool.input);
    const output = parseRecord(tool.output);
    const kind = classifyActivityStep(tool);
    const targetPath = resolveTarget(tool, input, output);
    const explicit = metadataLabel(input, output);
    const descriptionLabel = !targetPath ? safeLabel(tool.description) : undefined;
    const titleLabel = !targetPath ? safeLabel(tool.name) : undefined;
    const label =
      explicit ??
      (titleLabel || descriptionLabel
        ? { active: titleLabel ?? descriptionLabel, done: titleLabel ?? descriptionLabel }
        : undefined);
    const targetKind = targetPath
      ? 'file'
      : /\b(?:image|illustration|figure|photo|picture|chart|plot|diagram)\b/i.test(tool.name)
        ? 'image'
        : undefined;
    const subject = resolveSubject(context);
    const skill = readSkillName(tool);
    const key = [
      kind,
      skill ? `skill:${skill}` : (label?.active ?? label?.done ?? targetPath ?? targetKind ?? subject ?? ''),
    ].join(':');
    const previous = steps.get(key);
    steps.set(key, {
      key,
      kind,
      target: targetPath ? basename(targetPath) : undefined,
      targetKind,
      subject,
      label,
      skill,
      status: previous?.status === 'running' && tool.status === 'pending' ? 'running' : tool.status,
      order,
    });
  });
  return Array.from(steps.values()).toSorted((left, right) => left.order - right.order);
};

/** Formats only facts present in tool context, with localized specialty and safe fallbacks. */
export const formatActivityStepLabel = (step: ActivityStep, t: TFunction): string => {
  const variant = step.status === 'completed' ? 'done' : 'active';
  if (step.skill) {
    if (step.status === 'error') return t('conversation.activity.skill.failed', { skill: step.skill });
    if (step.status === 'canceled') return t('conversation.activity.skill.stopped', { skill: step.skill });
    return t(`conversation.activity.skill.${variant}`, { skill: step.skill });
  }
  const chapter = step.target?.match(/^(?:ch(?:apter)?|bab)[-_ ]?(\d+)(?:[-_. ]|$)/i);
  const target = chapter
    ? t('conversation.activity.labels.chapter', { number: Number(chapter[1]), file: step.target })
    : step.target;
  if (step.status === 'error' || step.status === 'canceled') {
    const state = step.status === 'error' ? 'failed' : 'stopped';
    return t(`conversation.activity.labels.${state}`, { target: target ?? t('conversation.activity.labels.result') });
  }
  const label = step.label?.[variant];
  if (label) return label;
  const subject =
    target ??
    (step.targetKind === 'image'
      ? t('conversation.activity.targetImage')
      : step.subject
        ? t(`conversation.activity.labels.subjects.${step.subject}`)
        : undefined);
  if (!subject) return t(`conversation.activity.labels.fallback.${step.kind}.${variant}`);
  return t(`conversation.activity.step.${step.kind}.${variant}`, { target: subject });
};
