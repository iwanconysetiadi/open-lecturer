import React from 'react';
import WorkspaceEntryPage from './WorkspaceEntryPage';
import { WORKSPACE_ACTIVITIES } from './workspaceActivities';

const TeachingPage: React.FC = () => (
  <WorkspaceEntryPage
    titleKey='common.navigation.teaching'
    descriptionKey='workspace.teaching.description'
    activities={WORKSPACE_ACTIVITIES.teaching}
  />
);

export default TeachingPage;
