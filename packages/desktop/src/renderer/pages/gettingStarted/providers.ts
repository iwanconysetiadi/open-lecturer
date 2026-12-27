/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

/** One AI tool offered in the wizard. `backend` matches the agent catalog's vendor label. */
export type WizardProvider = {
  id: string;
  /** Vendor label in the agent catalog, or null when the app has no such agent yet. */
  backend: string | null;
  name: string;
  /** i18n key suffix under `guid.gettingStarted.providers.*`. */
  vendorKey: string;
  /** Brand tint used for the logo tile. */
  color: string;
  /** For tools reached with an API key: the model platform preset to open, and its host to detect a saved key. */
  apiKey?: { platform: string; host: string };
  /** Official page to install the tool from when the app has no one-click installer for it. */
  installUrl?: string;
  /** Official one-line Windows install command, shown with a Copy button. Only set when verified from the vendor's docs. */
  windowsInstall?: string;
};

export const WIZARD_PROVIDERS: WizardProvider[] = [
  {
    id: 'gemini',
    backend: 'gemini',
    name: 'Gemini',
    vendorKey: 'google',
    color: '#4285f4',
    installUrl: 'https://github.com/google-gemini/gemini-cli',
    apiKey: { platform: 'gemini', host: 'generativelanguage.googleapis.com' },
  },
  {
    id: 'antigravity',
    backend: 'antigravity',
    name: 'Antigravity',
    vendorKey: 'google',
    color: '#7c3aed',
    installUrl: 'https://antigravity.google/product/antigravity-cli/',
  },
  {
    id: 'claude',
    backend: 'claude',
    name: 'Claude',
    vendorKey: 'anthropic',
    color: '#d97757',
    installUrl: 'https://code.claude.com/docs/en/quickstart',
    windowsInstall: 'winget install Anthropic.ClaudeCode',
    apiKey: { platform: 'Anthropic', host: 'api.anthropic.com' },
  },
  {
    id: 'chatgpt',
    backend: 'codex',
    name: 'ChatGPT',
    vendorKey: 'openai',
    color: '#10a37f',
    installUrl: 'https://learn.chatgpt.com/docs/codex/cli',
    windowsInstall: 'powershell -ExecutionPolicy ByPass -c "irm https://chatgpt.com/codex/install.ps1 | iex"',
    apiKey: { platform: 'OpenAI', host: 'api.openai.com' },
  },
  {
    id: 'github',
    backend: 'copilot',
    name: 'GitHub Copilot',
    vendorKey: 'github',
    color: '#24292f',
    installUrl: 'https://github.com/github/copilot-cli',
  },
  {
    id: 'opencode',
    backend: 'opencode',
    name: 'OpenCode',
    vendorKey: 'opencode',
    color: '#0ea5e9',
    installUrl: 'https://opencode.ai',
  },
  {
    id: 'vercel',
    backend: null,
    name: 'Vercel',
    vendorKey: 'vercel',
    color: '#111111',
    apiKey: { platform: 'Vercel AI Gateway', host: 'ai-gateway.vercel.sh' },
  },
];
