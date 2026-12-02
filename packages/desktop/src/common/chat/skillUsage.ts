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

/** Read a skill name from the tool title, input, description, or recorded output. */
export function readSkillName(tool: NormalizedToolCall): string | undefined {
  const title = tool.name.trim();
  const prefixedTitle = title.match(SKILL_PREFIX);
  if (!SKILL_TOOL.test(title) && !prefixedTitle) return undefined;

  const input = parseRecord(tool.input);
  const output = parseRecord(tool.output);
  const outputMetadata =
    typeof output.metadata === 'object' && output.metadata !== null && !Array.isArray(output.metadata)
      ? (output.metadata as Record<string, unknown>)
      : {};

  return (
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
