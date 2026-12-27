/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { Button, Input, Message, Upload } from '@arco-design/web-react';
import { Camera } from '@icon-park/react';
import classNames from 'classnames';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import SettingsPageWrapper from '../components/SettingsPageWrapper';
import styles from './UserSettings.module.css';
import UserAvatar from './UserAvatar';
import { readPhotoAsDataUrl } from './userPhoto';
import {
  formatUserName,
  resolveUserAvatar,
  saveUserProfile,
  USER_AVATAR_COUNT,
  useUserProfile,
  type UserGender,
} from './userProfile';

const AVATAR_NUMBERS = Array.from({ length: USER_AVATAR_COUNT }, (_, i) => i + 1);

const UserSettings: React.FC = () => {
  const { t } = useTranslation();
  const [messageApi, messageContext] = Message.useMessage();
  const stored = useUserProfile();
  const [firstName, setFirstName] = useState(stored.firstName);
  const [lastName, setLastName] = useState(stored.lastName);
  const [gender, setGender] = useState<UserGender | ''>(stored.gender);
  const [avatar, setAvatar] = useState(stored.avatar);
  const [photo, setPhoto] = useState(stored.photo);

  const dirty =
    firstName.trim() !== stored.firstName ||
    lastName.trim() !== stored.lastName ||
    gender !== stored.gender ||
    (gender ? avatar : 0) !== stored.avatar ||
    photo !== stored.photo;
  const profile = { firstName: firstName.trim(), lastName: lastName.trim(), gender, avatar, photo };
  const displayName = formatUserName(profile);
  const preview = resolveUserAvatar(profile);

  const handleGender = (value: UserGender) => {
    // Avatars are indexed per gender, so a previous pick no longer applies.
    if (value !== gender) setAvatar(0);
    setGender(value);
  };

  const handlePhoto = async (file: File) => {
    try {
      setPhoto(await readPhotoAsDataUrl(file));
    } catch {
      messageApi.error(t('guid.gettingStarted.profile.failed'));
    }
  };

  const handleSave = () => {
    saveUserProfile({ firstName, lastName, gender, avatar, photo });
    messageApi.success(t('settings.user.saved'));
  };

  return (
    <SettingsPageWrapper>
      {messageContext}
      <div className={styles.page} data-testid='settings-user-page'>
        <div className={styles.hero}>
          <span className={styles.heroAvatar}>
            <UserAvatar
              gender={preview.gender}
              index={preview.avatar}
              size={88}
              photo={photo}
              testId='settings-user-avatar'
            />
          </span>
          <div className={styles.heroText}>
            <div className={styles.eyebrow}>{t('settings.user.title')}</div>
            <div className={styles.heroName}>{displayName || t('settings.user.namePlaceholder')}</div>
            <div className={styles.heroHint}>{t('settings.user.description')}</div>
          </div>
          <div className={styles.heroActions}>
            <Upload
              accept='image/*'
              showUploadList={false}
              autoUpload={false}
              beforeUpload={(file) => {
                void handlePhoto(file as File);
                return false;
              }}
            >
              <Button className={styles.pill} data-testid='settings-user-upload'>
                <span className={styles.pillIcon}>
                  <Camera theme='filled' size='15' fill='currentColor' />
                </span>
                <span>
                  {photo ? t('guid.gettingStarted.profile.replace') : t('guid.gettingStarted.profile.upload')}
                </span>
              </Button>
            </Upload>
            {photo && (
              <Button type='text' size='small' className={styles.linkButton} onClick={() => setPhoto('')}>
                {t('guid.gettingStarted.profile.remove')}
              </Button>
            )}
          </div>
        </div>

        <div className={styles.card}>
          <div className={styles.grid2}>
            <label className={styles.field}>
              <span className={styles.label}>{t('settings.user.firstName')}</span>
              <Input
                value={firstName}
                maxLength={40}
                onChange={setFirstName}
                placeholder={t('settings.user.firstNamePlaceholder')}
                data-testid='settings-user-first-name'
              />
            </label>
            <label className={styles.field}>
              <span className={styles.label}>{t('settings.user.lastName')}</span>
              <Input
                value={lastName}
                maxLength={40}
                onChange={setLastName}
                placeholder={t('settings.user.lastNamePlaceholder')}
                data-testid='settings-user-last-name'
              />
            </label>
            <div className={styles.field}>
              <span className={styles.label}>{t('settings.user.gender')}</span>
              <div className={styles.chips} data-testid='settings-user-gender'>
                {(['male', 'female'] as const).map((value) => (
                  <Button
                    key={value}
                    type='text'
                    shape='round'
                    aria-pressed={gender === value}
                    className={classNames(styles.chip, gender === value && styles.chipActive)}
                    onClick={() => handleGender(value)}
                  >
                    {t(`settings.user.${value}`)}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className={styles.card}>
          <div className={styles.cardTitle}>{t('settings.user.chooseAvatar')}</div>
          {gender ? (
            <div className={styles.avatarGrid} data-testid='settings-user-avatar-grid'>
              {AVATAR_NUMBERS.map((number) => (
                <Button
                  key={number}
                  type='text'
                  shape='circle'
                  aria-label={t('settings.user.avatarOption', { number })}
                  aria-pressed={!photo && avatar === number}
                  onClick={() => {
                    setAvatar(number);
                    setPhoto('');
                  }}
                  className={classNames(styles.avatarOption, !photo && avatar === number && styles.avatarActive)}
                >
                  <UserAvatar gender={gender} index={number} size={38} />
                </Button>
              ))}
            </div>
          ) : (
            <div className={styles.hint}>{t('settings.user.pickGenderFirst')}</div>
          )}
        </div>

        <div className={styles.saveBar}>
          <Button
            type='primary'
            className={styles.save}
            disabled={!dirty}
            onClick={handleSave}
            data-testid='settings-user-save'
          >
            {t('settings.user.save')}
          </Button>
        </div>
      </div>
    </SettingsPageWrapper>
  );
};

export default UserSettings;
