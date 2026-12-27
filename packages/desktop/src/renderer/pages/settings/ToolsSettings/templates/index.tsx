import {
  Alert,
  Button,
  Empty,
  Form,
  Input,
  Message,
  Modal,
  Select,
  Spin,
  Switch,
  Table,
  Tag,
} from '@arco-design/web-react';
import { Delete, Edit, FolderOpen, Plus } from '@icon-park/react';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { ipcBridge } from '@/common';
import type { AuthoringTemplate, AuthoringTemplatePreferences } from '@/common/adapter/ipcBridge';
import SettingsPageWrapper from '../../components/SettingsPageWrapper';
import SettingsPageHeader from '../../components/SettingsPageHeader';
import { useAuth } from '@renderer/hooks/context/AuthContext';
import {
  DEFAULT_TEMPLATE_PREFERENCES,
  migrateTemplatePreferences,
  saveTemplate,
  setDefaultTemplate,
} from './templatePreferences';

const CATEGORIES = ['book', 'paper', 'slides', 'report', 'others'] as const;

/** Manage references to existing templates in user-scoped backend preferences. */
export default function TemplateSettings() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { data, error, isLoading, mutate } = useSWR(user?.id ? ['authoring/templates', user.id] : null, () =>
    ipcBridge.authoring.getTemplates.invoke()
  );
  const preferences = useMemo(() => (data ? migrateTemplatePreferences(data) : DEFAULT_TEMPLATE_PREFERENCES), [data]);
  const [editing, setEditing] = useState<AuthoringTemplate | null>(null);
  const [saving, setSaving] = useState(false);
  const [category, setCategory] = useState<string>('all');
  const persist = async (next: AuthoringTemplatePreferences): Promise<boolean> => {
    setSaving(true);
    try {
      await ipcBridge.authoring.setTemplates.invoke(next);
      await mutate(next, false);
      Message.success(t('settings.templates.saved'));
      return true;
    } catch {
      Message.error(t('settings.templates.saveFailed'));
      return false;
    } finally {
      setSaving(false);
    }
  };
  const update = (patch: Partial<AuthoringTemplate>) =>
    setEditing((previous) => (previous ? { ...previous, ...patch } : previous));
  const browse = async () => {
    try {
      const paths = await ipcBridge.dialog.showOpen.invoke({ properties: ['openDirectory'] });
      if (paths?.[0]) update({ location: paths[0] });
    } catch {
      Message.error(t('settings.templates.browseFailed'));
    }
  };
  return (
    <SettingsPageWrapper>
      <SettingsPageHeader
        title={t('settings.templates.title')}
        description={t('settings.templates.description')}
        actions={
          <Button
            type='primary'
            icon={<Plus size={16} />}
            disabled={isLoading || saving || Boolean(error)}
            onClick={() =>
              setEditing({
                id: crypto.randomUUID(),
                name: '',
                category: 'paper',
                source: 'folder',
                location: '',
                entrypoint: 'main.tex',
                isDefault: false,
              })
            }
          >
            {t('settings.templates.add')}
          </Button>
        }
        tabs={[
          { key: 'all', label: t('settings.templates.all') },
          ...CATEGORIES.map((key) => ({ key, label: t(`settings.templates.categories.${key}`) })),
        ]}
        activeTab={category}
        onTabChange={setCategory}
      />
      <Alert className='my-16px' type='info' content={t('settings.templates.priorityHint')} />
      {error ? (
        <Alert
          type='error'
          content={t('settings.templates.loadFailed')}
          action={
            <Button size='mini' onClick={() => void mutate()}>
              {t('common.refresh')}
            </Button>
          }
        />
      ) : isLoading ? (
        <Spin />
      ) : (
        <div className='overflow-hidden rounded-12px border border-solid border-[var(--workspace-line)] bg-base shadow-[var(--workspace-shadow)]'>
          <Table<AuthoringTemplate>
            rowKey='id'
            className='[&_.arco-table-th]:!border-[var(--workspace-line)] [&_.arco-table-th]:!bg-2 [&_.arco-table-td]:!border-[var(--workspace-line)] [&_.arco-table-td]:!bg-base'
            pagination={false}
            data={preferences.templates.filter((template) => category === 'all' || template.category === category)}
            noDataElement={<Empty description={t('settings.templates.empty')} />}
            columns={[
              {
                title: t('settings.templates.name'),
                dataIndex: 'name',
                render: (_value, template) => (
                  <div className='flex flex-col gap-5px'>
                    <span className='font-500'>
                      {template.name}{' '}
                      {template.isDefault ? (
                        <Tag size='small' className='!border-transparent !bg-primary-1 !text-primary-6'>
                          {t('settings.templates.default')}
                        </Tag>
                      ) : null}
                    </span>
                    <span className='text-11px text-t-secondary'>
                      {template.source === 'builtin' ? t('settings.templates.builtin') : t('settings.templates.folder')}
                    </span>
                  </div>
                ),
              },
              {
                title: t('settings.templates.category'),
                dataIndex: 'category',
                render: (_value, template) => t(`settings.templates.categories.${template.category}`),
              },
              {
                title: t('settings.templates.location'),
                dataIndex: 'location',
                render: (_value, template) => (
                  <div className='max-w-400px'>
                    <code className='block break-all text-12px'>{template.location}</code>
                    <span className='text-11px text-t-secondary'>{template.entrypoint}</span>
                  </div>
                ),
              },
              {
                title: t('settings.templates.actions'),
                width: 210,
                render: (_value, template) => (
                  <div className='flex items-center gap-4px'>
                    {!template.isDefault ? (
                      <Button
                        size='mini'
                        type='text'
                        disabled={saving}
                        onClick={() => void persist(setDefaultTemplate(preferences, template.id))}
                      >
                        {t('settings.templates.useDefault')}
                      </Button>
                    ) : null}
                    {template.source !== 'builtin' ? (
                      <>
                        <Button
                          size='mini'
                          type='text'
                          icon={<Edit size={15} />}
                          disabled={saving}
                          aria-label={t('settings.templates.edit')}
                          onClick={() => setEditing({ ...template })}
                        />
                        <Button
                          size='mini'
                          type='text'
                          status='danger'
                          icon={<Delete size={15} />}
                          disabled={saving}
                          aria-label={t('settings.templates.remove')}
                          onClick={() => {
                            void persist({
                              ...preferences,
                              templates: preferences.templates.filter((item) => item.id !== template.id),
                            });
                          }}
                        />
                      </>
                    ) : null}
                  </div>
                ),
              },
            ]}
          />
        </div>
      )}
      <p className='text-12px text-t-secondary'>{t('settings.templates.existingHint')}</p>
      <Modal
        visible={Boolean(editing)}
        title={t('settings.templates.add')}
        confirmLoading={saving}
        okText={t('common.save')}
        cancelText={t('common.cancel')}
        okButtonProps={{ disabled: !editing?.name.trim() || !editing?.location.trim() }}
        onCancel={() => {
          if (!saving) setEditing(null);
        }}
        onOk={async () => {
          if (
            editing &&
            (await persist(
              saveTemplate(preferences, {
                ...editing,
                name: editing.name.trim(),
                location: editing.location.trim(),
                entrypoint: editing.entrypoint.trim(),
              })
            ))
          )
            setEditing(null);
        }}
      >
        <Form layout='vertical'>
          <Form.Item label={t('settings.templates.name')} required>
            <Input
              value={editing?.name}
              onChange={(name) => update({ name })}
              aria-label={t('settings.templates.name')}
            />
          </Form.Item>
          <Form.Item label={t('settings.templates.category')}>
            <Select
              value={editing?.category}
              options={CATEGORIES.map((value) => ({ value, label: t(`settings.templates.categories.${value}`) }))}
              onChange={(value) => update({ category: value })}
              aria-label={t('settings.templates.category')}
            />
          </Form.Item>
          <Form.Item label={t('settings.templates.location')} required>
            <div className='flex gap-6px'>
              <Input
                value={editing?.location}
                onChange={(location) => update({ location })}
                aria-label={t('settings.templates.location')}
              />
              <Button
                icon={<FolderOpen size={16} />}
                onClick={() => void browse()}
                aria-label={t('settings.templates.browse')}
              />
            </div>
          </Form.Item>
          <Form.Item label={t('settings.templates.entrypoint')}>
            <Input
              value={editing?.entrypoint}
              onChange={(entrypoint) => update({ entrypoint })}
              aria-label={t('settings.templates.entrypoint')}
            />
          </Form.Item>
          <Form.Item label={t('settings.templates.useDefault')}>
            <Switch
              checked={editing?.isDefault ?? false}
              onChange={(isDefault) => update({ isDefault })}
              aria-label={t('settings.templates.useDefault')}
            />
          </Form.Item>
        </Form>
      </Modal>
    </SettingsPageWrapper>
  );
}
