import React, { Suspense } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import AppLoader from '@renderer/components/layout/AppLoader';
import DocumentTitle from '@renderer/components/layout/DocumentTitle';
import { useCrossSessionRateLimitNotice } from '@/renderer/hooks/system/useCrossSessionRateLimitNotice';
import { useAuth } from '@renderer/hooks/context/AuthContext';
import { TEAM_MODE_ENABLED } from '@/common/config/constants';
import { DEFAULT_LANDING_PATH, ROUTE_PATHS } from '@renderer/config';
import { needsGettingStarted } from '@renderer/pages/gettingStarted/useGettingStartedState';
import ProjectsRedirect from '@renderer/pages/projects/ProjectsRedirect';
const Conversation = React.lazy(() => import('@renderer/pages/conversation'));
const Guid = React.lazy(() => import('@renderer/pages/guid'));
const GettingStarted = React.lazy(() => import('@renderer/pages/gettingStarted'));
const ProjectDetail = React.lazy(() => import('@renderer/pages/projects/ProjectDetail'));
const ResearchPage = React.lazy(() => import('@renderer/pages/workspaces/ResearchPage'));
const TeachingPage = React.lazy(() => import('@renderer/pages/workspaces/TeachingPage'));
const WritingWorkspace = React.lazy(() => import('@renderer/pages/writing'));
const ReviewWorkspace = React.lazy(() => import('@renderer/pages/review'));
const LatexStudio = React.lazy(() => import('@renderer/pages/latex'));
const PresentationStudio = React.lazy(() => import('@renderer/pages/presentation'));
const AgentSettings = React.lazy(() => import('@renderer/pages/settings/AgentSettings'));
const AgentRepairPage = React.lazy(() => import('@renderer/pages/settings/AgentSettings/AgentRepairPage'));
const AssistantSettings = React.lazy(() => import('@renderer/pages/settings/AssistantSettings'));
const SkillsSettings = React.lazy(() => import('@renderer/pages/settings/SkillsSettings/SkillsHubSettings'));
const SkillDetailPage = React.lazy(() => import('@renderer/pages/settings/SkillsSettings/SkillDetailPage'));
const ToolsSettings = React.lazy(() => import('@renderer/pages/settings/ToolsSettings'));
const TemplateSettings = React.lazy(() => import('@renderer/pages/settings/ToolsSettings/templates'));
const AppearanceSettings = React.lazy(() => import('@renderer/pages/settings/AppearanceSettings'));
const ModeSettings = React.lazy(() => import('@renderer/pages/settings/ModeSettings'));
const SystemSettings = React.lazy(() => import('@renderer/pages/settings/SystemSettings'));
const HelpSettings = React.lazy(() => import('@renderer/pages/settings/HelpSettings'));
const UserSettings = React.lazy(() => import('@renderer/pages/settings/UserSettings'));
const WebuiSettings = React.lazy(() => import('@renderer/pages/settings/WebuiSettings'));
const PetSettings = React.lazy(() => import('@renderer/pages/settings/PetSettings'));
const ArchivedSettings = React.lazy(() => import('@renderer/pages/settings/ArchivedSettings'));
const ExtensionSettingsPage = React.lazy(() => import('@renderer/pages/settings/ExtensionSettingsPage'));
const LoginPage = React.lazy(() => import('@renderer/pages/login'));
const ScheduledTasksPage = React.lazy(() => import('@renderer/pages/cron/ScheduledTasksPage'));
const TaskDetailPage = React.lazy(() => import('@renderer/pages/cron/ScheduledTasksPage/TaskDetailPage'));
const TeamIndex = React.lazy(() => import('@renderer/pages/team'));
const ZoteroLibrary = React.lazy(() => import('@renderer/pages/zotero'));
const ScientificDataStudio = React.lazy(() => import('@renderer/pages/visualization'));

const withRouteFallback = (Component: React.LazyExoticComponent<React.ComponentType>) => (
  <Suspense fallback={<AppLoader />}>
    <Component />
  </Suspense>
);

/**
 * Legacy `/settings/capabilities?tab=tools` deep links now map to the standalone
 * Tools page; everything else (skills tab or no tab) lands on the Skills page.
 */
const CapabilitiesRedirect: React.FC = () => {
  const { search } = useLocation();
  const tab = new URLSearchParams(search).get('tab');
  return <Navigate to={tab === 'tools' ? '/settings/tools' : '/settings/skills'} replace />;
};

const ProtectedLayout: React.FC<{ layout: React.ReactElement }> = ({ layout }) => {
  const { status, user } = useAuth();
  // Mounted once for every authenticated route: the loop warning has to reach
  // the user even when they are looking at a THIRD conversation, which is the
  // whole reason it is a broadcast rather than an in-conversation banner.
  useCrossSessionRateLimitNotice(user?.id);

  if (status === 'checking') {
    return <AppLoader />;
  }

  if (status !== 'authenticated') {
    return <Navigate to='/login' replace />;
  }

  return React.cloneElement(layout);
};

