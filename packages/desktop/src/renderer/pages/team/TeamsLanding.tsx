import { Button, Card, Empty } from '@arco-design/web-react';
import { Plus } from '@icon-park/react';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { WorkspaceShell } from '@renderer/components/workspace/WorkspaceShell';
import TeamCreateModal from './components/TeamCreateModal';
import { useTeamList } from './hooks/useTeamList';

const GRID_STYLE: React.CSSProperties = {
  gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
};

const TeamsLanding: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { teams } = useTeamList();
  const [createVisible, setCreateVisible] = useState(false);

  return (
    <WorkspaceShell
      title={t('team.sider.title')}
      actions={
        <Button type='primary' icon={<Plus theme='outline' size='14' />} onClick={() => setCreateVisible(true)}>
          {t('team.sider.createTeam')}
        </Button>
      }
    >
      <div className='mx-auto w-full max-w-1080px p-24px'>
        <p className='max-w-720px text-14px text-t-secondary'>{t('team.landing.subtitle')}</p>

        {teams.length === 0 ? (
          <div className='mt-16px'>
            <Empty description={t('team.landing.empty')} />
          </div>
        ) : (
          <div className='mt-16px grid gap-12px' style={GRID_STYLE}>
            {teams.map((team) => (
              <Card key={team.id} hoverable className='cursor-pointer' onClick={() => navigate(`/team/${team.id}`)}>
                <div className='truncate text-15px font-600 text-t-primary'>{team.name}</div>
                <div className='mt-4px text-12px text-t-secondary'>
                  {t('team.landing.memberCount', { count: team.assistants.length })}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <TeamCreateModal
        visible={createVisible}
        onClose={() => setCreateVisible(false)}
        onCreated={(team) => {
          setCreateVisible(false);
          navigate(`/team/${team.id}`);
        }}
      />
    </WorkspaceShell>
  );
};

export default TeamsLanding;
