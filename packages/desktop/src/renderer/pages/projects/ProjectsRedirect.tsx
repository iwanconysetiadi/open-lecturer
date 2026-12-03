import React from 'react';
import { Navigate } from 'react-router-dom';
import { ROUTE_PATHS } from '@renderer/config';
import AppLoader from '@renderer/components/layout/AppLoader';
import { useSidebarProjects } from '@renderer/hooks/workspace/useSidebarProjects';
import { getSelectedStudioProjectId } from '@renderer/pages/visualization/studioPersistence';

/**
 * The standalone Projects directory was removed. `/projects` resolves to the
 * active project, falling back to the first available project and finally Home.
 */
const ProjectsRedirect: React.FC = () => {
  const { projects, isLoading } = useSidebarProjects();
  const selectedProjectId = getSelectedStudioProjectId();

  if (isLoading) return <AppLoader />;

  const activeProjectId =
    selectedProjectId && projects.some((project) => project.projectId === selectedProjectId)
      ? selectedProjectId
      : projects[0]?.projectId;

  return <Navigate to={activeProjectId ? `/projects/${activeProjectId}` : ROUTE_PATHS.home} replace />;
};

export default ProjectsRedirect;
