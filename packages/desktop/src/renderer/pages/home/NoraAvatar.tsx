import { Robot } from '@icon-park/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { ipcBridge } from '@/common';
import { resolveLocaleKey } from '@/common/utils';
import { resolveAssistantAvatar } from '@renderer/utils/model/assistantAvatar';
import styles from './Home.module.css';

/** Builtin workspace assistant id — the same Nora shown in conversations. */
const NORA_ASSISTANT_ID = 'open-lecturer-assistant';

type NoraAvatarProps = {
  size?: number;
};

/**
 * Resolve Nora's real avatar from the assistant catalog. Falls back to the
 * generic robot only when the catalog is unavailable, so Home never shows a
 * broken image.
 */
const NoraAvatar: React.FC<NoraAvatarProps> = ({ size = 24 }) => {
  const { i18n } = useTranslation();
  const locale = resolveLocaleKey(i18n.language);
  const { data } = useSWR(['home.nora.avatar', locale], async () => {
    try {
      return await ipcBridge.assistants.get.invoke({ id: NORA_ASSISTANT_ID, locale });
    } catch {
      return null;
    }
  });

  const avatar = resolveAssistantAvatar(data?.profile.avatar);
  if (avatar.kind === 'image') {
    return <img src={avatar.value} alt='Nora' width={size} height={size} className={styles.noraAvatarImage} />;
  }
  if (avatar.kind === 'emoji') {
    return (
      <span className={styles.noraAvatarEmoji} style={{ fontSize: Math.round(size * 0.7) }}>
        {avatar.value}
      </span>
    );
  }
  return <Robot theme='outline' size={size - 2} />;
};

export default NoraAvatar;
