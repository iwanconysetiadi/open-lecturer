/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Select, Tooltip } from '@arco-design/web-react';
import { Robot } from '@icon-park/react';
import classNames from 'classnames';
import type { Assistant } from '@/common/types/agent/assistantTypes';
import { resolveLocaleKey } from '@/common/utils';
import { resolveAssistantAvatar } from '@/renderer/utils/model/assistantAvatar';
import type { EngineOption } from './engineOptions';
import type { AssistantModelRowState } from './useAssistantModels';
import styles from './AssistantModels.module.css';

type AssistantModelRowProps = {
  row: AssistantModelRowState;
  engines: EngineOption[];
  onSave: (assistant: Assistant, engine: EngineOption, modelId: string) => Promise<boolean>;
  onTest: (row: AssistantModelRowState) => Promise<void>;
};

const STATUS_KEYS = {
  connected: 'settings.modelPicker.connected',
  failed: 'common.failed',
  untested: 'settings.modelPicker.untested',
} as const;

const Face: React.FC<{ avatar?: string }> = ({ avatar }) => {
  const resolved = resolveAssistantAvatar(avatar);
  if (resolved.kind === 'image') return <img className={styles.face} src={resolved.value} alt='' />;
  return (
    <span className={styles.face}>
      {resolved.kind === 'emoji' ? resolved.value : <Robot theme='outline' size={16} />}
    </span>
  );
};

const AssistantModelRow: React.FC<AssistantModelRowProps> = ({ row, engines, onSave, onTest }) => {
  const { t, i18n } = useTranslation();
  // A newly picked provider waits here until a model is chosen for it.
  const [pending, setPending] = useState<EngineOption>();
  const { assistant, result, testing } = row;
  const engine = pending ?? row.engine;
  const modelId = pending ? undefined : row.modelId;
  const locale = resolveLocaleKey(i18n.language);
  const name = assistant.name_i18n?.[locale] || assistant.name;
  // Descriptions read "Academic Writing: …"; the part before the colon is the assistant's role
  const role = (assistant.description_i18n?.[locale] || assistant.description)?.split(/[:：]/)[0]?.trim();

  const pickModel = async (target: EngineOption, model: string) => {
    if (await onSave(assistant, target, model)) setPending(undefined);
  };

  const pickEngine = (key: string) => {
    const next = engines.find((item) => item.key === key);
    if (!next) return;
    if (next.key === row.engine?.key) return setPending(undefined);
    // An engine that lists no models chooses its own, so there is nothing more to pick.
    if (next.kind === 'agent' && next.models.length === 0) return void pickModel(next, '');
    setPending(next);
  };

  const groups = [
    { kind: 'agent', label: t('conversation.dropdown.cliAgents') },
    { kind: 'provider', label: t('settings.modelPicker.modelProviders') },
  ] as const;

  return (
    <div className={styles.row} data-testid={`assistant-model-row-${assistant.id}`}>
      <span className='flex items-center gap-10px min-w-0'>
        <Face avatar={assistant.avatar} />
        <span className='flex flex-col min-w-0'>
          <span className={styles.name}>{name}</span>
          {role && (
            <span className={styles.role} title={role}>
              {role}
            </span>
          )}
        </span>
      </span>

      <Select
        data-testid='engine-select'
        className={styles.field}
        aria-label={t('settings.modelPicker.provider')}
        placeholder={t('settings.modelPicker.provider')}
        value={engine?.key}
        onChange={pickEngine}
        triggerProps={{ autoAlignPopupWidth: false }}
      >
        {groups.map((group) => (
          <Select.OptGroup key={group.kind} label={group.label}>
            {engines
              .filter((item) => item.kind === group.kind)
              .map((item) => (
                <Select.Option key={item.key} value={item.key}>
                  {item.label}
                </Select.Option>
              ))}
          </Select.OptGroup>
        ))}
      </Select>

      <Select
        data-testid='model-select'
        className={styles.field}
        aria-label={t('common.model')}
        placeholder={engine && engine.models.length === 0 ? t('common.defaultModel') : t('common.model')}
        disabled={!engine || engine.models.length === 0}
        value={modelId || undefined}
        onChange={(model: string) => engine && void pickModel(engine, model)}
        showSearch
        triggerProps={{ autoAlignPopupWidth: false }}
      >
        {engine?.models.map((model) => (
          <Select.Option key={model.id} value={model.id}>
            {model.label}
          </Select.Option>
        ))}
      </Select>

      <Button
        size='mini'
        type='text'
        shape='round'
        className={styles.test}
        aria-label={t('settings.testConnectionBtn')}
        loading={testing}
        disabled={Boolean(pending) || !row.engine || (row.engine.kind === 'provider' && !row.modelId)}
        onClick={() => void onTest(row)}
      >
        {t('settings.modelPicker.test')}
      </Button>

      <Tooltip
        content={result.message || (engine?.kind === 'agent' ? t('settings.modelPicker.engineOnly') : undefined)}
        disabled={!result.message && engine?.kind !== 'agent'}
      >
        <span className={classNames(styles.status, styles[pending ? 'untested' : result.status])}>
          {t(STATUS_KEYS[pending ? 'untested' : result.status])}
        </span>
      </Tooltip>
    </div>
  );
};

export default AssistantModelRow;
