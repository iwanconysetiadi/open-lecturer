/**
 * @license
 * Copyright 2026 Open Lecturer
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * SkillDetailPage — detail view for a single skill, styled after the
 * assistant editor page (sticky top bar + centered section cards).
 *
 * A single "used by" list is the source of truth for the skill↔assistant
 * relation (GitHub-collaborators pattern): rows link to the assistant and
 * expose an inline remove; an "Add assistant" dropdown lists only the
 * assistants not yet attached. Builtin assistants store skill changes as
 * per-user default overrides.
 */

import { ipcBridge } from '@/common';
import type { Assistant, UpdateAssistantRequest } from '@/common/types/agent/assistantTypes';
import { resolveLocaleKey } from '@/common/utils';
import { useTalkToButler } from '@/renderer/hooks/assistant/useTalkToButler';
import AssistantAvatar from '@/renderer/pages/settings/AssistantSettings/AssistantAvatar';
import { Button, Dropdown, Menu, Message, Spin, Tooltip } from '@arco-design/web-react';
import { ArrowLeft, Close, Lightning, Plus, Right } from '@icon-park/react';
import React, { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import useSWR, { mutate as swrMutate } from 'swr';
import SettingsPageWrapper from '../components/SettingsPageWrapper';
import SkillFileBrowser from './SkillFileBrowser';
import { getAssistantsUsingSkill } from './SkillUsedByStack';

interface SkillInfo {
  name: string;
  description: string;
  location: string;
  is_auto_inject: boolean;
  is_custom: boolean;
  source?: 'builtin' | 'custom' | 'cron' | 'extension';
}

const SectionCard: React.FC<{
  title: React.ReactNode;
  extra?: React.ReactNode;
  children: React.ReactNode;
  'data-testid'?: string;
}> = ({ title, extra, children, 'data-testid': dataTestId }) => (
  <section
    data-testid={dataTestId}
    className='min-w-0 overflow-hidden rounded-12px border border-solid border-[var(--workspace-line)] bg-base shadow-[var(--workspace-shadow)]'
  >
    <div className='flex min-h-46px flex-wrap items-center justify-between gap-8px border-b border-solid border-[var(--workspace-line)] bg-1 px-12px py-8px'>
      <h2 className='m-0 text-14px font-600 text-t-primary'>{title}</h2>
      {extra}
    </div>
    <div className='p-10px'>{children}</div>
  </section>
);

const SkillDetailPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const localeKey = resolveLocaleKey(i18n.language);
  const location = useLocation();
  const navigate = useNavigate();
  const talkToButler = useTalkToButler();
  const { skillName = '' } = useParams<{ skillName: string }>();
  const decodedName = decodeURIComponent(skillName);
  const [saving, setSaving] = useState(false);

  const { data: skills, isLoading: skillsLoading } = useSWR<SkillInfo[]>('skills.list', () =>
    ipcBridge.fs.listAvailableSkills.invoke()
  );
  const {
    data: assistants,
    isLoading: assistantsLoading,
    mutate: mutateAssistants,
  } = useSWR<Assistant[]>('assistants.list', () => ipcBridge.assistants.list.invoke());

  const skill = useMemo(() => (skills ?? []).find((s) => s.name === decodedName), [skills, decodedName]);
  const usingAssistants = useMemo(
    () => getAssistantsUsingSkill(decodedName, assistants ?? []),
    [assistants, decodedName]
  );
  const editableAssistants = assistants ?? [];

  const assistantLabel = useCallback(
    (assistant: Assistant): string => assistant.name_i18n?.[localeKey] || assistant.name,
    [localeKey]
  );

  const originTab =
    typeof location.state === 'object' &&
    location.state !== null &&
    'skillsTab' in location.state &&
    (location.state.skillsTab === 'official' ||
      location.state.skillsTab === 'assistants' ||
      location.state.skillsTab === 'activities')
      ? location.state.skillsTab
      : 'custom';

  const goBack = useCallback(() => {
    void navigate('/settings/skills', { state: { skillsTab: originTab } });
  }, [navigate, originTab]);

  const editViaChat = useCallback(() => {
    void talkToButler({
      prompt: t('settings.skillsHub.editViaChat.defaultPrompt', {
        skillName: decodedName,
        defaultValue:
          "I'd like to improve this Skill: {{skillName}}\n\nPlease review its content and help me make improvements. My suggestions are:",
      }),
    });
  }, [decodedName, t, talkToButler]);

  const openAssistant = useCallback(
    (assistantId: string) => {
      void navigate('/assistants', { state: { openAssistantEditor: true, openAssistantId: assistantId } });
    },
    [navigate]
  );

  const sourceLabel = (s: SkillInfo): string => {
    if (s.source === 'custom') return t('settings.skillsHub.tabCustom', { defaultValue: 'Custom' });
    if (s.source === 'extension') return t('settings.extensionSkills', { defaultValue: 'Extension Skills' });
    if (s.is_auto_inject) return t('settings.autoInjectedSkills', { defaultValue: 'Auto-injected Skills' });
    return t('settings.skillsHub.tabOfficial', { defaultValue: 'Official' });
  };

  /** Attach or detach this skill on a single assistant. */
  const setAttachment = useCallback(
    async (assistant: Assistant, attach: boolean) => {
      setSaving(true);
      try {
        const update: UpdateAssistantRequest = {
          id: assistant.id,
          ...(assistant.source === 'builtin'
            ? {
                defaults: {
                  skills: {
                    mode: 'fixed',
                    value: attach
                      ? Array.from(new Set([...(assistant.enabled_skills ?? []), decodedName]))
                      : (assistant.enabled_skills ?? []).filter((n) => n !== decodedName),
                  },
                },
                disabled_builtin_skills: assistant.disabled_builtin_skills,
              }
            : {
                enabled_skills: attach
                  ? Array.from(new Set([...(assistant.enabled_skills ?? []), decodedName]))
                  : (assistant.enabled_skills ?? []).filter((n) => n !== decodedName),
              }),
        };
        await ipcBridge.assistants.update.invoke(update);
        Message.success(t('settings.skillsHub.detailAttachSuccess', { defaultValue: 'Assistants updated' }));
        await Promise.all([mutateAssistants(), swrMutate('agents.boundAssistants.list')]);
      } catch (error) {
        console.error('Failed to update assistant skills:', error);
        Message.error(t('settings.skillsHub.detailAttachError', { defaultValue: 'Failed to update assistants' }));
      } finally {
        setSaving(false);
      }
    },
    [decodedName, mutateAssistants, t]
  );

  // Assistants that can still be added: editable and not yet using the skill.
  const addableAssistants = useMemo(() => {
    const usingIds = new Set(usingAssistants.map((a) => a.id));
    return editableAssistants.filter((a) => !usingIds.has(a.id));
  }, [editableAssistants, usingAssistants]);

  const loading = skillsLoading || assistantsLoading;

  return (
    <SettingsPageWrapper>
      <div data-testid='skill-detail-page' className='mx-auto flex w-full max-w-960px flex-col gap-12px'>
        <div className='flex items-center gap-10px'>
          <Button
            type='text'
            icon={<ArrowLeft size={16} />}
            onClick={goBack}
            data-testid='btn-back-skill-detail'
            className='!flex !items-center !gap-4px !rounded-8px !px-6px !text-t-primary'
          >
            {t('settings.skillsHub.detailBackToList', { defaultValue: 'All skills' })}
          </Button>
        </div>

        {loading ? (
          <div className='flex items-center justify-center py-64px'>
            <Spin />
          </div>
        ) : !skill ? (
          <div
            data-testid='skill-detail-not-found'
            className='rounded-12px border border-dashed border-border-1 bg-fill-1 px-16px py-40px text-center text-13px text-t-tertiary'
          >
            {t('settings.skillsHub.detailNotFound', { defaultValue: 'Skill not found. It may have been deleted.' })}
          </div>
        ) : (
          <div className='flex flex-col gap-16px'>
            {/* Basic info */}
            <section
              data-testid='skill-detail-info'
              className='min-w-0 rounded-12px border border-solid border-[var(--workspace-line)] bg-base p-14px shadow-[var(--workspace-shadow)] md:p-18px'
            >
              <div className='flex items-start gap-14px'>
                <div
                  className='flex size-48px shrink-0 items-center justify-center rounded-12px bg-primary-1 text-primary-6'
                  aria-hidden='true'
                >
                  <Lightning theme='outline' size={24} />
                </div>
                <div className='min-w-0 flex flex-col gap-6px'>
                  <div className='flex flex-wrap items-center gap-8px'>
                    <h1 className='m-0 break-words text-20px font-600 leading-tight text-t-primary'>{skill.name}</h1>
                    <span className='rounded-full border border-solid border-[var(--workspace-line)] bg-fill-1 px-8px py-2px text-11px text-t-secondary'>
                      {sourceLabel(skill)}
                    </span>
                  </div>
                  <p className='m-0 text-13px leading-relaxed text-t-secondary'>
                    {skill.description ||
                      t('settings.skillsHub.detailNoDescription', { defaultValue: 'No description.' })}
                  </p>
                </div>
              </div>
            </section>

            <div className='grid min-w-0 items-start gap-12px lg:grid-cols-[minmax(0,1fr)_260px]'>
              <SectionCard
                title={t('settings.skillsHub.detailFilesTitle', { defaultValue: 'Skill files' })}
                data-testid='skill-detail-files'
                extra={
                  <Button
                    size='small'
                    type='outline'
                    className='!rounded-7px !border-[var(--workspace-line)] !bg-base'
                    data-testid='btn-edit-skill-via-chat'
                    onClick={editViaChat}
                  >
                    {t('settings.skillsHub.editViaChat.buttonLabel', { defaultValue: 'Edit via chat' })}
                  </Button>
                }
              >
                <SkillFileBrowser skill={skill} />
              </SectionCard>{' '}
              {/* Single source of truth: assistants using this skill, with inline add/remove */}
              <SectionCard
                title={
                  t('settings.skillsHub.detailUsedByTitle', { defaultValue: 'Used by' }) +
                  ` (${usingAssistants.length})`
                }
                data-testid='skill-detail-used-by'
                extra={
                  <Dropdown
                    trigger='click'
                    position='br'
                    disabled={saving || addableAssistants.length === 0}
                    droplist={
                      <Menu style={{ maxHeight: 320, overflow: 'auto' }}>
                        {addableAssistants.map((assistant) => (
                          <Menu.Item
                            key={assistant.id}
                            data-testid={`menu-add-assistant-${assistant.id}`}
                            onClick={() => void setAttachment(assistant, true)}
                          >
                            <span className='flex items-center gap-8px'>
                              <AssistantAvatar assistant={assistant} size={20} />
                              <span className='truncate'>{assistantLabel(assistant)}</span>
                            </span>
                          </Menu.Item>
                        ))}
                      </Menu>
                    }
                  >
                    <Button
                      size='small'
                      type='outline'
                      className='!gap-5px !rounded-7px !border-[var(--workspace-line)] !bg-base'
                      disabled={addableAssistants.length === 0}
                      loading={saving}
                      icon={<Plus size={14} />}
                      data-testid='btn-add-assistant'
                    >
                      {t('settings.skillsHub.detailAddAssistant', { defaultValue: 'Attach to assistant' })}
                    </Button>
                  </Dropdown>
                }
              >
                {usingAssistants.length === 0 ? (
                  <div
                    data-testid='skill-detail-used-by-empty'
                    className='rounded-8px bg-fill-1 px-12px py-16px text-center text-12px text-t-tertiary'
                  >
                    {t('settings.skillsHub.detailUsedByEmpty', {
                      defaultValue: 'No assistants are using this skill yet.',
                    })}
                  </div>
                ) : (
                  <div className='overflow-hidden rounded-12px border border-solid border-[var(--workspace-line)]'>
                    {usingAssistants.map((assistant, index) => (
                      <div
                        key={assistant.id}
                        className={
                          index
                            ? 'flex items-center gap-4px border-t border-solid border-[var(--workspace-line)] p-4px'
                            : 'flex items-center gap-4px p-4px'
                        }
                      >
                        <Button
                          type='text'
                          data-testid={`skill-used-by-row-${assistant.id}`}
                          onClick={() => openAssistant(assistant.id)}
                          className='!h-auto !min-w-0 !flex-1 !rounded-7px !p-6px'
                        >
                          <span className='flex w-full min-w-0 items-center gap-10px'>
                            <AssistantAvatar assistant={assistant} size={26} />
                            <span className='flex-1 truncate text-start font-500'>{assistantLabel(assistant)}</span>
                            <Right size={13} className='shrink-0 rtl:rotate-180' />
                          </span>
                        </Button>
                        <Tooltip content={t('settings.skillsHub.detailDetach', { defaultValue: 'Remove' })}>
                          <Button
                            size='small'
                            type='text'
                            aria-label={t('settings.skillsHub.detailDetach', { defaultValue: 'Remove' })}
                            icon={<Close size={14} />}
                            className='!rounded-7px !text-t-secondary hover:!text-danger-6'
                            data-testid={`btn-detach-${assistant.id}`}
                            disabled={saving}
                            onClick={() => void setAttachment(assistant, false)}
                          />
                        </Tooltip>
                      </div>
                    ))}
                  </div>
                )}
              </SectionCard>
            </div>
          </div>
        )}
      </div>
    </SettingsPageWrapper>
  );
};

export default SkillDetailPage;
