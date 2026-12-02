export type ReviewSeverity = 'info' | 'warning' | 'error';
export type ReviewStatus = 'open' | 'resolved';

export type ReviewFinding = {
  id: string;
  sourceId: string;
  location: string;
  severity: ReviewSeverity;
  evidence: string;
  suggestion: string;
  status: ReviewStatus;
  createdAt: number;
};

const KEY_PREFIX = 'review-findings-v1:';

function storage(): Storage | null {
  return typeof localStorage === 'undefined' ? null : localStorage;
}

function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `finding-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function reviewStorageKey(projectId: string | null): string {
  return `${KEY_PREFIX}${projectId ?? 'global'}`;
}

export function loadFindings(projectId: string | null): ReviewFinding[] {
  const raw = storage()?.getItem(reviewStorageKey(projectId));
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as ReviewFinding[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveFindings(projectId: string | null, findings: ReviewFinding[]): void {
  try {
    storage()?.setItem(reviewStorageKey(projectId), JSON.stringify(findings));
  } catch {
    // Quota exceeded or storage unavailable; the page still works in memory.
  }
}

export function createFinding(sourceId: string): ReviewFinding {
  return {
    id: newId(),
    sourceId,
    location: '',
    severity: 'warning',
    evidence: '',
    suggestion: '',
    status: 'open',
    createdAt: Date.now(),
  };
}
