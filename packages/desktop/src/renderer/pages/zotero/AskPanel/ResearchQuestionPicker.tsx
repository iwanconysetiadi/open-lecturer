import { Button, Input, Select } from '@arco-design/web-react';
import { Plus } from '@icon-park/react';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './AskPanel.module.css';

const QUESTION_TEMPLATES = [
  'findings',
  'methods',
  'theory',
  'conflicts',
  'limitations',
  'gaps',
  'trends',
  'synthesis',
] as const;

type ResearchQuestionPickerProps = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  maxQuestions?: number;
  maxLength?: number;
  label: string;
  placeholder: string;
};

/** Choose review questions or add custom questions to the editable research prompt. */
const ResearchQuestionPicker: React.FC<ResearchQuestionPickerProps> = ({
  id,
  value,
  onChange,
  disabled,
  maxQuestions = 1,
  maxLength = 1000,
  label,
  placeholder,
}) => {
  const { t } = useTranslation();
  const [addingCustom, setAddingCustom] = useState(false);
  const [custom, setCustom] = useState('');
  const questions = [
    ...new Set(
      value
        .split(/\r?\n/u)
        .map((question) => question.trim())
        .filter(Boolean)
    ),
  ];
  const atLimit = maxQuestions > 1 && questions.length >= maxQuestions;
  const append = (question: string): void => {
    const trimmed = question.trim();
    if (!trimmed || disabled) return;
    const next = maxQuestions === 1 ? trimmed : [...new Set([...questions, trimmed])].join('\n');
    if ((maxQuestions > 1 && next.split('\n').length > maxQuestions) || next.length > maxLength) return;
    onChange(next);
  };
  return (
    <div className={styles.questionPicker}>
      <Select
        size='small'
        dropdownMenuClassName={styles.questionOptions}
        aria-label={t('zotero.reviewQuestionChoose')}
        placeholder={t('zotero.reviewQuestionChoose')}
        value={undefined}
        disabled={disabled || atLimit}
        options={QUESTION_TEMPLATES.map((key) => ({ value: key, label: t(`zotero.reviewQuestions.${key}.label`) }))}
        onChange={(key: (typeof QUESTION_TEMPLATES)[number]) => append(t(`zotero.reviewQuestions.${key}.question`))}
      />
      <Button
        type='text'
        size='mini'
        icon={<Plus size={12} />}
        disabled={disabled || atLimit}
        onClick={() => setAddingCustom((current) => !current)}
      >
        {t('zotero.reviewQuestionCustom')}
      </Button>
      {addingCustom && (
        <div className={styles.customQuestion}>
          <Input.TextArea
            value={custom}
            onChange={setCustom}
            disabled={disabled}
            aria-label={t('zotero.reviewQuestionCustom')}
            placeholder={t('zotero.reviewQuestionCustomPlaceholder')}
            autoSize={{ minRows: 2, maxRows: 4 }}
            maxLength={maxLength}
          />
          <Button
            size='mini'
            disabled={
              disabled ||
              !custom.trim() ||
              atLimit ||
              (maxQuestions > 1 && [...questions, custom.trim()].join('\n').length > maxLength)
            }
            onClick={() => {
              append(custom);
              setCustom('');
              setAddingCustom(false);
            }}
          >
            {t('zotero.reviewQuestionAdd')}
          </Button>
        </div>
      )}
      <Input.TextArea
        id={id}
        aria-label={label}
        value={value}
        onChange={onChange}
        disabled={disabled}
        autoSize={{ minRows: 3, maxRows: 6 }}
        maxLength={maxLength}
        placeholder={placeholder}
      />
    </div>
  );
};

export default ResearchQuestionPicker;
