import type { Assistant } from '@/common/types/agent/assistantTypes';

export type SkillSummary = {
  name: string;
  description: string;
  is_auto_inject: boolean;
  source?: string;
};

/** Resolve current assignments once for both the categorized list and the map. */
export const resolveAssistantSkills = (assistant: Assistant, skills: SkillSummary[]) => {
  const byName = new Map<string, SkillSummary>();
  for (const skill of skills) {
    if (!byName.has(skill.name) || skill.source === 'custom') byName.set(skill.name, skill);
  }
  return [...new Set([...(assistant.enabled_skills ?? []), ...(assistant.custom_skill_names ?? [])])]
    .filter((name) => {
      const skill = byName.get(name);
      return !(
        skill?.source === 'builtin' &&
        (skill.is_auto_inject || (assistant.disabled_builtin_skills ?? []).includes(name))
      );
    })
    .map((name) => ({ name, skill: byName.get(name) }));
};
