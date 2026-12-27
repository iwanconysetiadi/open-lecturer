/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { Button, Input, Message, Radio, Upload } from '@arco-design/web-react';
import { Camera, Refresh } from '@icon-park/react';
import classNames from 'classnames';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { readPhotoAsDataUrl } from '@renderer/pages/settings/UserSettings/userPhoto';
import UserAvatar from '@renderer/pages/settings/UserSettings/UserAvatar';
import {
  formatUserName,
  resolveUserAvatar,
  saveUserProfile,
  USER_AVATAR_COUNT,
  useUserProfile,
  type UserGender,
} from '@renderer/pages/settings/UserSettings/userProfile';
import styles from '../GettingStarted.module.css';

/** Two random avatar numbers, different from the ones currently shown. */
const pickSuggestions = (exclude: number[] = []): number[] => {
  const pool = Array.from({ length: USER_AVATAR_COUNT }, (_, i) => i + 1).filter((n) => !exclude.includes(n));
  const picked: number[] = [];
  while (picked.length < 2 && pool.length > 0) {
    picked.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  return picked;
};

/** Asks for the user's name, gender and avatar. Saved as they type, so Next never loses anything. */
const ProfileStep: React.FC = () => {
  const { t } = useTranslation();
  const stored = useUserProfile();
  const [firstName, setFirstName] = useState(stored.firstName);
  const [lastName, setLastName] = useState(stored.lastName);
  const [gender, setGender] = useState<UserGender | ''>(stored.gender);
  const [avatar, setAvatar] = useState(stored.avatar);
  const [photo, setPhoto] = useState(stored.photo);
  const [suggestions, setSuggestions] = useState<number[]>(() =>
    stored.avatar ? [stored.avatar, ...pickSuggestions([stored.avatar]).slice(0, 1)] : pickSuggestions()
  );
  const [messageApi, messageContext] = Message.useMessage();

  const commit = (next: {
    firstName: string;
    lastName: string;
    gender: UserGender | '';
    avatar: number;
    photo: string;
  }) => saveUserProfile(next);

  const handlePhoto = async (file: File) => {
    try {
      const dataUrl = await readPhotoAsDataUrl(file);
      setPhoto(dataUrl);
      commit({ firstName, lastName, gender, avatar, photo: dataUrl });
    } catch {
      messageApi.error(t('guid.gettingStarted.profile.failed'));
    }
  };

  const preview = resolveUserAvatar({ firstName, lastName, gender, avatar, photo });
  const displayName = formatUserName({ firstName: firstName.trim(), lastName: lastName.trim(), gender, avatar, photo });

  return (
    <div className={styles.profileCard} data-testid='wizard-profile'>
      {messageContext}
      <div className={styles.profileSide}>
        <span className={styles.profileAvatar}>
          <UserAvatar
            gender={preview.gender}
            index={preview.avatar}
            size={132}
            photo={photo}
            testId='wizard-profile-avatar'
          />
        </span>
        <div className={styles.profileName}>{displayName || t('settings.user.namePlaceholder')}</div>
      </div>

      <div className={styles.profileForm}>
        <div className={styles.profileRow}>
          <label className={styles.profileField}>
            <span className={styles.profileLabel}>{t('settings.user.firstName')}</span>
            <Input
              value={firstName}
              maxLength={40}
              placeholder={t('settings.user.firstNamePlaceholder')}
              onChange={(value) => {
                setFirstName(value);
                commit({ firstName: value, lastName, gender, avatar, photo });
              }}
              data-testid='wizard-profile-first-name'
            />
          </label>
          <label className={styles.profileField}>
            <span className={styles.profileLabel}>{t('settings.user.lastName')}</span>
            <Input
              value={lastName}
              maxLength={40}
              placeholder={t('settings.user.lastNamePlaceholder')}
              onChange={(value) => {
                setLastName(value);
                commit({ firstName, lastName: value, gender, avatar, photo });
              }}
              data-testid='wizard-profile-last-name'
            />
          </label>
        </div>

        <div className={styles.profileField}>
          <span className={styles.profileLabel}>{t('settings.user.gender')}</span>
          <Radio.Group
            type='button'
            value={gender}
            onChange={(value: UserGender) => {
              // Avatars are indexed per gender, so an earlier pick no longer applies.
              const nextAvatar = value === gender ? avatar : 0;
              setGender(value);
              setAvatar(nextAvatar);
              if (value !== gender) setSuggestions(pickSuggestions());
              commit({ firstName, lastName, gender: value, avatar: nextAvatar, photo });
            }}
            data-testid='wizard-profile-gender'
          >
            <Radio value='male'>{t('settings.user.male')}</Radio>
            <Radio value='female'>{t('settings.user.female')}</Radio>
          </Radio.Group>
        </div>

        {gender ? (
          <div className={styles.profileField}>
            <span className={styles.profileLabel}>
              {t('guid.gettingStarted.profile.suggested')}
              <Button
                type='text'
                size='mini'
                className={styles.shuffle}
                icon={<Refresh theme='outline' size='14' />}
                onClick={() => setSuggestions(pickSuggestions(suggestions))}
                data-testid='wizard-profile-shuffle'
              >
                {t('guid.gettingStarted.profile.shuffle')}
              </Button>
            </span>
            <div className={styles.suggestRow}>
              {suggestions.map((number) => (
                <Button
                  key={number}
                  type='text'
                  shape='circle'
                  aria-label={t('settings.user.avatarOption', { number })}
                  aria-pressed={!photo && avatar === number}
                  className={classNames(styles.suggestOption, !photo && avatar === number && styles.suggestActive)}
                  onClick={() => {
                    setAvatar(number);
                    setPhoto('');
                    commit({ firstName, lastName, gender, avatar: number, photo: '' });
                  }}
                  data-testid='wizard-profile-suggestion'
                >
                  <UserAvatar gender={gender} index={number} size={76} />
                </Button>
              ))}
              <Upload
                accept='image/*'
                showUploadList={false}
                autoUpload={false}
                beforeUpload={(file) => {
                  void handlePhoto(file as File);
                  return false;
                }}
              >
                <Button
                  type='text'
                  shape='circle'
                  className={classNames(styles.suggestOption, styles.uploadOption, photo && styles.suggestActive)}
                  data-testid='wizard-profile-upload'
                >
                  {photo ? (
                    <UserAvatar gender={gender} index={avatar || 1} size={76} photo={photo} />
                  ) : (
                    <span className={styles.uploadInner}>
                      <Camera theme='filled' size='24' fill='#2563eb' />
                      <span>{t('guid.gettingStarted.profile.upload')}</span>
                    </span>
                  )}
                </Button>
              </Upload>
              {photo && (
                <Button
                  type='text'
                  size='small'
                  className={styles.removePhoto}
                  onClick={() => {
                    setPhoto('');
                    commit({ firstName, lastName, gender, avatar, photo: '' });
                  }}
                  data-testid='wizard-profile-remove-photo'
                >
                  {t('guid.gettingStarted.profile.remove')}
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className={styles.avatarHint}>{t('settings.user.pickGenderFirst')}</div>
        )}
      </div>
    </div>
  );
};

export default ProfileStep;
