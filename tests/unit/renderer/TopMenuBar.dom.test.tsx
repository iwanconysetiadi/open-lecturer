/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

import TopMenuBar from '@/renderer/components/layout/Titlebar/TopMenuBar';

const WORKSPACES = 'common.navigation.groups.workspaces';

describe('TopMenuBar', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders Projects as a direct link that navigates on click', () => {
    const onNavigate = vi.fn();
    render(<TopMenuBar pathname='/guid' isMobile={false} onNavigate={onNavigate} />);

    fireEvent.click(screen.getByText('common.navigation.projects'));

    expect(onNavigate).toHaveBeenCalledWith('projects');
  });

  it('opens a group dropdown and navigates to the chosen item', async () => {
    const onNavigate = vi.fn();
    render(<TopMenuBar pathname='/guid' isMobile={false} onNavigate={onNavigate} />);

    fireEvent.click(screen.getByText(WORKSPACES));
    fireEvent.click(await screen.findByText('common.navigation.research'));

    expect(onNavigate).toHaveBeenCalledWith('research');
  });

  it('marks only the group that owns the current route as active', () => {
    const { rerender } = render(<TopMenuBar pathname='/research' isMobile={false} onNavigate={vi.fn()} />);
    expect(screen.getByText(WORKSPACES).closest('button')?.getAttribute('data-active')).toBe('true');
    expect(screen.getByText('common.navigation.projects').closest('button')?.getAttribute('data-active')).toBe('false');

    rerender(<TopMenuBar pathname='/projects/abc' isMobile={false} onNavigate={vi.fn()} />);
    expect(screen.getByText('common.navigation.projects').closest('button')?.getAttribute('data-active')).toBe('true');

    rerender(<TopMenuBar pathname='/settings/agent' isMobile={false} onNavigate={vi.fn()} />);
    for (const button of screen.getAllByRole('button')) {
      expect(button.getAttribute('data-active')).toBe('false');
    }
  });

  it('collapses into a single menu button on mobile', () => {
    render(<TopMenuBar pathname='/guid' isMobile onNavigate={vi.fn()} />);

    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(1);
    expect(buttons[0].getAttribute('aria-label')).toBe('common.navigation.menu');
  });
});
