/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import SiderToolbar from '@renderer/components/layout/Sider/SiderNav/SiderToolbar';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@renderer/pages/home/NoraAvatar', () => ({ default: () => <span data-testid='nora-avatar' /> }));

vi.mock('@renderer/pages/settings/UserSettings/userProfile', () => ({
  useUserProfile: () => ({ photo: undefined }),
  formatUserName: () => 'Cony Setiadi',
  resolveUserAvatar: () => ({ gender: 'female', avatar: 1 }),
}));
vi.mock('@renderer/pages/settings/UserSettings/UserAvatar', () => ({
  default: () => <span data-testid='user-avatar' />,
}));

const tooltipProps = { disabled: true } as unknown as React.ComponentProps<typeof SiderToolbar>['siderTooltipProps'];

describe('sidebar toolbar', () => {
  it('has Nora beside New Chat, one click away', () => {
    const onAskNora = vi.fn();
    const onNewChat = vi.fn();
    render(
      <SiderToolbar
        isMobile={false}
        collapsed={false}
        siderTooltipProps={tooltipProps}
        onNewChat={onNewChat}
        onAskNora={onAskNora}
        onOpenUser={vi.fn()}
      />
    );

    const button = screen.getByRole('button', { name: 'Nora' });
    expect(button).toContainElement(screen.getByTestId('nora-avatar'));

    fireEvent.click(button);
    expect(onAskNora).toHaveBeenCalledTimes(1);
    expect(onNewChat).not.toHaveBeenCalled();
  });

  it('puts your own avatar just before Nora', () => {
    const onOpenUser = vi.fn();
    render(
      <SiderToolbar
        isMobile={false}
        collapsed={false}
        siderTooltipProps={tooltipProps}
        onNewChat={vi.fn()}
        onAskNora={vi.fn()}
        onOpenUser={onOpenUser}
      />
    );

    const you = screen.getByRole('button', { name: 'Cony Setiadi' });
    const nora = screen.getByRole('button', { name: 'Nora' });
    expect(you).toContainElement(screen.getByTestId('user-avatar'));
    expect(you.compareDocumentPosition(nora) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    fireEvent.click(you);
    expect(onOpenUser).toHaveBeenCalledTimes(1);
  });

  it('holds both faces in one capsule, apart from New Chat', () => {
    render(
      <SiderToolbar
        isMobile={false}
        collapsed={false}
        siderTooltipProps={tooltipProps}
        onNewChat={vi.fn()}
        onAskNora={vi.fn()}
        onOpenUser={vi.fn()}
      />
    );

    const capsule = screen.getByTestId('sider-faces');
    expect(capsule).toContainElement(screen.getByRole('button', { name: 'Cony Setiadi' }));
    expect(capsule).toContainElement(screen.getByRole('button', { name: 'Nora' }));
    expect(capsule).not.toContainElement(screen.getByText('conversation.welcome.newConversation'));
  });
});
