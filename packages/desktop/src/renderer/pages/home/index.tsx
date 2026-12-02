import { Button, Card, Empty, Input, Spin } from '@arco-design/web-react';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { TChatConversation } from '@/common/config/storage';
import { WorkspaceShell } from '@renderer/components/workspace/WorkspaceShell';
import { useRecentConversations } from '@renderer/hooks/workspace/useRecentConversations';
import { useSidebarProjects } from '@renderer/hooks/workspace/useSidebarProjects';

function formatTimestamp(value: number, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
  } catch {
    return new Date(value).toLocaleString();
  }
}

const GRID_STYLE: React.CSSProperties = {
  gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
};

const Home: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { conversations, isLoading } = useRecentConversations(12);
  const { projects } = useSidebarProjects();
  const [draft, setDraft] = useState('');

  const openConversation = (conversation: TChatConversation) => {
    void navigate(`/conversation/${conversation.id}`);
  };

  const startConversation = () => {
    const prompt = draft.trim();
    void navigate('/guid', { state: prompt ? { prefillPrompt: prompt } : { resetAssistant: true } });
  };

  const continueWork = conversations.slice(0, 3);

  return (
    <WorkspaceShell
      title={t('common.navigation.home')}
      actions={
        <Button type='primary' onClick={() => navigate('/guid', { state: { resetAssistant: true } })}>
          {t('conversation.welcome.newConversation')}
        </Button>
      }
    >
      <div className='mx-auto w-full max-w-1080px p-24px'>
        <p className='max-w-720px text-14px text-t-secondary'>{t('workspace.home.subtitle')}</p>

        <Card className='mt-16px'>
          <Input.TextArea
            value={draft}
            onChange={setDraft}
            placeholder={t('workspace.home.composerPlaceholder')}
            autoSize={{ minRows: 3, maxRows: 8 }}
          />
          <div className='mt-12px flex justify-end'>
            <Button type='primary' disabled={!draft.trim()} onClick={startConversation}>
              {t('workspace.home.start')}
            </Button>
          </div>
        </Card>

        <section className='mt-28px'>
          <h2 className='m-0 text-16px font-600 text-t-primary'>{t('workspace.home.continue')}</h2>
          {isLoading ? (
            <div className='mt-12px'>
              <Spin loading />
            </div>
          ) : continueWork.length === 0 ? (
            <div className='mt-12px'>
              <Empty description={t('workspace.home.empty')} />
            </div>
          ) : (
            <div className='mt-12px grid gap-12px' style={GRID_STYLE}>
              {continueWork.map((conversation) => (
                <Card
                  key={conversation.id}
                  hoverable
                  className='cursor-pointer'
                  onClick={() => openConversation(conversation)}
                >
                  <div className='truncate text-14px font-500 text-t-primary'>
                    {conversation.name || t('conversation.historySearch.untitled')}
                  </div>
                  <div className='mt-4px text-12px text-t-secondary'>
                    {formatTimestamp(conversation.modified_at, i18n.language)}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>

        <section className='mt-28px'>
          <h2 className='m-0 text-16px font-600 text-t-primary'>{t('workspace.home.recent')}</h2>
          {conversations.length === 0 ? (
            <div className='mt-12px'>
              <Empty description={t('workspace.home.empty')} />
            </div>
          ) : (
            <div className='mt-12px flex flex-col gap-8px'>
              {conversations.map((conversation) => (
                <Card
                  key={conversation.id}
                  hoverable
                  className='cursor-pointer'
                  onClick={() => openConversation(conversation)}
                >
                  <div className='flex min-w-0 items-center justify-between gap-12px'>
                    <span className='truncate text-14px font-500 text-t-primary'>
                      {conversation.name || t('conversation.historySearch.untitled')}
                    </span>
                    <span className='shrink-0 text-12px text-t-secondary'>
                      {formatTimestamp(conversation.modified_at, i18n.language)}
                    </span>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>

        <section className='mt-28px'>
          <h2 className='m-0 text-16px font-600 text-t-primary'>{t('common.navigation.projects')}</h2>
          <Card className='mt-12px'>
            <div className='flex flex-wrap items-center justify-between gap-12px'>
              <div className='text-14px text-t-secondary'>{projects.length}</div>
              <Button onClick={() => navigate('/projects')}>{t('workspace.home.viewProjects')}</Button>
            </div>
          </Card>
        </section>
      </div>
    </WorkspaceShell>
  );
};

export default Home;
