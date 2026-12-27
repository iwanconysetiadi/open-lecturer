import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { ManagedAgent } from '@/renderer/utils/model/agentTypes';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

import ConnectStep, { countReadyProviders } from '@/renderer/pages/gettingStarted/steps/ConnectStep';

const agent = (backend: string, patch: Partial<ManagedAgent> = {}): ManagedAgent =>
  ({ id: backend, name: backend, backend, installed: true, status: 'online', ...patch }) as unknown as ManagedAgent;

describe('wizard connect step', () => {
  it('marks installed tools ready and offers setup for the rest', () => {
    const onSetup = vi.fn();
    render(
      <ConnectStep
        agents={[agent('gemini'), agent('claude', { installed: false })]}
        onSetup={onSetup}
        onAddModel={vi.fn()}
      />
    );

    expect(screen.getAllByText('guid.gettingStarted.connect.ready')).toHaveLength(1);
    fireEvent.click(screen.getAllByText('guid.gettingStarted.connect.install')[0]);
    expect(onSetup).toHaveBeenCalledWith(expect.objectContaining({ id: 'antigravity' }));
  });

  it('offers Vercel through setup and routes Add model', () => {
    const onAddModel = vi.fn();
    const onSetup = vi.fn();
    render(<ConnectStep agents={[]} onSetup={onSetup} onAddModel={onAddModel} />);

    expect(screen.queryByText('guid.gettingStarted.connect.comingSoon')).toBeNull();
    // Vercel is the last provider card, so its Set up button is the last one before "Add model".
    const setUpButtons = screen.getAllByText('guid.gettingStarted.connect.install');
    fireEvent.click(setUpButtons[setUpButtons.length - 1]);
    expect(onSetup).toHaveBeenCalledWith(expect.objectContaining({ id: 'vercel' }));

    onAddModel.mockClear();
    fireEvent.click(screen.getByText('guid.gettingStarted.connect.addModel'));
    expect(onAddModel).toHaveBeenCalledWith();
  });

  it('counts Vercel as ready once an AI Gateway key is saved', () => {
    const saved = [{ base_url: 'https://ai-gateway.vercel.sh/v1', api_key: 'k' }] as never;
    expect(countReadyProviders([], saved)).toBe(1);
    expect(countReadyProviders([], [])).toBe(0);
  });

  it('counts ChatGPT through the codex agent and GitHub through copilot', () => {
    expect(countReadyProviders([agent('codex'), agent('copilot'), agent('missing-one', { status: 'missing' })])).toBe(
      2
    );
    expect(countReadyProviders([agent('gemini', { status: 'missing' })])).toBe(0);
  });
});
