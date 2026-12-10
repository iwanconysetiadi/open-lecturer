import type { NormalizedToolCall, NormalizedToolStatus } from './normalizeToolCall';

/**
 * A skill invocation extracted from tool traffic. Presentation-only: the
 * underlying tool call, its arguments, and its output stay untouched.
 */
export type SkillUsage = {
  name: string;
  status: NormalizedToolStatus;
};

const SKILL_TOOL = /^\/?skill(?:tool)?$/i;
const SKILL_PREFIX = /^\s*\/?skill(?:tool)?\b(?:\s*[:·-]\s*|\s+)(.+)$/i;
const SKILL_CONTENT = /<skill_content\b[^>]*\bname="([^"]+)"/i;
const CLI_SKILL_SHOW = /\bskills?\s+show\b/i;
const CLI_JSON_NAME = /"name"\s*:\s*"([^"]+)"/i;
const LOAD_SKILL_TEXT = /\[LOAD_SKILL:\s*([^\]]+)\]/gi;
const SAFE_SKILL_NAME = /^[A-Za-z0-9][A-Za-z0-9._/-]{0,79}$/;
const BLOCKED_NAMES = new Set(['command', 'current task', 'execute', 'skill', 'the current task', 'tool', 'unknown']);

function parseRecord(value?: string): Record<string, unknown> {
  if (!value || value.length > 64000) return {};
  try {
    const parsed: unknown = JSON.parse(value);
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function normalizeSkillName(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const name = value.trim().replace(/^\/+/, '');
  if (!SAFE_SKILL_NAME.test(name)) return undefined;
  return BLOCKED_NAMES.has(name.toLowerCase()) ? undefined : name;
}

function firstRecordValue(record: Record<string, unknown>, keys: string[]): string | undefined {
  for (const key of keys) {
    const name = normalizeSkillName(record[key]);
    if (name) return name;
  }
  return undefined;
}

/**
 * Recognize a skill loaded through the app's `skills show` CLI fallback.
 * Only a successful JSON envelope counts: shell commands routinely report
 * `completed` even when the executable exited non-zero, so the output is the
 * only trustworthy success signal here.
 */
function readCliSkillName(
  tool: NormalizedToolCall,
  input: Record<string, unknown>,
  output: Record<string, unknown>
): string | undefined {
  const command = typeof input.command === 'string' ? input.command : '';
  const haystack = [tool.name, tool.description ?? '', command].join('\n');
  if (!CLI_SKILL_SHOW.test(haystack) || output.success !== true) return undefined;
  const data =
    typeof output.data === 'object' && output.data !== null && !Array.isArray(output.data)
      ? (output.data as Record<string, unknown>)
      : {};
  return normalizeSkillName(data.name) ?? normalizeSkillName(haystack.match(CLI_JSON_NAME)?.[1]);
}

/** Read a skill name from the tool title, input, description, or recorded output. */
export function readSkillName(tool: NormalizedToolCall): string | undefined {
  const title = tool.name.trim();
  const prefixedTitle = title.match(SKILL_PREFIX);
  const input = parseRecord(tool.input);
  const output = parseRecord(tool.output);
  const outputMetadata =
    typeof output.metadata === 'object' && output.metadata !== null && !Array.isArray(output.metadata)
      ? (output.metadata as Record<string, unknown>)
      : {};
  const cliSkill = readCliSkillName(tool, input, output);
  if (!SKILL_TOOL.test(title) && !prefixedTitle && !cliSkill) return undefined;

  return (
    cliSkill ??
    normalizeSkillName(prefixedTitle?.[1]) ??
    firstRecordValue(input, ['skill', 'skill_name', 'skillName', 'id', 'name']) ??
    firstRecordValue(outputMetadata, ['name', 'skill', 'id']) ??
    normalizeSkillName(tool.description?.match(SKILL_PREFIX)?.[1]) ??
    normalizeSkillName(tool.output?.match(SKILL_CONTENT)?.[1])
  );
}

/**
 * Unique skills in first-seen order. Repeated calls update the status of the
 * same skill instead of adding duplicate chips.
 */
export function collectSkillUsage(tools: NormalizedToolCall[]): SkillUsage[] {
  const usage = new Map<string, NormalizedToolStatus>();
  for (const tool of tools) {
    const name = readSkillName(tool);
    if (!name) continue;
    const previous = usage.get(name);
    usage.set(name, previous === 'running' && tool.status === 'pending' ? 'running' : tool.status);
  }
  return Array.from(usage, ([name, status]) => ({ name, status }));
}

/**
 * `[LOAD_SKILL: name]` is a text protocol, not a tool call. The app's response
 * middleware loads the body and feeds it on the next turn, so this path does
 * not produce a native skill tool call. Collect it from assistant text and
 * thinking so the Activity chips reflect the load.
 */
export function collectRequestedSkillUsage(texts: Array<string | undefined>): SkillUsage[] {
  const usage = new Map<string, NormalizedToolStatus>();
  for (const text of texts) {
    if (!text) continue;
    for (const match of text.matchAll(LOAD_SKILL_TEXT)) {
      const name = normalizeSkillName(match[1]);
      if (name) usage.set(name, 'completed');
    }
  }
  return Array.from(usage, ([name, status]) => ({ name, status }));
}

/** Remove the `[LOAD_SKILL: …]` request from user-visible text. */
export function stripLoadSkillTags(text: string): string {
  return text
    .replace(LOAD_SKILL_TEXT, '')
    .replace(/[ \t]+\n/gu, '\n')
    .trimEnd();
}

/** Later groups win: a successful app load should override an earlier native failure. */
export function mergeSkillUsage(...groups: SkillUsage[][]): SkillUsage[] {
  const merged = new Map<string, NormalizedToolStatus>();
  for (const group of groups) {
    for (const skill of group) merged.set(skill.name, skill.status);
  }
  return Array.from(merged, ([name, status]) => ({ name, status }));
}
