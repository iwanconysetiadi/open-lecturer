import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'id-ID' } }),
}));

import ProfileStep from '@renderer/pages/gettingStarted/steps/ProfileStep';
import { getUserProfile, saveUserProfile } from '@renderer/pages/settings/UserSettings/userProfile';

describe('wizard profile step', () => {
  beforeEach(() => {
    window.localStorage.clear();
    saveUserProfile({ firstName: '', lastName: '', gender: '', avatar: 0, photo: '' });
  });

  it('asks for a gender before suggesting avatars', () => {
    render(<ProfileStep />);
    expect(screen.queryAllByTestId('wizard-profile-suggestion')).toHaveLength(0);
    expect(screen.getByText('settings.user.pickGenderFirst')).toBeTruthy();
  });

  it('saves the name as it is typed', () => {
    render(<ProfileStep />);
    fireEvent.change(screen.getByTestId('wizard-profile-first-name'), { target: { value: 'Budi' } });
    fireEvent.change(screen.getByTestId('wizard-profile-last-name'), { target: { value: 'Santoso' } });
    expect(getUserProfile()).toMatchObject({ firstName: 'Budi', lastName: 'Santoso' });
  });

  it('suggests exactly two avatars once a gender is chosen, plus an upload option', () => {
    render(<ProfileStep />);
    fireEvent.click(screen.getByText('settings.user.female'));
    expect(screen.getAllByTestId('wizard-profile-suggestion')).toHaveLength(2);
    expect(screen.getByTestId('wizard-profile-upload')).toBeTruthy();
    expect(getUserProfile().gender).toBe('female');
  });

  it('stores the suggestion that is picked', () => {
    render(<ProfileStep />);
    fireEvent.click(screen.getByText('settings.user.male'));
    const [first] = screen.getAllByTestId('wizard-profile-suggestion');
    fireEvent.click(first);
    expect(getUserProfile().avatar).toBeGreaterThan(0);
    expect(getUserProfile().photo).toBe('');
  });
});
