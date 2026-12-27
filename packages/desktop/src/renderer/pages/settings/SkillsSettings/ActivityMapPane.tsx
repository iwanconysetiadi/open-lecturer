import type { Assistant } from '@/common/types/agent/assistantTypes';
import { resolveLocaleKey } from '@/common/utils';
import AssistantAvatar from '@/renderer/pages/settings/AssistantSettings/AssistantAvatar';
import { Alert, Button, Empty, Select, Spin, Tag } from '@arco-design/web-react';
import { Right } from '@icon-park/react';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { academicActivities, activityOutputs } from './academicActivities';
import { resolveAssistantSkills, type SkillSummary } from './assistantSkillMapping';

type ActivityMapPaneProps = {
  assistants: Assistant[];
  skills: SkillSummary[];
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  onOpenSkill: (name: string) => void;
  onOpenAssistant: (id: string) => void;
};

const ActivityMapPane: React.FC<ActivityMapPaneProps> = ({
  assistants,
  skills,
  loading,
  failed,
  onRetry,
  onOpenSkill,
  onOpenAssistant,
}) => {
  const { t, i18n } = useTranslation();
  const locale = resolveLocaleKey(i18n.language);
  const [activityId, setActivityId] = useState(academicActivities[0].id);
  const [selectedStep, setSelectedStep] = useState(0);
  const activity = academicActivities.find((item) => item.id === activityId) ?? academicActivities[0];
  const step = activity.steps[selectedStep] ?? activity.steps[0];
  const findAssistant = (id: string) =>
    assistants.find((assistant) => assistant.id === id && assistant.source === 'builtin');
  const selectedAssistant = findAssistant(step.assistantId);
  const assistantName = (assistant: Assistant) => assistant.name_i18n?.[locale] || assistant.name;
  const assigned = selectedAssistant
    ? resolveAssistantSkills(selectedAssistant, skills).map((skill) => skill.name)
    : [];

  if (loading) return <Spin className='w-full py-32px' />;
  if (failed)
    return (
      <Alert
        type='error'
        content={t('settings.skillsHub.assistantSkills.loadError')}
        action={<Button onClick={onRetry}>{t('settings.skillsHub.assistantSkills.retry')}</Button>}
      />
    );
  if (!assistants.length) return <Empty description={t('settings.skillsHub.assistantSkills.empty')} />;

  return (
    <div data-testid='activity-map-pane' className='min-w-0 flex flex-col gap-12px'>
      <p className='m-0 text-13px leading-relaxed text-t-secondary'>
        {t('settings.skillsHub.activityMap.description')}
      </p>
      <Select
        aria-label={t('settings.skillsHub.activityMap.tab')}
        showSearch
        value={activity.id}
        className='w-full max-w-400px'
        options={academicActivities.map((item) => ({
          value: item.id,
          label: t(`settings.skillsHub.activityMap.activities.${item.id}`),
        }))}
        filterOption={(input, option) => {
          const optionValue = (option.props as { value?: string }).value;
          const item = academicActivities.find((candidate) => candidate.id === optionValue);
          return Boolean(
            item &&
            `${t(`settings.skillsHub.activityMap.activities.${item.id}`)} ${t(`settings.skillsHub.activityMap.examples.${item.id}`)}`
              .toLocaleLowerCase(i18n.language)
              .includes(input.toLocaleLowerCase(i18n.language))
          );
        }}
        onChange={(id: string) => {
          setActivityId(id);
          setSelectedStep(0);
        }}
      />
      <p className='m-0 text-13px leading-relaxed text-t-secondary'>
        {t(`settings.skillsHub.activityMap.examples.${activity.id}`)}
      </p>
      <p className='m-0 border-0 border-l-2 border-solid border-primary-3 pl-12px text-12px leading-relaxed text-t-secondary'>
        {t('settings.skillsHub.activityMap.planningOnly')}
      </p>
      <div className='grid min-w-0 grid-cols-1 items-start gap-24px lg:grid-cols-[minmax(260px,0.7fr)_minmax(0,1.3fr)]'>
        <section className='min-w-0 rounded-12px border border-solid border-border-2 bg-base p-12px'>
          <h2 className='m-0 mb-16px text-15px font-600 text-t-primary'>
            {t(`settings.skillsHub.activityMap.activities.${activity.id}`)}
          </h2>
          <ol className='m-0 flex list-none flex-col gap-4px p-0'>
            {activity.steps.map((stage, index) => {
              const assistant = findAssistant(stage.assistantId);
              return (
                <li key={`${activity.id}-${index}`}>
                  {stage.approvalBefore && (
                    <div className='my-8px border-0 border-l-2 border-solid border-warning-5 px-10px py-4px text-11px leading-relaxed text-t-secondary'>
                      {t('settings.skillsHub.activityMap.approval')}
                    </div>
                  )}
                  {stage.review && (
                    <div className='my-8px border-0 border-l-2 border-solid border-primary-5 px-10px py-4px text-11px leading-relaxed text-t-secondary'>
                      {t('settings.skillsHub.activityMap.review')}
                    </div>
                  )}
                  <Button
                    long
                    type='text'
                    aria-pressed={selectedStep === index}
                    onClick={() => setSelectedStep(index)}
                    className={`!h-auto !justify-start !whitespace-normal !rounded-8px !p-10px !text-left ${selectedStep === index ? '!bg-primary-1 ring-1 ring-primary-3' : 'hover:!bg-fill-1'}`}
                  >
                    <div className='flex w-full min-w-0 items-center gap-10px'>
                      <span
                        className={`shrink-0 text-11px font-600 ${selectedStep === index ? 'text-primary-6' : 'text-t-tertiary'}`}
                      >
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      {assistant && (
                        <div className='shrink-0'>
                          <AssistantAvatar assistant={assistant} size={36} />
                        </div>
                      )}
                      <div className='min-w-0 flex-1'>
                        <div className='text-13px font-600 text-t-primary'>
                          {assistant ? assistantName(assistant) : stage.assistantId}
                        </div>
                        <div
                          className='mt-2px truncate text-11px leading-18px text-t-secondary'
                          title={stage.skills.join(' · ')}
                        >
                          {stage.skills.map((name) => name.replace(/-/g, ' ')).join(' · ')}
                        </div>
                      </div>
                      {selectedStep === index && (
                        <Right size={12} className='shrink-0 text-primary-6' aria-hidden='true' />
                      )}
                    </div>
                  </Button>
                </li>
              );
            })}
          </ol>
        </section>
        <section className='min-w-0 self-start rounded-12px border border-solid border-border-2 bg-base p-20px lg:sticky lg:top-20px'>
          <h2 className='m-0 mb-14px text-15px font-600 text-t-primary'>
            {t('settings.skillsHub.activityMap.stage', { number: selectedStep + 1 })}
          </h2>
          {selectedAssistant ? (
            <>
              <div className='flex items-start gap-12px'>
                <AssistantAvatar assistant={selectedAssistant} size={40} />
                <div className='min-w-0'>
                  <div className='font-600 text-t-primary'>{assistantName(selectedAssistant)}</div>
                  <p className='m-0 mt-4px text-13px leading-relaxed text-t-secondary'>
                    {selectedAssistant.description_i18n?.[locale] || selectedAssistant.description}
                  </p>
                </div>
              </div>
              {!selectedAssistant.enabled && (
                <p className='text-12px text-t-secondary'>{t('settings.skillsHub.activityMap.enableAssistant')}</p>
              )}
              <Button
                type='text'
                size='small'
                className='my-12px !bg-fill-2 !text-t-primary !text-12px'
                onClick={() => onOpenAssistant(selectedAssistant.id)}
              >
                {t('settings.skillsHub.assistantSkills.manage')}
              </Button>
            </>
          ) : (
            <Alert type='warning' content={t('settings.skillsHub.activityMap.assistantUnavailable')} />
          )}
          <div className='flex flex-col divide-y divide-solid divide-border-2'>
            {step.skills.map((name) => {
              const skill =
                skills.find((item) => item.name === name && item.source === 'custom') ??
                skills.find((item) => item.name === name);
              return (
                <div key={name} className='py-12px first:pt-0'>
                  {skill ? (
                    <Button
                      type='text'
                      size='small'
                      className='!h-auto !p-0 !whitespace-normal !break-all !text-left !text-13px !font-600 !text-primary-6'
                      onClick={() => onOpenSkill(name)}
                    >
                      {name}
                    </Button>
                  ) : (
                    <Tag color='orange'>
                      {name} · {t('settings.skillsHub.assistantSkills.unavailable')}
                    </Tag>
                  )}
                  {skill && (
                    <p className='m-0 mt-6px text-12px leading-relaxed text-t-secondary'>{skill.description}</p>
                  )}
                  {skill && !assigned.includes(name) && (
                    <p className='m-0 mt-8px border-0 border-l-2 border-solid border-warning-4 pl-8px text-11px leading-relaxed text-t-secondary'>
                      {t('settings.skillsHub.activityMap.notAssigned')}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          <h3 className='mt-20px mb-8px text-13px font-600 text-t-primary'>
            {t('settings.skillsHub.activityMap.outputs')}
          </h3>
          <div className='flex flex-wrap gap-6px'>
            {activityOutputs(activity, t).map((output) => (
              <span
                key={output}
                className='break-all rounded-6px bg-fill-1 px-8px py-4px font-mono text-11px text-t-secondary'
              >
                {output}
              </span>
            ))}
          </div>
          <p className='m-0 mt-10px text-12px leading-relaxed text-t-secondary'>
            {t('settings.skillsHub.activityMap.outputHint')}
          </p>
        </section>
      </div>
    </div>
  );
};

export default ActivityMapPane;
