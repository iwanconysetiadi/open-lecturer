import { ipcBridge } from '@/common';
import { Spin } from '@arco-design/web-react';
import React from 'react';
import { useParams } from 'react-router-dom';
import useSWR from 'swr';
import TeamPage from './TeamPage';
import TeamsLanding from './TeamsLanding';

const TeamIndex: React.FC = () => {
  const { id } = useParams<{ id: string }>();

  const { data: team, isLoading } = useSWR(id ? `team/${id}` : null, () => ipcBridge.team.get.invoke({ id: id! }));

  if (!id) return <TeamsLanding />;
  if (isLoading) return <Spin loading />;
  if (!team) return <TeamsLanding />;
  return <TeamPage key={team.id} team={team} />;
};

export default TeamIndex;
