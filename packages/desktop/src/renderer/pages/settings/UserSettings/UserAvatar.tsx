/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import femaleSheet from '@renderer/assets/avatars/user-female.webp';
import maleSheet from '@renderer/assets/avatars/user-male.webp';
import type { UserGender } from './userProfile';

const GRID = 10;

type UserAvatarProps = {
  gender: UserGender;
  /** 1-based avatar number within the gender's set. */
  index: number;
  size: number;
  className?: string;
  testId?: string;
  /** An uploaded portrait; shown instead of the sprite cell when present. */
  photo?: string;
};

/** One cell of the bundled avatar sprite sheet, scaled to `size` px. */
const UserAvatar: React.FC<UserAvatarProps> = ({ gender, index, size, className, testId, photo }) => {
  if (photo) {
    return (
      <span
        role='img'
        aria-hidden='true'
        data-testid={testId}
        className={className}
        style={{
          display: 'inline-block',
          width: size,
          height: size,
          backgroundImage: `url(${photo})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
    );
  }
  const cell = Math.max(0, index - 1);
  const column = cell % GRID;
  const row = Math.floor(cell / GRID);
  return (
    <span
      role='img'
      aria-hidden='true'
      data-testid={testId}
      className={className}
      style={{
        display: 'inline-block',
        width: size,
        height: size,
        backgroundImage: `url(${gender === 'male' ? maleSheet : femaleSheet})`,
        backgroundSize: `${size * GRID}px ${size * GRID}px`,
        backgroundPosition: `-${column * size}px -${row * size}px`,
        backgroundRepeat: 'no-repeat',
      }}
    />
  );
};

export default UserAvatar;
