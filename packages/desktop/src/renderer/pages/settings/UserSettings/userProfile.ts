/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { useSyncExternalStore } from 'react';
import { configService } from '@/common/config/configService';

export type UserGender = 'male' | 'female';

/** Avatars per gender in the bundled sprite sheets (10 x 10). */
export const USER_AVATAR_COUNT = 100;

export type UserProfile = {
  firstName: string;
  lastName: string;
  gender: UserGender | '';
  /** 1-based index into the gender's avatar set, or 0 for no avatar chosen. */
  avatar: number;
  /** An uploaded portrait as a small JPEG data URL; takes precedence over `avatar` when set. */
  photo: string;
};

const STORAGE_KEY = 'openlecturer:user-profile.v1';
const EMPTY: UserProfile = { firstName: '', lastName: '', gender: '', avatar: 0, photo: '' };

const listeners = new Set<() => void>();
let snapshot: UserProfile | null = null;

const read = (): UserProfile => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    return {
      firstName: typeof parsed.firstName === 'string' ? parsed.firstName : '',
      lastName: typeof parsed.lastName === 'string' ? parsed.lastName : '',
      gender: parsed.gender === 'male' || parsed.gender === 'female' ? parsed.gender : '',
      avatar:
        typeof parsed.avatar === 'number' &&
        Number.isInteger(parsed.avatar) &&
        parsed.avatar >= 1 &&
        parsed.avatar <= USER_AVATAR_COUNT
          ? parsed.avatar
          : 0,
      photo: typeof parsed.photo === 'string' && parsed.photo.startsWith('data:image/') ? parsed.photo : '',
    };
  } catch {
    return EMPTY;
  }
};

export const getUserProfile = (): UserProfile => {
  snapshot ??= read();
  return snapshot;
};

/**
 * Mirrors the name and gender into the core's client preferences so assistants
 * can address the user by name (the profile itself lives only in localStorage).
 * Best effort: a failed write is retried on the next save or app start.
 */
export const syncUserProfileToCore = (profile: UserProfile = getUserProfile()): void => {
  const name = [profile.firstName, profile.lastName].filter(Boolean).join(' ');
  const next = name ? { name, gender: profile.gender } : undefined;
  const current = configService.get('user.profile');
  if (current?.name === next?.name && current?.gender === next?.gender) return;
  const write = next ? configService.set('user.profile', next) : configService.remove('user.profile');
  write.catch(() => {
    // Core unreachable right now; the next sync tries again.
  });
};

export const saveUserProfile = (profile: Omit<UserProfile, 'photo'> & { photo?: string }): void => {
  const next: UserProfile = {
    firstName: profile.firstName.trim(),
    lastName: profile.lastName.trim(),
    gender: profile.gender,
    // An avatar only makes sense together with the gender whose set it indexes.
    avatar: profile.gender ? profile.avatar : 0,
    // Callers that do not deal with photos leave the stored one alone.
    photo: profile.photo ?? getUserProfile().photo,
  };
  snapshot = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage may be full or unavailable; the in-memory value still updates this session.
  }
  listeners.forEach((listener) => listener());
  syncUserProfileToCore(next);
};

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useUserProfile = (): UserProfile => useSyncExternalStore(subscribe, getUserProfile, () => EMPTY);

/** Avatar shown while the user has not picked one (the "Anonim" profile). */
export const DEFAULT_USER_AVATAR: { gender: UserGender; avatar: number } = { gender: 'male', avatar: 26 };

/** The chosen avatar, or the default one when none is chosen yet. */
export const resolveUserAvatar = (profile: UserProfile): { gender: UserGender; avatar: number } =>
  profile.gender && profile.avatar ? { gender: profile.gender, avatar: profile.avatar } : DEFAULT_USER_AVATAR;

/** "Budi Santoso", "Budi", or an empty string. */
export const formatUserName = (profile: UserProfile): string =>
  [profile.firstName, profile.lastName].filter(Boolean).join(' ');
