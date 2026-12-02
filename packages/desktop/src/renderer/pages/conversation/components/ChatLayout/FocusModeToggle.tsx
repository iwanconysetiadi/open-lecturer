import { Radio } from '@arco-design/web-react';
import { FileText, MessageOne } from '@icon-park/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ConversationFocusMode } from './focusMode';

export type FocusModeToggleProps = {
  mode: ConversationFocusMode;
  onChange: (mode: ConversationFocusMode) => void;
};

/**
 * Preset control for the conversation split. It does not own state: the chat
 * percentage is already persisted by `useResizableSplit`, so the active mode is
 * derived from it and a click simply applies the preset.
 */
const FocusModeToggle: React.FC<FocusModeToggleProps> = ({ mode, onChange }) => {
  const { t } = useTranslation();

  return (
    <div role='group' aria-label={t('conversation.focusMode.label')}>
      <Radio.Group
        type='button'
        size='small'
        value={mode}
        onChange={(value) => onChange(value as ConversationFocusMode)}
      >
        <Radio value='chat'>
          <span className='flex items-center gap-4px'>
            <MessageOne theme='outline' size='14' fill='currentColor' />
            {t('conversation.focusMode.chat')}
          </span>
        </Radio>
        <Radio value='document'>
          <span className='flex items-center gap-4px'>
            <FileText theme='outline' size='14' fill='currentColor' />
            {t('conversation.focusMode.document')}
          </span>
        </Radio>
      </Radio.Group>
    </div>
  );
};

export default FocusModeToggle;
