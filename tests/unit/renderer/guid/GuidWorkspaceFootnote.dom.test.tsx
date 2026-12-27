/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import GuidWorkspaceFootnote from '@/renderer/pages/guid/components/GuidWorkspaceFootnote';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/common', () => ({ ipcBridge: { dialog: { showOpen: { invoke: vi.fn() } } } }));
vi.mock('@/renderer/components/workspace', () => ({
  addRecentWorkspace: vi.fn(),
  getRecentWorkspaces: () => ['C:\\work\\kuantum'],
}));
vi.mock('@/renderer/components/base', () => ({ OlInlineSearchInput: () => null }));

/** Open the picker with its trigger placed at a given height in a 768px window. */
const openAt = (top: number): HTMLElement => {
  render(<GuidWorkspaceFootnote workspaceDir='' onSelectWorkspace={vi.fn()} onClearWorkspace={vi.fn()} />);
  const trigger = screen.getByTestId('workspace-selector-btn');
  vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue({ top, bottom: top + 32, left: 40 } as DOMRect);
  fireEvent.click(trigger);
  return screen.getByText('kuantum').closest('[style]') as HTMLElement;
};

describe('project picker popup', () => {
  afterEach(() => vi.restoreAllMocks());

  it('opens below its button, like the other composer menus', () => {
    const popup = openAt(300);

    expect(popup.style.top).toBe('338px');
    expect(popup.style.bottom).toBe('');
    expect(popup.style.maxHeight).toBe('360px');
  });

  it('flips above only when there is no room below', () => {
    const popup = openAt(700);

    expect(popup.style.bottom).toBe('74px');
    expect(popup.style.top).toBe('');
  });
});
