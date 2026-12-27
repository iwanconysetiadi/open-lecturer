import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const platform = vi.hoisted(() => ({ desktop: true, mac: false }));
const themeState = vi.hoisted(() => ({ theme: 'light', setTheme: vi.fn() }));
const navigateMock = vi.hoisted(() => vi.fn());

// The model picker has its own tests
vi.mock('@/renderer/components/layout/Titlebar/AssistantModels', () => ({ default: () => null }));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock('react-router-dom', () => ({
  useLocation: () => ({ pathname: '/conversation/test', search: '', hash: '' }),
  useNavigate: () => navigateMock,
}));
vi.mock('@/common', () => ({
  ipcBridge: { conversation: { get: { invoke: vi.fn() } } },
}));
vi.mock('@/common/config/constants', () => ({ TEAM_MODE_ENABLED: false }));
vi.mock('@renderer/pages/conversation/GroupedHistory/ConversationSearchPopover', () => ({ default: () => null }));
vi.mock('@/renderer/components/layout/Titlebar/MobileConversationBrand', () => ({ default: () => null }));
vi.mock('@/renderer/components/layout/WindowControls', () => ({
  default: ({ iconSize, strokeWidth }: { iconSize?: number; strokeWidth?: number }) => (
    <div data-testid='window-controls' data-icon-size={iconSize} data-stroke-width={strokeWidth} />
  ),
}));
vi.mock('@/renderer/hooks/context/LayoutContext', () => ({
  useLayoutContext: () => ({ isMobile: false }),
}));
vi.mock('@/renderer/hooks/context/NavigationHistoryContext', () => ({
  useNavigationHistory: () => null,
}));
vi.mock('@/renderer/hooks/context/FeedbackContext', () => ({
  useFeedback: () => ({ openFeedback: vi.fn() }),
}));
vi.mock('@/renderer/services/feedback/resolveFeedbackModule', () => ({
  resolveFeedbackModule: () => 'conversation-session',
}));
vi.mock('@renderer/pages/conversation/Preview/context/PreviewContext', () => ({
  usePreviewContext: () => ({ closePreview: vi.fn() }),
}));
vi.mock('@renderer/hooks/context/ThemeContext', () => ({
  useThemeContext: () => themeState,
}));
vi.mock('@/renderer/utils/platform', () => ({
  isElectronDesktop: () => platform.desktop,
  isMacOS: () => platform.mac,
}));

import Titlebar from '@/renderer/components/layout/Titlebar';

describe('Titlebar brand, theme toggle and help', () => {
  beforeEach(() => {
    platform.desktop = true;
    platform.mac = false;
    themeState.theme = 'light';
    themeState.setTheme.mockClear();
    navigateMock.mockClear();
  });

  it('shows the app logo as the first element of the titlebar', () => {
    const { container } = render(<Titlebar workspaceAvailable={false} />);

    const first = container.querySelector('.app-titlebar__menu')?.firstElementChild;
    expect(first?.tagName).toBe('IMG');
    expect(first?.getAttribute('alt')).toBe('Open Lecturer');
  });

  it('switches to dark mode from the titlebar toggle when the theme is light', () => {
    render(<Titlebar workspaceAvailable={false} />);

    fireEvent.click(screen.getByRole('button', { name: 'settings.darkMode' }));

    expect(themeState.setTheme).toHaveBeenCalledWith('dark');
  });

  it('switches to light mode when the theme is dark', () => {
    themeState.theme = 'dark';
    render(<Titlebar workspaceAvailable={false} />);

    fireEvent.click(screen.getByRole('button', { name: 'settings.lightMode' }));

    expect(themeState.setTheme).toHaveBeenCalledWith('light');
  });

  it('opens the Help page from the titlebar help button', () => {
    render(<Titlebar workspaceAvailable={false} />);

    fireEvent.click(screen.getByRole('button', { name: 'settings.help.contextual' }));

    expect(navigateMock).toHaveBeenCalledWith(expect.stringMatching(/^\/settings\/help/));
  });

  it('places theme toggle and help before the window controls on Windows', () => {
    render(<Titlebar workspaceAvailable={false} />);

    const theme = screen.getByRole('button', { name: 'settings.darkMode' });
    const help = screen.getByRole('button', { name: 'settings.help.contextual' });
    const controls = screen.getByTestId('window-controls');

    expect(theme.compareDocumentPosition(help) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(help.nextElementSibling).toBe(controls);
  });

  it('draws theme, help and window controls at one size and line weight', () => {
    render(<Titlebar workspaceAvailable={false} />);

    for (const name of ['settings.darkMode', 'settings.help.contextual']) {
      const icon = screen.getByRole('button', { name }).querySelector('svg');
      expect(icon).toHaveAttribute('width', '17');
      expect(icon?.querySelector('[stroke-width]')).toHaveAttribute('stroke-width', '2.5');
    }
    expect(screen.getByTestId('window-controls')).toHaveAttribute('data-icon-size', '17');
    expect(screen.getByTestId('window-controls')).toHaveAttribute('data-stroke-width', '2.5');
  });

  it('moves desktop navigation into a menu when the window narrows', () => {
    vi.stubGlobal('innerWidth', 1200);
    try {
      render(<Titlebar workspaceAvailable={false} />);
      expect(screen.queryByRole('button', { name: 'common.navigation.menu' })).not.toBeInTheDocument();

      vi.stubGlobal('innerWidth', 860);
      fireEvent(window, new Event('resize'));

      expect(screen.getByRole('button', { name: 'common.navigation.menu' })).toBeVisible();
      expect(screen.getByTestId('window-controls')).toBeVisible();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
