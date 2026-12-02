import React from 'react';
import WorkspaceEntryPage from './WorkspaceEntryPage';
import { WORKSPACE_ACTIVITIES } from './workspaceActivities';

const ReviewPage: React.FC = () => (
  <WorkspaceEntryPage
    titleKey='common.navigation.review'
    descriptionKey='workspace.review.description'
    activities={WORKSPACE_ACTIVITIES.review}
  />
);

export default ReviewPage;
