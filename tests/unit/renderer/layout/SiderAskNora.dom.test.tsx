/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import Sider from '@renderer/components/layout/Sider';

const navigate = vi.hoisted(() => vi.fn(() => Promise.resolve()));

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('react-router-dom', () => ({
  useNavigate: () => navigate,
  useLocation: () => ({ pathname: '/conversation/c1', search: '', hash: '' }),
}));
vi.mock('@renderer/pages/conversation/Preview/context/PreviewContext', () => ({
  usePreviewContext: () => ({ closePreview: vi.fn(), clearPreviewForScope: vi.fn() }),
}));
vi.mock('@renderer/hooks/context/AuthContext', () => ({ useAuth: () => ({ logout: vi.fn(), status: 'anonymous' }) }));
vi.mock('@renderer/hooks/context/LayoutContext', () => ({ useLayoutContext: () => ({ isMobile: false }) }));
vi.mock('@renderer/pages/settings/UserSettings/userProfile', () => ({
  useUserProfile: () => ({ photo: undefined }),
  formatUserName: () => 'Cony Setiadi',
  resolveUserAvatar: () => ({ gender: 'female', avatar: 1 }),
}));
vi.mock('@renderer/pages/settings/UserSettings/UserAvatar', () => ({
  default: () => <span data-testid='user-avatar' />,
}));
vi.mock('@renderer/pages/home/NoraAvatar', () => ({ default: () => <span /> }));
vi.mock('@renderer/pages/home/createActivityTeam', () => ({ NORA_ASSISTANT_ID: 'open-lecturer-assistant' }));
vi.mock('@renderer/components/layout/Sider/SiderFooter', () => ({ default: () => null }));
vi.mock('@renderer/components/layout/Sider/TeamSiderSection', () => ({ default: () => null }));
vi.mock('@renderer/pages/conversation/GroupedHistory', () => ({ default: () => null }));

describe('sidebar Nora button', () => {
  it('opens the New Chat page with Nora already chosen', () => {
    render(<Sider />);

    fireEvent.click(screen.getByRole('button', { name: 'Nora' }));
    expect(navigate).toHaveBeenCalledWith('/guid', { state: { selectedAssistantId: 'open-lecturer-assistant' } });
  });

  it('opens your profile from your avatar', () => {
    render(<Sider />);

    fireEvent.click(screen.getByRole('button', { name: 'Cony Setiadi' }));
    expect(navigate).toHaveBeenCalledWith('/settings/user');
  });
});
