import type { Assistant } from '@/common/types/agent/assistantTypes';
import { resolveLocaleKey } from '@/common/utils';
import AssistantAvatar from '@/renderer/pages/settings/AssistantSettings/AssistantAvatar';
import { Alert, Button, Collapse, Empty, Spin, Tag, Tooltip } from '@arco-design/web-react';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { resolveAssistantSkills, type SkillSummary } from './assistantSkillMapping';

type AssistantSkillsPaneProps = {
  assistants: Assistant[];
  skills: SkillSummary[];
  query: string;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  onOpenAssistant: (id: string) => void;
  onOpenSkill: (name: string) => void;
};

type Category = 'research' | 'teaching' | 'workspace' | 'custom';

// Stable preset IDs classify the builtins; user-created assistants stay together.
const presetCategories: Record<string, Category> = {
  'academic-paper': 'research',
  'literature-review': 'research',
  'research-reader': 'research',
  'zotero-references': 'research',
  'latex-author': 'research',
  'scientific-plotting': 'research',
  'statistical-analysis': 'research',
  'research-methodology': 'research',
  'reviewer-response': 'research',
  'beautiful-mermaid': 'research',
  'word-creator': 'teaching',
  'ppt-creator': 'teaching',
  'morph-ppt': 'teaching',
  'word-form-creator': 'teaching',
  'lab-manual': 'teaching',
  'learning-design': 'teaching',
  'excel-creator': 'workspace',
  'dashboard-creator': 'workspace',
  'planning-with-files': 'workspace',
  'open-lecturer-assistant': 'workspace',
};
const categories: Category[] = ['research', 'teaching', 'workspace', 'custom'];

