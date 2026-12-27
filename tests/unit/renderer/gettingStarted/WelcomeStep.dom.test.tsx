import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const changeLanguage = vi.fn(() => Promise.resolve());
let language = 'id-ID';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language } }),
}));
const openExternalUrl = vi.fn(() => Promise.resolve());
vi.mock('@/renderer/utils/platform', () => ({ openExternalUrl: (url: string) => openExternalUrl(url) }));
vi.mock('@/renderer/services/i18n', () => ({ changeLanguage: (code: string) => changeLanguage(code) }));

import WelcomeStep from '@/renderer/pages/gettingStarted/steps/WelcomeStep';

describe('wizard welcome step', () => {
  beforeEach(() => {
    changeLanguage.mockClear();
    language = 'id-ID';
  });

  it('greets the user and offers exactly the two supported languages', () => {
    render(<WelcomeStep />);
    expect(screen.getByText('guid.gettingStarted.welcome.eyebrow')).toBeTruthy();
    expect(screen.getByText('Bahasa Indonesia')).toBeTruthy();
    expect(screen.getByText('English')).toBeTruthy();
    const credits = screen.getByTestId('wizard-credits').textContent ?? '';
    expect(credits).toContain('guid.gettingStarted.welcome.credits');
    expect(credits).toContain('ICS');
    expect(credits).toContain(`© ${new Date().getFullYear()}`);
  });

  it('switches the app language as soon as a language is picked', () => {
    render(<WelcomeStep />);
    fireEvent.click(screen.getByTestId('wizard-language-en-US'));
    expect(changeLanguage).toHaveBeenCalledWith('en-US');
  });

  it('shows the app version as V<major>.<minor>', () => {
    vi.stubGlobal('__APP_VERSION__', '1.1.0');
    render(<WelcomeStep />);
    expect(screen.getByTestId('wizard-version').textContent).toBe('V1.1');
    vi.unstubAllGlobals();
  });

  it('opens the ICS website from the credits chip', () => {
    render(<WelcomeStep />);
    fireEvent.click(screen.getByTestId('wizard-credits-link'));
    expect(openExternalUrl).toHaveBeenCalledWith('https://its.id/ics');
  });
});
