/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ManagedAgent } from '@/renderer/utils/model/agentTypes';

/**
 * Environment variable each built-in agent reads its API key from. Only agents whose
 * variable is documented are listed; every other agent keeps the generic env editor.
 */
const API_KEY_ENV_BY_BACKEND: Record<string, string> = {
  claude: 'ANTHROPIC_API_KEY',
  codex: 'OPENAI_API_KEY',
  'glm-acp-agent': 'Z_AI_API_KEY',
};

/** Name of the API-key variable for an agent, or undefined when there is no simple key field. */
export const getAgentApiKeyEnv = (agent: Pick<ManagedAgent, 'backend' | 'agent_source'>): string | undefined => {
  if (agent.agent_source === 'custom' || !agent.backend) return undefined;
  return API_KEY_ENV_BY_BACKEND[agent.backend];
};
