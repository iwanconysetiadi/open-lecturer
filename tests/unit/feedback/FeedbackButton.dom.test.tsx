/**
 * @license
 * Copyright 2026 Open Lecturer
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 *
 * White-box tests for FeedbackButton: verifies the button is intentionally
 * disabled in Open Lecturer: it renders nothing and never opens feedback.
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfigProvider } from '@arco-design/web-react';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k: string) => k, i18n: { language: 'en' } }),
}));

const openFeedbackMock = vi.fn(() => Promise.resolve());
vi.mock('@/renderer/hooks/context/FeedbackContext', () => ({
  useFeedback: () => ({ openFeedback: openFeedbackMock }),
}));

import FeedbackButton from '@/renderer/components/base/FeedbackButton';

const renderButton = (ui: React.ReactElement) => render(<ConfigProvider>{ui}</ConfigProvider>);

describe('FeedbackButton', () => {
  beforeEach(() => {
    openFeedbackMock.mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders nothing because reporting entry points are disabled', () => {
    const { container } = renderButton(<FeedbackButton module='mcp-tools' />);
    expect(screen.queryByText('settings.oneClickFeedback')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(container.querySelector('.arco-btn, a, button')).toBeNull();
  });

  it('never calls openFeedback, with or without a module', () => {
    renderButton(
      <>
        <FeedbackButton module='agent-detection' />
        <FeedbackButton />
      </>
    );
    expect(openFeedbackMock).not.toHaveBeenCalled();
  });

  it('does not intercept clicks on wrapping handlers', async () => {
    const parentClick = vi.fn();
    const user = userEvent.setup();
    renderButton(
      <div data-testid='wrapper' onClick={parentClick}>
        <FeedbackButton module='conversation-session' />
      </div>
    );

    await user.click(screen.getByTestId('wrapper'));

    expect(parentClick).toHaveBeenCalledTimes(1);
    expect(openFeedbackMock).not.toHaveBeenCalled();
  });
});
