import { httpRequest } from '@/common/adapter/httpBridge';

export type CitationLocation = {
  /** Workspace-relative path with forward slashes. */
  file: string;
  /** 1-based line number. */
  line: number;
};

export type ProjectCitations = {
  projectId: string;
  filesScanned: number;
  bibFiles: string[];
  keys: Record<string, CitationLocation[]>;
  /** Cited keys with no matching `.bib` entry. */
  missing: string[];
  /** `.bib` entries that no source cites. */
  unused: string[];
};

export const getProjectCitations = (projectId: string) =>
  httpRequest<ProjectCitations>('GET', `/api/projects/${encodeURIComponent(projectId)}/citations`);
