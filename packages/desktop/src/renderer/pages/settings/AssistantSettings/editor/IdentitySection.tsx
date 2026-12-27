import EmojiPicker from '@/renderer/components/chat/EmojiPicker';
import { Avatar, Button, Input } from '@arco-design/web-react';
import type { BuiltinAvatarOption } from '../types';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { ConfigRow, SectionCard } from './editorSectionPrimitives';

type IdentitySectionProps = {
  isIdentityLocked: boolean;
  isAvatarLocked: boolean;
  isDescriptionReadOnly: boolean;
  editAvatar: string;
  editName: string;
  setEditName: (value: string) => void;
  editDescription: string;
  setEditDescription: (value: string) => void;
  setEditAvatar: (value: string) => void;
  setEditAvatarPreview: (value: string | undefined) => void;
  onPickAvatarImage: () => void;
  renderAvatarPreview: () => React.ReactNode;
  builtinAvatarOptions: BuiltinAvatarOption[];
  readOnlyLabel: string;
};

const IdentitySection: React.FC<IdentitySectionProps> = ({
  isIdentityLocked,
  isAvatarLocked,
  isDescriptionReadOnly,
  editAvatar,
  editName,
  setEditName,
  editDescription,
  setEditDescription,
  setEditAvatar,
  setEditAvatarPreview,
  onPickAvatarImage,
  renderAvatarPreview,
  builtinAvatarOptions,
  readOnlyLabel,
}) => {
  const { t } = useTranslation();
  const isNameEditable = !isIdentityLocked;
  const isAvatarEditable = !isAvatarLocked;
  const isDescriptionEditable = !isDescriptionReadOnly;

  return (
    <SectionCard
      title={t('settings.assistantIdentitySection', { defaultValue: 'Identity' })}
      legend={{
        label: t('settings.assistantEffectiveImmediately', { defaultValue: 'Applies immediately' }),
        tone: 'now',
      }}
      readOnly={isIdentityLocked && isAvatarLocked && isDescriptionReadOnly}
      readOnlyLabel={readOnlyLabel}
      testId='assistant-card-identity'
    >
      <div className='flex flex-wrap items-start gap-14px sm:flex-nowrap'>
        {!isAvatarEditable ? (
          <Avatar shape='square' size={56} className='!rounded-12px overflow-hidden bg-fill-1'>
            {renderAvatarPreview()}
          </Avatar>
        ) : (
          <div className='flex flex-col items-center gap-8px'>
            <EmojiPicker
              value={editAvatar}
              builtinAvatars={builtinAvatarOptions}
              onChange={(emoji) => {
                setEditAvatarPreview(undefined);
                setEditAvatar(emoji);
              }}
              placement='br'
            >
              <Button
                type='text'
                aria-label={t('common.edit')}
                data-testid='btn-assistant-avatar-emoji'
                className='!h-56px !w-56px !rounded-12px !bg-fill-1 !p-0'
              >
                <Avatar shape='square' size={56} className='!rounded-12px overflow-hidden bg-fill-1'>
                  {renderAvatarPreview()}
                </Avatar>
              </Button>
            </EmojiPicker>
            <Button
              type='outline'
              size='mini'
              data-testid='btn-assistant-avatar-upload'
              className='!rounded-8px !border-border-2 !bg-base !px-8px !text-11px'
              onClick={onPickAvatarImage}
            >
              {t('settings.assistantAvatarUploadImage', { defaultValue: 'Upload image' })}
            </Button>
          </div>
        )}
        <div className='min-w-180px flex-1 space-y-12px'>
          {isNameEditable ? (
            <ConfigRow label={t('settings.assistantName', { defaultValue: 'Name' })}>
              <Input
                aria-label={t('settings.assistantName')}
                aria-required
                value={editName}
                onChange={setEditName}
                placeholder={t('settings.agentNamePlaceholder', { defaultValue: 'Enter a name for this agent' })}
                data-testid='input-assistant-name'
              />
            </ConfigRow>
          ) : (
            <p
              data-testid='assistant-profile-name'
              className='m-0 break-words text-20px font-600 leading-26px text-t-primary'
            >
              {editName}
            </p>
          )}
          {isDescriptionEditable ? (
            <ConfigRow label={t('settings.assistantDescription', { defaultValue: 'Description' })}>
              <Input.TextArea
                aria-label={t('settings.assistantDescription')}
                value={editDescription}
                onChange={setEditDescription}
                autoSize={{ minRows: 2, maxRows: 5 }}
                data-testid='input-assistant-desc'
                placeholder={t('settings.assistantDescriptionPlaceholder', {
                  defaultValue: 'What can this assistant help with?',
                })}
              />
            </ConfigRow>
          ) : editDescription ? (
            <p className='m-0 whitespace-pre-wrap break-words text-13px leading-21px text-t-secondary'>
              {editDescription}
            </p>
          ) : null}
        </div>
      </div>
    </SectionCard>
  );
};

export default IdentitySection;
