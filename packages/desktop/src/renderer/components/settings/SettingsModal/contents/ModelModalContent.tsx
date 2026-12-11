/**
 * @license
 * Copyright 2026 Open Lecturer
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { ipcBridge } from '@/common';
import type { IProvider } from '@/common/config/storage';
import { supportsOpenAiApiMode } from '@/common/utils/modelCapabilities';
import { Button, Divider, Message, Popconfirm, Collapse, Tag, Switch, Tooltip } from '@arco-design/web-react';
import {
  DeleteFour,
  Heartbeat,
  Info,
  Minus,
  Plus,
  PreviewClose,
  PreviewOpen,
  Refresh,
  SettingTwo,
  Write,
} from '@icon-park/react';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDateTime } from '@/renderer/services/i18n/format';
import AddModelModal from '@/renderer/pages/settings/components/AddModelModal';
import AddPlatformModal from '@/renderer/pages/settings/components/AddPlatformModal';
import {
  getPlatformByValue,
  isNewApiPlatform,
  MODEL_PLATFORMS,
  NEW_API_PROTOCOL_OPTIONS,
} from '@/renderer/utils/model/modelPlatforms';
import { POPULAR_PLATFORM_VALUES } from '@/renderer/utils/model/popularModels';
import EditModeModal from '@/renderer/pages/settings/components/EditModeModal';
import OlScrollArea from '@/renderer/components/base/OlScrollArea';
import TalkToButlerButton from '@/renderer/components/base/TalkToButlerButton';
import { useModelProviderList, useProvidersQuery } from '@/renderer/hooks/agent/useModelProviderList';
import { useSettingsViewMode } from '../settingsViewContext';
import SettingsPageHeader from '@/renderer/pages/settings/components/SettingsPageHeader';
import { consumePendingDeepLink } from '@/renderer/hooks/system/useDeepLink';
import '../model-provider.css';

/**
 * 获取协议显示标签颜色
 * Get protocol badge color
 */
const getProtocolColor = (protocol: string): string => {
  switch (protocol) {
    case 'gemini':
      return 'blue';
    case 'anthropic':
      return 'orange';
    case 'openai':
    default:
      return 'green';
  }
};

/**
 * 获取协议显示名称
 * Get protocol display name
 */
const getProtocolLabel = (protocol: string): string => {
  return NEW_API_PROTOCOL_OPTIONS.find((p) => p.value === protocol)?.label || 'OpenAI';
};

/**
 * 获取下一个协议（循环切换）
 * Get next protocol (cycle through options)
 */
const getNextProtocol = (current: string): string => {
  const idx = NEW_API_PROTOCOL_OPTIONS.findIndex((p) => p.value === current);
  const nextIdx = (idx + 1) % NEW_API_PROTOCOL_OPTIONS.length;
  return NEW_API_PROTOCOL_OPTIONS[nextIdx].value;
};

// Calculate API Key count
const getApiKeyCount = (api_key: string): number => {
  if (!api_key) return 0;
  return api_key.split(/[,\n]/).filter((k) => k.trim().length > 0).length;
};

/**
 * 获取供应商的启用状态（全选/半选/全不选）
 * Get provider enable state (all/partial/none)
 */
const hostOf = (url?: string): string => {
  if (!url) return '';
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
};

const findPlatformLogo = (platform: IProvider): string | null => {
  const needle = platform.name.trim().toLowerCase();
  const hit = MODEL_PLATFORMS.find((p) => p.value.toLowerCase() === needle || p.name.toLowerCase() === needle);
  return hit?.logo ?? null;
};

const getProviderState = (platform: IProvider): { checked: boolean; indeterminate: boolean } => {
  if (!platform.model_enabled) {
    // 没有 model_enabled 记录，默认全部启用
    return { checked: true, indeterminate: false };
  }

  const models = platform.models ?? [];
  const enabledCount = models.filter((model) => platform.model_enabled?.[model] !== false).length;
  const totalCount = models.length;

  if (enabledCount === 0) {
    return { checked: false, indeterminate: false }; // 全不选
  } else if (enabledCount === totalCount) {
    return { checked: true, indeterminate: false }; // 全选
  } else {
    return { checked: true, indeterminate: true }; // 半选（有模型开启，显示为开启状态）
  }
};

