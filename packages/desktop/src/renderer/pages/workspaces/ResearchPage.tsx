import React from 'react';
import WorkspaceEntryPage from './WorkspaceEntryPage';
import { WORKSPACE_ACTIVITIES } from './workspaceActivities';

const ResearchPage: React.FC = () => (
  <WorkspaceEntryPage
    titleKey='common.navigation.research'
    descriptionKey='workspace.research.description'
    activities={WORKSPACE_ACTIVITIES.research}
  />
);

export default ResearchPage;
