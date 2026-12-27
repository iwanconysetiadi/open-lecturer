import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock('@/renderer/utils/model/agentLogo', () => ({
  useAgentLogos: () => ({}),
  resolveAgentLogo: () => null,
}));
const openExternalUrl = vi.fn(() => Promise.resolve());
vi.mock('@/renderer/utils/platform', () => ({ openExternalUrl: (url: string) => openExternalUrl(url) }));

import ProviderSetupModal from '@/renderer/pages/gettingStarted/steps/ProviderSetupModal';
import { WIZARD_PROVIDERS } from '@/renderer/pages/gettingStarted/providers';

const byId = (id: string) => WIZARD_PROVIDERS.find((provider) => provider.id === id)!;
const setUserAgent = (value: string) => Object.defineProperty(navigator, 'userAgent', { value, configurable: true });
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)';

describe('wizard provider setup guide', () => {
  beforeEach(() => {
    openExternalUrl.mockClear();
    setUserAgent(WINDOWS);
  });

  it('guides Claude on Windows with the verified command and a Copy button', () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<ProviderSetupModal provider={byId('claude')} onClose={vi.fn()} onUseApiKey={vi.fn()} />);

    expect(screen.getByText('guid.gettingStarted.setup.stepOpenTitle')).toBeTruthy();
    expect(screen.getByTestId('wizard-setup-command').textContent).toContain('winget install Anthropic.ClaudeCode');
    fireEvent.click(screen.getByTestId('wizard-setup-copy'));
    expect(writeText).toHaveBeenCalledWith('winget install Anthropic.ClaudeCode');
  });

  it('uses the official Codex command for ChatGPT', () => {
    render(<ProviderSetupModal provider={byId('chatgpt')} onClose={vi.fn()} onUseApiKey={vi.fn()} />);
    expect(screen.getByTestId('wizard-setup-command').textContent).toContain('https://chatgpt.com/codex/install.ps1');
  });

  it('sends a tool without a verified command to its official page', () => {
    render(<ProviderSetupModal provider={byId('antigravity')} onClose={vi.fn()} onUseApiKey={vi.fn()} />);
    expect(screen.queryByTestId('wizard-setup-command')).toBeNull();
    expect(screen.getByText('guid.gettingStarted.setup.stepInstallPage')).toBeTruthy();
    fireEvent.click(screen.getByTestId('wizard-setup-official'));
    expect(openExternalUrl).toHaveBeenCalledWith('https://antigravity.google/product/antigravity-cli/');
  });

  it('does not show the PowerShell steps off Windows', () => {
    setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)');
    render(<ProviderSetupModal provider={byId('claude')} onClose={vi.fn()} onUseApiKey={vi.fn()} />);
    expect(screen.queryByTestId('wizard-setup-command')).toBeNull();
    expect(screen.queryByText('guid.gettingStarted.setup.stepOpenTitle')).toBeNull();
  });

  it('asks the wizard to re-check once the user says it is installed', () => {
    const onClose = vi.fn();
    render(<ProviderSetupModal provider={byId('claude')} onClose={onClose} onUseApiKey={vi.fn()} />);
    fireEvent.click(screen.getByTestId('wizard-setup-check'));
    expect(onClose).toHaveBeenCalledWith(true);
  });

  it('offers the API key route with the right platform preset', () => {
    const onUseApiKey = vi.fn();
    render(<ProviderSetupModal provider={byId('claude')} onClose={vi.fn()} onUseApiKey={onUseApiKey} />);
    fireEvent.click(screen.getByTestId('wizard-setup-api-key'));
    expect(onUseApiKey).toHaveBeenCalledWith('Anthropic');
  });

  it('points to the support contact for people who get stuck', () => {
    render(<ProviderSetupModal provider={byId('claude')} onClose={vi.fn()} onUseApiKey={vi.fn()} />);
    fireEvent.click(screen.getByTestId('wizard-setup-support'));
    expect(openExternalUrl).toHaveBeenCalledWith('https://www.threads.com/@openlecturer');
    fireEvent.click(screen.getByTestId('wizard-setup-website'));
    expect(openExternalUrl).toHaveBeenCalledWith('https://openlecturer.site');
  });
});