/**
 * 检查模型是否启用
 * Check if model is enabled
 */
const isModelEnabled = (platform: IProvider, model: string): boolean => {
  if (!platform.model_enabled) return true; // 默认启用
  return platform.model_enabled[model] !== false;
};

const ModelModalContent: React.FC = () => {
  const { t, i18n } = useTranslation();
  const viewMode = useSettingsViewMode();
  const isPageMode = viewMode === 'page';
  const [collapseKey, setCollapseKey] = useState<Record<string, boolean>>({});
  const { getAvailableModels } = useModelProviderList();
  const [recheckingId, setRecheckingId] = useState<string | null>(null);
  const [healthCheckLoading, setHealthCheckLoading] = useState<Record<string, boolean>>({});
  const { data, mutate } = useProvidersQuery();
  const providerStats = React.useMemo(() => {
    const list = data || [];
    let healthy = 0;
    let failing = 0;
    for (const p of list) {
      if (!getProviderState(p).checked) continue;
      for (const h of Object.values(p.model_health ?? {})) {
        if (h?.status === 'healthy') healthy += 1;
        else if (h?.status === 'unhealthy') failing += 1;
      }
    }
    return {
      providers: list.length,
      chatModels: list.reduce((sum, p) => sum + (getProviderState(p).checked ? getAvailableModels(p).length : 0), 0),
      healthy,
      failing,
    };
  }, [data, getAvailableModels]);
  const [message, messageContext] = Message.useMessage();

  /**
   * Create when the provider id is new, update otherwise.
   * The caller is expected to have mutated the id-bearing record already.
   */
  const persistPlatform = async (platform: IProvider): Promise<void> => {
    const existing = (data || []).some((item) => item.id === platform.id);
    if (existing) {
      const { id, ...body } = platform;
      await ipcBridge.mode.updateProvider.invoke({ id, ...body });
    } else {
      await ipcBridge.mode.createProvider.invoke(platform);
    }
  };

  const updatePlatform = (platform: IProvider, success: () => void) => {
    const existing = (data || []).find((item) => item.id === platform.id);
    const nextArray = existing
      ? (data || []).map((item) => (item.id === platform.id ? { ...item, ...platform } : item))
      : [...(data || []), platform];

    // Optimistic update
    void mutate(nextArray, false);

    persistPlatform(platform)
      .then(() => {
        void mutate();
        success();
      })
      .catch((error) => {
        void mutate();
        console.error('Failed to save provider:', error);
        // 409 Conflict — duplicate id (rare pre-launch); different toast
        const msg = error instanceof Error ? error.message : String(error);
        if (msg.includes('409')) {
          message.error(t('settings.providerIdConflict', { defaultValue: 'Provider id already exists, retry.' }));
        } else {
          message.error(t('settings.saveModelConfigFailed'));
        }
      });
  };

  const removePlatform = (id: string) => {
    const nextArray = (data ?? []).filter((item: IProvider) => item.id !== id);
    void mutate(nextArray, false);
    ipcBridge.mode.deleteProvider
      .invoke({ id })
      .then(() => {
        void mutate();
      })
      .catch((error) => {
        void mutate();
        console.error('Failed to delete provider:', error);
        message.error(t('settings.saveModelConfigFailed'));
      });
  };

  // 切换供应商启用状态（全选 ↔ 全不选）
  const toggleProviderEnabled = (platform: IProvider) => {
    const { checked } = getProviderState(platform);
    const newState = !checked; // 切换状态

    // 批量更新所有模型状态
    const model_enabled: Record<string, boolean> = {};
    (platform.models ?? []).forEach((model) => {
      model_enabled[model] = newState;
    });

    const updated = {
      ...platform,
      model_enabled,
    };
    updatePlatform(updated, () => {});
  };

  // 切换模型启用状态
  const toggleModelEnabled = (platform: IProvider, model: string, enabled: boolean) => {
    const model_enabled = { ...platform.model_enabled };
    model_enabled[model] = enabled;

    const updated = {
      ...platform,
      model_enabled,
    };

    updatePlatform(updated, () => {});
  };

  // Re-check a provider: probe a few of its chat models so the status dots are fresh.
  const recheckProvider = async (platform: IProvider) => {
    const chat = getAvailableModels(platform);
    const targets = (chat.length > 0 ? chat : (platform.models ?? [])).slice(0, 3);
    if (targets.length === 0) return;
    setRecheckingId(platform.id);
    try {
      for (const name of targets) {
        await performHealthCheck(platform, name);
      }
    } finally {
      setRecheckingId(null);
    }
  };

  // Execute provider/model health check without creating a conversation.
  const performHealthCheck = async (platform: IProvider, modelName: string) => {
    const loadingKey = `${platform.id}-${modelName}`;
    setHealthCheckLoading((prev) => ({ ...prev, [loadingKey]: true }));

    const startTime = Date.now();

    try {
      const result = await ipcBridge.acpConversation.checkProviderHealth.invoke({
        provider_id: platform.id,
        model: modelName,
      });
      const latency = result.elapsed_ms || Date.now() - startTime;
      const success = result.status === 'healthy';
      const errorMessage = result.message || t('common.unknownError');

      try {
        // 先获取最新的数据，确保不会覆盖其他并发的更新
        const latestData = await ipcBridge.mode.listProviders.invoke();
        const latestPlatform = (latestData || []).find((item) => item.id === platform.id);
        const model_health = { ...latestPlatform?.model_health };
        model_health[modelName] = {
          status: success ? 'healthy' : 'unhealthy',
          last_check: Date.now(),
          latency,
          error: success ? undefined : errorMessage,
        };

        await ipcBridge.mode.updateProvider.invoke({ id: platform.id, model_health });
        await mutate();
        if (success) {
          Message.success({
            content: `${platform.name} - ${modelName}: ${t('common.success')} (${latency}ms)`,
            duration: 3000,
          });
        } else {
          Message.error({
            content: `${platform.name} - ${modelName}: ${t('common.failed')} - ${errorMessage}`,
            duration: 5000,
          });
        }
      } catch (saveError) {
        console.error('Failed to save health check result:', saveError);
        Message.error({
          content: t('settings.saveModelConfigFailed'),
          duration: 3000,
        });
      }
    } catch (error: unknown) {
      const latency = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : String(error);
      Message.error({
        content: `${platform.name} - ${modelName}: ${t('common.failed')} - ${errorMessage}`,
        duration: 5000,
      });

      try {
        // 先获取最新的数据，确保不会覆盖其他并发的更新
        const latestData = await ipcBridge.mode.listProviders.invoke();
        const latestPlatform = (latestData || []).find((item) => item.id === platform.id);
        const model_health = { ...latestPlatform?.model_health };
        model_health[modelName] = {
          status: 'unhealthy',
          last_check: Date.now(),
          latency,
          error: errorMessage,
        };

        await ipcBridge.mode.updateProvider.invoke({ id: platform.id, model_health });
        await mutate();
      } catch (saveError) {
        console.error('Failed to save health check result:', saveError);
      }
    } finally {
      setHealthCheckLoading((prev) => ({ ...prev, [loadingKey]: false }));
    }
  };

  const [addPlatformModalCtrl, addPlatformModalContext] = AddPlatformModal.useModal({
    onSubmit(platform) {
      updatePlatform(platform, () => {
        setCollapseKey((prev) => ({ ...prev, [platform.id]: true }));
        addPlatformModalCtrl.close();
      });
    },
  });

  // Consume pending deep-link data on mount (set by useDeepLink hook before navigation)
  useEffect(() => {
    const pending = consumePendingDeepLink();
    if (pending) {
      addPlatformModalCtrl.open({ deepLinkData: pending });
    }
  }, [addPlatformModalCtrl]);

  const [addModelModalCtrl, addModelModalContext] = AddModelModal.useModal({
    onSubmit(platform) {
      updatePlatform(platform, () => {
        setCollapseKey((prev) => ({ ...prev, [platform.id]: true }));
        addModelModalCtrl.close();
      });
    },
  });

  const [editModalCtrl, editModalContext] = EditModeModal.useModal({
    onChange(platform) {
      updatePlatform(platform, () => editModalCtrl.close());
    },
  });

  const headerActions = (
    <>
      <TalkToButlerButton
        label={t('settings.addModel')}
        chatLabel={t('settings.talkToButler.addViaChat', { defaultValue: 'Add via chat' })}
        onManual={() => addPlatformModalCtrl.open({ initialPlatform: undefined, deepLinkData: undefined })}
        manualLabel={t('settings.talkToButler.addManually', { defaultValue: 'Add manually' })}
        prompt={t('settings.talkToButler.prompt.addModel', {
          defaultValue: 'Help me add a new LLM provider and API key, then set it as the default model.',
        })}
      />
    </>
  );

  const supportNote = (
    <div
      className='rd-8px px-12px py-8px text-12px leading-5 border border-solid'
      style={{
        borderColor: 'rgba(var(--primary-6),0.32)',
        backgroundColor: 'rgba(var(--primary-6),0.08)',
        color: 'rgb(var(--primary-6))',
      }}
    >
      {t('settings.customModelSupportNote')}
    </div>
  );

  return (
    <div
      className={
        isPageMode
          ? 'flex flex-col gap-16px'
          : 'flex flex-col bg-2 rd-16px px-16px md:px-24px lg:px-28px py-16px md:py-18px'
      }
    >
      {messageContext}
      {addPlatformModalContext}
      {editModalContext}
      {addModelModalContext}

      {isPageMode ? (
        <SettingsPageHeader
          data-testid='model-header'
          title={t('settings.model')}
          description={t('settings.modelDescription', {
            defaultValue: 'Configure LLM providers and API keys for use across all assistants.',
          })}
          actions={headerActions}
        />
      ) : (
        /* Modal mode keeps its compact self-contained header. */
        <div className='flex-shrink-0 border-b border-[var(--color-border-2)] pb-12px mb-14px flex flex-col gap-10px'>
          <div className='flex items-center justify-between gap-8px flex-wrap'>
            <div className='text-20px font-600 text-t-primary leading-34px'>{t('settings.model')}</div>
            <div className='flex items-center gap-8px flex-wrap'>{headerActions}</div>
          </div>
          {supportNote}
        </div>
      )}

      {/* Content Area */}
      <OlScrollArea className='flex-1 min-h-0' disableOverflow={isPageMode}>
        {!data || data.length === 0 ? (
          <div className='flex flex-col items-center justify-center py-40px' data-testid='model-empty-state'>
            <Info theme='outline' size='48' className='text-t-secondary mb-16px' />
            <h3 className='text-16px font-500 text-t-primary mb-8px'>{t('settings.noConfiguredModels')}</h3>
            <p className='mb-16px max-w-420px text-center text-13px text-t-secondary'>
              {t('settings.emptyModelsHint')}
            </p>
            <div className='flex flex-wrap justify-center gap-8px'>
              {POPULAR_PLATFORM_VALUES.map((value) => (
                <Button
                  key={value}
                  shape='round'
                  type='outline'
                  onClick={() => addPlatformModalCtrl.open({ initialPlatform: value, deepLinkData: undefined })}
                >
                  {getPlatformByValue(value)?.name ?? value}
                </Button>
              ))}
            </div>
          </div>
        ) : (
          <div className='space-y-12px'>
            <div className='grid grid-cols-3 gap-12px' data-testid='model-summary'>
              {[
                { label: t('settings.statProviders'), value: providerStats.providers, tone: 'text-t-primary' },
                { label: t('settings.statModels'), value: providerStats.chatModels, tone: 'text-t-primary' },
                {
                  label: providerStats.failing > 0 ? t('settings.statFailing') : t('settings.statHealthy'),
                  value: providerStats.failing > 0 ? providerStats.failing : providerStats.healthy,
                  tone: providerStats.failing > 0 ? 'text-[rgb(var(--danger-6))]' : 'text-[rgb(var(--success-6))]',
                },
              ].map((tile) => (
                <div
                  key={tile.label}
                  className='rd-16px border border-solid border-[var(--color-border-2)] bg-[var(--color-bg-2)] px-16px py-12px'
                >
                  <div className={`text-24px font-600 leading-30px ${tile.tone}`}>{tile.value}</div>
                  <div className='text-12px text-t-secondary'>{tile.label}</div>
                </div>
              ))}
            </div>
            {(data || []).map((platform: IProvider) => {
              const key = platform.id;
              const isExpanded = collapseKey[platform.id] ?? false;
              return (
                <Collapse
                  activeKey={isExpanded ? ['image-generation'] : []}
                  onChange={(_, activeKeys) => {
                    const expanded = activeKeys.includes('image-generation');
                    setCollapseKey((prev) => ({ ...prev, [platform.id]: expanded }));
                  }}
                  key={key}
                  bordered
                  expandIconPosition='left'
                  className={`[&_.arco-collapse-item]:!border [&_.arco-collapse-item]:!border-[var(--color-border-2)] [&_.arco-collapse-item]:!rounded-16px [&_.arco-collapse-item]:!overflow-hidden [&_.arco-collapse-item]:!bg-[var(--color-bg-2)] [&_.arco-collapse-item]:!shadow-sm [&_.arco-collapse-item]:transition-shadow [&_.arco-collapse-item:hover]:!shadow-md [&_.arco-collapse-item-header]:!bg-transparent [&_.arco-collapse-item-header]:!ps-40px [&_.arco-collapse-item-header]:!pe-14px [&_.arco-collapse-item-header]:!py-12px [&_.arco-collapse-item-header]:!border-0 [&_.arco-collapse-item-header]:!gap-8px [&_.arco-collapse-item-header-title]:!min-w-0 [&_.arco-collapse-item-header-icon]:!text-2 [&_.arco-collapse-item-header:hover_.arco-collapse-item-header-icon]:!text-1 [&_.arco-collapse-item-content]:!bg-fill-1 [&_.arco-collapse-item-content-box]:!px-12px [&_.arco-collapse-item-content-box]:!py-8px [&_.arco-collapse-item-content]:!border-t [&_.arco-collapse-item-content]:!border-[var(--color-border-2)] ${''}`}
                >
                  <Collapse.Item
                    name='image-generation'
                    className='[&_.arco-collapse-item-header-title]:flex-1 group'
                    header={
                      <div className='group flex items-center justify-between w-full min-h-32px gap-8px min-w-0'>
                        <div
                          className={`flex items-center gap-10px min-w-0 flex-1 ${getProviderState(platform).checked ? '' : 'opacity-60'}`}
                        >
                          <div className='size-40px shrink-0 rd-12px border border-solid border-[var(--color-border-2)] bg-[var(--color-bg-1)] flex-center overflow-hidden text-16px font-600 text-t-secondary'>
                            {findPlatformLogo(platform) ? (
                              <img src={findPlatformLogo(platform) ?? ''} alt='' className='size-24px object-contain' />
                            ) : (
                              platform.name.charAt(0).toUpperCase()
                            )}
                          </div>
                          <div className='min-w-0 flex flex-col'>
                            <div className='flex items-center gap-6px min-w-0'>
                              <span
                                className={`text-14px font-500 truncate ${isExpanded ? 'text-t-primary' : 'text-2 group-hover:text-1'}`}
                              >
                                {platform.name}
                              </span>
                              {!getProviderState(platform).checked ? (
                                <Tag size='small' className='shrink-0'>
                                  {t('settings.providerDisabled')}
                                </Tag>
                              ) : (platform.models ?? []).length > 0 && getAvailableModels(platform).length === 0 ? (
                                <Tooltip content={t('settings.noChatModelsHint')}>
                                  <Tag size='small' color='orange' className='shrink-0'>
                                    {t('settings.noChatModelsBadge')}
                                  </Tag>
                                </Tooltip>
                              ) : (
                                <Tag size='small' color='green' className='shrink-0'>
                                  {t('settings.providerActive')}
                                </Tag>
                              )}
                            </div>
                            <span className='text-12px text-t-secondary truncate'>
                              {[
                                hostOf(platform.base_url),
                                (platform.models ?? [])
                                  .slice(0, 3)
                                  .join(', ')
                                  .concat(
                                    (platform.models ?? []).length > 3 ? ` +${(platform.models ?? []).length - 3}` : ''
                                  ),
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </span>
                          </div>
                        </div>
                        <div
                          className='flex items-center gap-8px shrink-0'
                          onClick={(e) => {
                            e.stopPropagation();
                          }}
                          onMouseDown={(e) => {
                            e.stopPropagation();
                          }}
                        >
                          <span className='text-12px text-t-secondary whitespace-nowrap hidden md:inline-flex items-center gap-6px'>
                            {(() => {
                              const health = Object.values(platform.model_health ?? {});
                              const ok = health.filter((h) => h?.status === 'healthy').length;
                              const bad = health.filter((h) => h?.status === 'unhealthy').length;
                              return (
                                <>
                                  {ok > 0 && (
                                    <span className='inline-flex items-center gap-4px'>
                                      <span className='size-6px rd-full bg-[rgb(var(--success-6))]' />
                                      {ok}
                                    </span>
                                  )}
                                  {bad > 0 && (
                                    <span className='inline-flex items-center gap-4px'>
                                      <span className='size-6px rd-full bg-[rgb(var(--danger-6))]' />
                                      {bad}
                                    </span>
                                  )}
                                </>
                              );
                            })()}
                            <span
                              className='cursor-pointer rd-full bg-fill-2 px-10px py-2px hover:text-t-primary transition-colors'
                              onClick={() => setCollapseKey((prev) => ({ ...prev, [platform.id]: !isExpanded }))}
                            >
                              {t('settings.modelCount')} {(platform.models ?? []).length}
                            </span>
                            <span
                              className='cursor-pointer rd-full bg-fill-2 px-10px py-2px hover:text-t-primary transition-colors'
                              onClick={() => editModalCtrl.open({ data: platform })}
                            >
                              {t('settings.apiKeyCount')} {getApiKeyCount(platform.api_key)}
                            </span>
                          </span>
                          <span className='text-12px text-t-secondary whitespace-nowrap md:hidden'>
                            {(platform.models ?? []).length} / {getApiKeyCount(platform.api_key)}
                          </span>
                          {/* 供应商启用开关 / Provider enable switch */}
                          <Switch
                            size='small'
                            checked={getProviderState(platform).checked}
                            onChange={() => toggleProviderEnabled(platform)}
                          />
                          <div className='flex items-center gap-4px'>
                            <Tooltip content={t('settings.recheckProviderTip')}>
                              <Button
                                size='mini'
                                data-testid={`provider-recheck-${platform.id}`}
                                className='!h-28px'
                                loading={recheckingId === platform.id}
                                disabled={(platform.models ?? []).length === 0}
                                icon={<Refresh size='14' />}
                                onClick={() => void recheckProvider(platform)}
                              >
                                {t('settings.recheckProvider')}
                              </Button>
                            </Tooltip>
                            <Button
                              size='mini'
                              className='model-provider-action-btn !w-28px !h-28px !min-w-28px text-t-secondary hover:text-t-primary'
                              icon={<Plus size='14' />}
                              onClick={() => addModelModalCtrl.open({ data: platform })}
                            />
                            <Popconfirm
                              title={t('settings.deleteAllModelConfirm')}
                              onOk={() => removePlatform(platform.id)}
                            >
                              <Button
                                size='mini'
                                className='model-provider-action-btn !w-28px !h-28px !min-w-28px text-t-secondary hover:text-t-primary'
                                icon={<Minus size='14' />}
                              />
                            </Popconfirm>
                            <Button
                              size='mini'
                              className='model-provider-action-btn !w-28px !h-28px !min-w-28px text-t-secondary hover:text-t-primary'
                              icon={<Write size='14' />}
                              onClick={() => editModalCtrl.open({ data: platform })}
                            />
                          </div>
                        </div>
                      </div>
                    }
                  >
                    {(platform.models ?? []).map((model: string, index: number, arr: string[]) => {
                      const isNewApiProvider = isNewApiPlatform(platform.platform);
                      const modelProtocol = platform.model_protocols?.[model] || 'openai';
                      const modelSettings = platform.model_settings?.[model];
                      const imageInput = modelSettings?.image_input ?? 'auto';
                      const showOpenAiApiMode = supportsOpenAiApiMode(platform.platform, modelProtocol);
                      const model_health = platform.model_health?.[model];
                      const healthStatus = model_health?.status || 'unknown';

                      return (
                        <div key={model}>
                          <div className='flex items-center justify-between gap-8px px-8px py-12px transition-colors hover:bg-[var(--fill-0)]'>
                            <div className='flex min-w-0 flex-1 items-center gap-8px'>
                              {/* 健康状态指示器 / Health status indicator */}
                              {healthStatus !== 'unknown' && (
                                <Tooltip
                                  content={
                                    <div>
                                      <div className='flex items-center gap-4px'>
                                        <span>{healthStatus === 'healthy' ? '✅' : '❌'}</span>
                                        <span>
                                          {healthStatus === 'healthy' ? t('common.success') : t('common.failed')}
                                        </span>
                                      </div>
                                      {model_health?.latency && (
                                        <div className='text-12px mt-4px'>
                                          {t('settings.latency')}: {model_health.latency}ms
                                        </div>
                                      )}
                                      {model_health?.error && (
                                        <div className='text-12px mt-4px'>{model_health.error}</div>
                                      )}
                                      {model_health?.last_check && (
                                        <div className='text-12px mt-4px'>
                                          {t('mcp.lastCheck')}: {formatDateTime(model_health.last_check, i18n.language)}
                                        </div>
                                      )}
                                    </div>
                                  }
                                >
                                  <div
                                    className={`h-8px w-8px shrink-0 rounded-full ${healthStatus === 'healthy' ? 'bg-green-500' : 'bg-red-500'}`}
                                  />
                                </Tooltip>
                              )}

                              <span className='min-w-0 flex-1 truncate text-14px text-t-primary'>{model}</span>

                              {/* New API 协议标签（点击循环切换）/ New API protocol badge (click to cycle) */}
                              {isNewApiProvider && (
                                <Tag
                                  size='small'
                                  color={getProtocolColor(modelProtocol)}
                                  className='shrink-0 cursor-pointer select-none'
                                  onClick={() => {
                                    const nextProtocol = getNextProtocol(modelProtocol);
                                    const newProtocols = { ...platform.model_protocols };
                                    newProtocols[model] = nextProtocol;
                                    updatePlatform({ ...platform, model_protocols: newProtocols }, () => {});
                                  }}
                                >
                                  {getProtocolLabel(modelProtocol)}
                                </Tag>
                              )}

                              <Tooltip
                                content={
                                  imageInput === 'supported'
                                    ? t('settings.imageInputSupported')
                                    : imageInput === 'unsupported'
                                      ? t('settings.imageInputUnsupported')
                                      : t('settings.imageInputAuto')
                                }
                              >
                                <span
                                  className={`inline-flex h-20px w-20px shrink-0 items-center justify-center ${
                                    imageInput === 'supported' ? 'text-success-6' : 'text-t-secondary'
                                  }`}
                                >
                                  {imageInput !== 'unsupported' ? (
                                    <PreviewOpen theme='outline' size='15' />
                                  ) : (
                                    <PreviewClose theme='outline' size='15' />
                                  )}
                                </span>
                              </Tooltip>

                              {showOpenAiApiMode && (
                                <Tag size='small' className='hidden shrink-0 md:inline-flex'>
                                  {modelSettings?.openai_api_mode === 'responses'
                                    ? t('settings.openAiApiModeResponses')
                                    : modelSettings?.openai_api_mode === 'chat_completions'
                                      ? t('settings.openAiApiModeChatCompletions')
                                      : t('settings.openAiApiModeAuto')}
                                </Tag>
                              )}

                              {/* 模型启用开关 / Model enable switch */}
                              <Switch
                                className='shrink-0'
                                size='small'
                                checked={isModelEnabled(platform, model)}
                                onChange={(checked) => toggleModelEnabled(platform, model, checked)}
                              />
                            </div>

                            <div className='flex items-center gap-6px shrink-0'>
                              <Tooltip content={t('settings.configureModel')}>
                                <Button
                                  size='mini'
                                  className='!w-28px !h-28px !min-w-28px !bg-[var(--color-bg-1)] text-t-secondary hover:text-t-primary hover:!bg-[var(--fill-0)]'
                                  icon={<SettingTwo theme='outline' size='16' />}
                                  onClick={() => addModelModalCtrl.open({ data: platform, model })}
                                />
                              </Tooltip>

                              {/* 心跳检测按钮 / Health check button */}
                              <Tooltip content={t('settings.healthCheck')}>
                                <Button
                                  size='mini'
                                  className='!w-28px !h-28px !min-w-28px !bg-[var(--color-bg-1)] text-t-secondary hover:text-t-primary hover:!bg-[var(--fill-0)]'
                                  icon={<Heartbeat theme='outline' size='16' />}
                                  loading={healthCheckLoading[`${platform.id}-${model}`]}
                                  onClick={() => performHealthCheck(platform, model)}
                                />
                              </Tooltip>

                              <Popconfirm
                                title={t('settings.deleteModelConfirm')}
                                onOk={() => {
                                  const newModels = platform.models.filter((item: string) => item !== model);
                                  // 同时清理模型相关状态，避免删除后重加模型时复用脏状态
                                  // Clean all per-model state to avoid stale state on re-add.
                                  const newProtocols = { ...platform.model_protocols };
                                  const newModelEnabled = { ...platform.model_enabled };
                                  const newModelHealth = { ...platform.model_health };
                                  const newModelSettings = { ...platform.model_settings };
                                  delete newProtocols[model];
                                  delete newModelEnabled[model];
                                  delete newModelHealth[model];
                                  delete newModelSettings[model];

                                  updatePlatform(
                                    {
                                      ...platform,
                                      models: newModels,
                                      model_protocols: Object.keys(newProtocols).length > 0 ? newProtocols : undefined,
                                      model_enabled:
                                        Object.keys(newModelEnabled).length > 0 ? newModelEnabled : undefined,
                                      model_health: Object.keys(newModelHealth).length > 0 ? newModelHealth : undefined,
                                      model_settings: newModelSettings,
                                    },
                                    () => {}
                                  );
                                }}
                              >
                                <Button
                                  size='mini'
                                  className='!w-28px !h-28px !min-w-28px !bg-[var(--color-bg-1)] text-t-secondary hover:text-t-primary hover:!bg-[var(--fill-0)]'
                                  icon={<DeleteFour theme='outline' size='18' strokeWidth={2} />}
                                />
                              </Popconfirm>
                            </div>
                          </div>
                          {index < arr.length - 1 && <Divider className='!my-0 !border-[var(--color-border-2)]/70' />}
                        </div>
                      );
                    })}
                  </Collapse.Item>
                </Collapse>
              );
            })}
          </div>
        )}
      </OlScrollArea>
    </div>
  );
};

export default ModelModalContent;