const AssistantSkillsPane: React.FC<AssistantSkillsPaneProps> = ({
  assistants,
  skills,
  query,
  loading,
  failed,
  onRetry,
  onOpenAssistant,
  onOpenSkill,
}) => {
  const { t, i18n } = useTranslation();
  const locale = resolveLocaleKey(i18n.language);
  const automaticSkills = [
    ...new Map(
      skills.filter((skill) => skill.source === 'builtin' && skill.is_auto_inject).map((skill) => [skill.name, skill])
    ).values(),
  ];
  const [category, setCategory] = useState<Category | 'all'>('all');
  const [source, setSource] = useState<Assistant['source']>('builtin');
  const rows = useMemo(() => {
    const search = query.trim().toLocaleLowerCase(i18n.language);
    return [...assistants]
      .toSorted((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name, i18n.language))
      .map((assistant) => {
        const name = assistant.name_i18n?.[locale] || assistant.name;
        const description = assistant.description_i18n?.[locale] || assistant.description || '';
        const assigned = resolveAssistantSkills(assistant, skills);
        const group = assistant.source === 'builtin' ? (presetCategories[assistant.id] ?? 'custom') : 'custom';
        return { assistant, name, description, assigned, group };
      })
      .filter(
        (row) =>
          !search ||
          [row.name, row.description, ...row.assigned.flatMap((s) => [s.name, s.skill?.description ?? ''])]
            .join(' ')
            .toLocaleLowerCase(i18n.language)
            .includes(search)
      );
  }, [assistants, skills, query, locale, i18n.language]);
  const sourceRows = rows.filter((row) => row.assistant.source === source);
  const visibleCategories = categories.filter((group) =>
    assistants.some(
      (assistant) =>
        assistant.source === source &&
        (assistant.source === 'builtin' ? (presetCategories[assistant.id] ?? 'custom') : 'custom') === group
    )
  );
  const filteredRows = sourceRows.filter((row) => source !== 'builtin' || category === 'all' || row.group === category);

  if (loading) return <Spin className='w-full py-32px' />;
  if (failed) {
    return (
      <Alert
        type='error'
        content={t('settings.skillsHub.assistantSkills.loadError')}
        action={<Button onClick={onRetry}>{t('settings.skillsHub.assistantSkills.retry')}</Button>}
      />
    );
  }

  return (
    <div data-testid='assistant-skills-pane' className='min-w-0 flex flex-col gap-16px'>
      <p className='m-0 text-13px leading-relaxed text-t-secondary'>
        {t('settings.skillsHub.assistantSkills.description')}
      </p>
      <div className='flex flex-wrap gap-8px'>
        {(['builtin', 'generated', 'user'] as const).map((kind) => (
          <Button
            key={kind}
            type={source === kind ? 'primary' : 'secondary'}
            aria-pressed={source === kind}
            onClick={() => {
              setSource(kind);
              setCategory('all');
            }}
          >
            {t(`settings.skillsHub.assistantSkills.sources.${kind}`)} ·{' '}
            {rows.filter((row) => row.assistant.source === kind).length}
          </Button>
        ))}
      </div>
      <p className='m-0 text-12px leading-relaxed text-t-secondary'>
        {t(`settings.skillsHub.assistantSkills.sourceDescriptions.${source}`)}
      </p>
      {source === 'builtin' && (
        <div className='flex flex-wrap gap-8px'>
          <Button
            type={category === 'all' ? 'primary' : 'secondary'}
            aria-pressed={category === 'all'}
            onClick={() => setCategory('all')}
          >
            {t('settings.skillsHub.assistantSkills.categories.all')} · {sourceRows.length}
          </Button>
          {visibleCategories.map((group) => (
            <Button
              key={group}
              type={category === group ? 'primary' : 'secondary'}
              aria-pressed={category === group}
              onClick={() => setCategory(group)}
            >
              {t(`settings.skillsHub.assistantSkills.categories.${group}`)} ·{' '}
              {sourceRows.filter((row) => row.group === group).length}
            </Button>
          ))}
        </div>
      )}
      {filteredRows.length === 0 ? (
        <Empty description={t(`settings.skillsHub.assistantSkills.${query.trim() ? 'noMatches' : 'empty'}`)} />
      ) : (
        categories
          .filter((group) => filteredRows.some((row) => row.group === group))
          .map((group) => (
            <section key={group} className='min-w-0'>
              {source === 'builtin' && (
                <>
                  <h2 className='m-0 mb-12px text-15px font-600 text-t-primary'>
                    {t(`settings.skillsHub.assistantSkills.categories.${group}`)}
                  </h2>
                </>
              )}
              <Collapse className='border-border-2 rounded-12px overflow-hidden'>
                {filteredRows
                  .filter((row) => row.group === group)
                  .map(({ assistant, name, description, assigned }) => (
                    <Collapse.Item
                      key={assistant.id}
                      name={assistant.id}
                      header={
                        <div className='flex min-w-0 items-start gap-12px py-4px'>
                          <div className='shrink-0'>
                            <AssistantAvatar assistant={assistant} size={36} />
                          </div>
                          <div className='min-w-0 flex-1'>
                            <div className='flex flex-wrap items-center gap-8px'>
                              <span className='font-600 text-t-primary'>{name}</span>
                              <Tag>
                                {t('settings.skillsHub.assistantSkills.skillCount', { count: assigned.length })}
                              </Tag>
                            </div>
                            <p className='m-0 mt-4px text-12px leading-relaxed text-t-secondary break-words'>
                              {description}
                            </p>
                          </div>
                        </div>
                      }
                    >
                      <div className='flex flex-col gap-12px'>
                        {assigned.length === 0 ? (
                          <span className='text-12px text-t-tertiary'>
                            {t('settings.skillsHub.assistantSkills.noSkills')}
                          </span>
                        ) : (
                          <div className='flex flex-wrap gap-8px'>
                            {assigned.map(({ name: skillName, skill }) =>
                              skill ? (
                                <Tooltip key={skillName} content={skill.description || skillName}>
                                  <Button
                                    size='small'
                                    onClick={() => onOpenSkill(skillName)}
                                    className='!h-auto !whitespace-normal !break-all !text-left !py-5px'
                                  >
                                    {skillName}
                                  </Button>
                                </Tooltip>
                              ) : (
                                <Tag key={skillName} color='orange'>
                                  {skillName} · {t('settings.skillsHub.assistantSkills.unavailable')}
                                </Tag>
                              )
                            )}
                          </div>
                        )}
                        <div>
                          <Button type='text' size='small' onClick={() => onOpenAssistant(assistant.id)}>
                            {t('settings.skillsHub.assistantSkills.manage')}
                          </Button>
                        </div>
                      </div>
                    </Collapse.Item>
                  ))}
              </Collapse>
            </section>
          ))
      )}
      {automaticSkills.length > 0 && (
        <section className='rounded-12px border border-border-2 p-16px'>
          <h2 className='m-0 mb-12px text-14px font-600 text-t-primary'>
            {t('settings.skillsHub.assistantSkills.sharedSkills')} · {automaticSkills.length}
          </h2>
          <div className='flex flex-wrap gap-8px'>
            {automaticSkills.map((skill) => (
              <Tooltip key={skill.name} content={skill.description || skill.name}>
                <Button
                  size='small'
                  className='!h-auto !whitespace-normal !break-all !text-left !py-5px'
                  onClick={() => onOpenSkill(skill.name)}
                >
                  {skill.name}
                </Button>
              </Tooltip>
            ))}
          </div>
        </section>
      )}
      <p className='m-0 text-12px leading-relaxed text-t-tertiary'>
        {t('settings.skillsHub.assistantSkills.autoHint')}
      </p>
    </div>
  );
};

export default AssistantSkillsPane;
