import React from 'react';
import WorkspaceEntryPage from './WorkspaceEntryPage';
import { WORKSPACE_ACTIVITIES } from './workspaceActivities';

const WritingPage: React.FC = () => (
  <WorkspaceEntryPage
    titleKey='common.navigation.writing'
    descriptionKey='workspace.writing.description'
    activities={WORKSPACE_ACTIVITIES.writing}
  />
);

export default WritingPage;
