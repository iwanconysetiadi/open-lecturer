import type { TChatConversation } from '@/common/config/storage';
import type { ProjectDetailDto } from '@/common/types/project';
import type { PresentationDeck } from '@renderer/pages/presentation/deck';
import { loadFindings } from '@renderer/pages/review/reviewStore';
import { loadDocuments, wordCount } from '@renderer/pages/writing/documentStore';

export type ProjectKind = 'manuscript' | 'teaching' | 'research' | 'data' | 'presentation' | 'project';

export const PROJECT_KIND_LABEL: Record<ProjectKind, string> = {
  manuscript: 'workspace.home.projectKindManuscript',
  teaching: 'workspace.home.projectKindTeaching',
  research: 'workspace.home.projectKindResearch',
  data: 'workspace.home.projectKindData',
  presentation: 'workspace.home.projectKindPresentation',
  project: 'workspace.home.projectKindProject',
};

const PROJECT_KIND_RULES: Array<{ kind: ProjectKind; pattern: RegExp }> = [
  { kind: 'manuscript', pattern: /manuscript|paper|thesis|journal|draft|writing|chapter|bab/i },
  { kind: 'teaching', pattern: /teach|course|lecture|class|curriculum|syllabus|materi|ajar/i },
  {
    kind: 'research',
    pattern: /research|study|experiment|lab|proposal|method|sensor|fiber|optic|physics|riset|penelitian/i,
  },
  { kind: 'data', pattern: /data|dataset|analysis|statistic|plot|figure|analisis/i },
  { kind: 'presentation', pattern: /slide|presentation|deck|ppt|presentasi/i },
];

export function inferProjectKind(name: string, conversations: TChatConversation[]): ProjectKind {
  const haystack = [name, ...conversations.map((conversation) => conversation.name)].join(' ');
  return PROJECT_KIND_RULES.find((rule) => rule.pattern.test(haystack))?.kind ?? 'project';
}

export function latestConversation(conversations: TChatConversation[]): TChatConversation | undefined {
  return conversations.reduce<TChatConversation | undefined>(
    (current, conversation) => (!current || conversation.modified_at > current.modified_at ? conversation : current),
    undefined
  );
}

export function workspacePath(detail: ProjectDetailDto | undefined, projectWorkspace?: string | null): string {
  if (projectWorkspace) return projectWorkspace;
  return detail?.explorer.entries.find((entry) => entry.role === 'workspace')?.display_path ?? '';
}

export type ProjectArtifactKind = 'document' | 'presentation' | 'review';

export type ProjectArtifact = {
  id: string;
  kind: ProjectArtifactKind;
  title: string;
  updatedAt: number;
  wordCount?: number;
  slideCount?: number;
  findingCount?: number;
};

export type ProjectResourceCounts = {
  documents: number;
  slides: number;
  findings: number;
};

function storage(): Storage | null {
  return typeof localStorage === 'undefined' ? null : localStorage;
}

/** Read the persisted presentation deck without pulling the studio page into the project route. */
function loadPresentationDeck(projectId: string): PresentationDeck | null {
  try {
    const raw = storage()?.getItem(`presentation-deck-v2:${projectId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PresentationDeck> | null;
    if (!parsed || !Array.isArray(parsed.slides)) return null;
    return {
      title: typeof parsed.title === 'string' ? parsed.title : '',
      audience: typeof parsed.audience === 'string' ? parsed.audience : '',
      slides: parsed.slides,
    };
  } catch {
    return null;
  }
}

export function loadProjectArtifacts(projectId: string, untitled: string): ProjectArtifact[] {
  const artifacts: ProjectArtifact[] = [];

  for (const document of loadDocuments(projectId)) {
    artifacts.push({
      id: `document:${document.id}`,
      kind: 'document',
      title: document.title.trim() || untitled,
      updatedAt: document.updatedAt,
      wordCount: wordCount(document.markdown),
    });
  }

  const deck = loadPresentationDeck(projectId);
  if (deck && (deck.title.trim() || deck.slides.length > 1)) {
    artifacts.push({
      id: 'presentation:deck',
      kind: 'presentation',
      title: deck.title.trim() || untitled,
      updatedAt: 0,
      slideCount: deck.slides.length,
    });
  }

  const findings = loadFindings(projectId);
  if (findings.length > 0) {
    artifacts.push({
      id: 'review:findings',
      kind: 'review',
      title: untitled,
      updatedAt: Math.max(...findings.map((finding) => finding.createdAt)),
      findingCount: findings.length,
    });
  }

  return artifacts.toSorted((a, b) => b.updatedAt - a.updatedAt);
}

export function loadProjectResourceCounts(projectId: string): ProjectResourceCounts {
  const deck = loadPresentationDeck(projectId);
  return {
    documents: loadDocuments(projectId).length,
    slides: deck?.slides.length ?? 0,
    findings: loadFindings(projectId).length,
  };
}