const PanelRoute: React.FC<{ layout: React.ReactElement }> = ({ layout }) => {
  const { status } = useAuth();

  return (
    <HashRouter>
      <DocumentTitle />
      <Routes>
        <Route
          path='/login'
          element={
            status === 'authenticated' ? <Navigate to={DEFAULT_LANDING_PATH} replace /> : withRouteFallback(LoginPage)
          }
        />
        <Route element={<ProtectedLayout layout={layout} />}>
          <Route
            index
            element={<Navigate to={needsGettingStarted() ? '/getting-started' : DEFAULT_LANDING_PATH} replace />}
          />
          <Route path='/getting-started' element={withRouteFallback(GettingStarted)} />
          <Route path={ROUTE_PATHS.home} element={<Navigate to={DEFAULT_LANDING_PATH} replace />} />
          <Route path={ROUTE_PATHS.projects} element={<ProjectsRedirect />} />
          <Route path={ROUTE_PATHS.projectDetail} element={withRouteFallback(ProjectDetail)} />
          <Route path={ROUTE_PATHS.research} element={withRouteFallback(ResearchPage)} />
          <Route path={ROUTE_PATHS.teaching} element={withRouteFallback(TeachingPage)} />
          <Route path={ROUTE_PATHS.writing} element={withRouteFallback(WritingWorkspace)} />
          <Route path={ROUTE_PATHS.review} element={withRouteFallback(ReviewWorkspace)} />
          <Route path={ROUTE_PATHS.latex} element={withRouteFallback(LatexStudio)} />
          <Route path={ROUTE_PATHS.presentation} element={withRouteFallback(PresentationStudio)} />
          <Route path='/figure' element={<Navigate to={ROUTE_PATHS.scientificData} replace />} />
          <Route path='/guid' element={withRouteFallback(Guid)} />
          <Route path={ROUTE_PATHS.references} element={withRouteFallback(ZoteroLibrary)} />
          <Route path={ROUTE_PATHS.scientificData} element={withRouteFallback(ScientificDataStudio)} />
          <Route path='/conversation/:id' element={withRouteFallback(Conversation)} />
          <Route
            path={ROUTE_PATHS.teams}
            element={TEAM_MODE_ENABLED ? withRouteFallback(TeamIndex) : <Navigate to='/guid' replace />}
          />
          <Route
            path={ROUTE_PATHS.teamDetail}
            element={TEAM_MODE_ENABLED ? withRouteFallback(TeamIndex) : <Navigate to='/guid' replace />}
          />
          <Route path='/settings/model' element={withRouteFallback(ModeSettings)} />
          <Route path={ROUTE_PATHS.assistants} element={withRouteFallback(AssistantSettings)} />
          {/* Assistants moved out of Settings to a top-level entry; keep a redirect
              so old deep links / back-nav still land on the new page. */}
          <Route path='/settings/assistants' element={<Navigate to='/assistants' replace />} />
          <Route path='/settings/agent' element={withRouteFallback(AgentSettings)} />
          <Route path='/settings/agent/:id/repair' element={withRouteFallback(AgentRepairPage)} />
          {/* Skills and Tools are top-level settings entries. */}
          <Route path='/settings/skills' element={withRouteFallback(SkillsSettings)} />
          <Route path='/settings/skills/import-history' element={withRouteFallback(SkillsSettings)} />
          <Route path='/settings/skills/detail/:skillName' element={withRouteFallback(SkillDetailPage)} />
          <Route path='/settings/tools' element={withRouteFallback(ToolsSettings)} />
          <Route path='/settings/templates' element={withRouteFallback(TemplateSettings)} />
          {/* Legacy routes — the previous combined "Capabilities" page is now two pages. */}
          <Route path='/settings/capabilities' element={<CapabilitiesRedirect />} />
          <Route
            path='/settings/capabilities/skills/import-history'
            element={<Navigate to='/settings/skills/import-history' replace />}
          />
          <Route path='/settings/skills-hub' element={<Navigate to='/settings/skills' replace />} />
          <Route path='/settings/appearance' element={withRouteFallback(AppearanceSettings)} />
          <Route path='/settings/display' element={<Navigate to='/settings/appearance' replace />} />
          <Route path='/settings/webui' element={withRouteFallback(WebuiSettings)} />
          <Route path='/settings/pet' element={withRouteFallback(PetSettings)} />
          <Route path='/settings/archived' element={withRouteFallback(ArchivedSettings)} />
          <Route path='/settings/system' element={withRouteFallback(SystemSettings)} />
          <Route path='/settings/user' element={withRouteFallback(UserSettings)} />
          <Route path='/settings/help' element={withRouteFallback(HelpSettings)} />
          <Route path='/settings/help/:articleId' element={withRouteFallback(HelpSettings)} />
          <Route path='/settings/about' element={withRouteFallback(SystemSettings)} />
          <Route path='/settings/ext/:tabId' element={withRouteFallback(ExtensionSettingsPage)} />
          <Route path={ROUTE_PATHS.settings} element={<Navigate to='/settings/agent' replace />} />
          <Route path={ROUTE_PATHS.automation} element={withRouteFallback(ScheduledTasksPage)} />
          <Route path='/scheduled/:job_id' element={withRouteFallback(TaskDetailPage)} />
        </Route>
        <Route
          path='*'
          element={<Navigate to={status === 'authenticated' ? DEFAULT_LANDING_PATH : '/login'} replace />}
        />
      </Routes>
    </HashRouter>
  );
};

export default PanelRoute;
