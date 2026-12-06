import { z } from 'zod';
import type { TMessage } from '@/common/chat/chatLib';
import {
  citationMatchesText,
  comparisonSubmissionSchema,
  libraryCitationSchema,
  validateComparisonCells,
  type ComparisonCellAnswer,
  type ComparisonSubmission,
  type LibraryCitation,
} from '@/common/types/agent/libraryEvidence';
import { getZoteroAttachments, getZoteroFulltext, type ZoteroReference } from '@renderer/services/zotero';

export type Passage = { quote: string; start: number; end: number; score: number; citation?: LibraryCitation };
export type PaperText = {
  reference: ZoteroReference;
  attachmentKey: string | null;
  attachmentVersion: number | null;
  content: string;
  failed?: boolean;
};
export type CellEvidence = PaperText & { passages: Passage[]; answer?: ComparisonCellAnswer; stale?: boolean };

const CACHE_KEY = 'references.comparison.table.v1';
const key = z.string().regex(/^[A-Z0-9]{8}$/u);
const snapshotSchema = z.object({
  runId: z.string().uuid(),
  questions: z.array(z.string().min(1).max(2000)).min(1).max(6),
  rows: z
    .array(
      z
        .array(
          z.object({
            reference: z.object({
              key,
              title: z.string().max(5000),
              itemType: z.string().max(100),
              creators: z.array(z.string().max(1000)).max(100),
              year: z.string().max(100).nullable().optional(),
              publicationTitle: z.string().max(2000).nullable().optional(),
              doi: z.string().max(2000).nullable().optional(),
            }),
            attachmentKey: key.nullable(),
            attachmentVersion: z.number().int().nonnegative().nullable(),
            passages: z
              .array(
                z.object({
                  quote: z.string().max(1600),
                  start: z.number().int().nonnegative(),
                  end: z.number().int().nonnegative(),
                  score: z.number(),
                  citation: libraryCitationSchema.optional(),
                })
              )
              .max(4),
            answer: comparisonSubmissionSchema.shape.cells.element.optional(),
            failed: z.boolean().optional(),
          })
        )
        .min(1)
        .max(6)
    )
    .min(1)
    .max(8),
  conversationId: z.string().nullable(),
  verified: z.array(z.string()).max(48),
});
export type ComparisonSnapshot = {
  runId: string;
  questions: string[];
  rows: Array<Array<Omit<CellEvidence, 'content' | 'stale'>>>;
  conversationId: string | null;
  verified: string[];
};

/** Store table answers and quoted evidence only; never persist complete attachment text. */
export function saveComparisonSnapshot(snapshot: {
  runId: string;
  questions: string[];
  rows: CellEvidence[][];
  conversationId: string | null;
  verified: string[];
}): void {
  const rows = snapshot.rows.map((row) =>
    row.map(({ content: _content, stale: _stale, reference, ...cell }) => ({
      ...cell,
      reference: {
        key: reference.key,
        title: reference.title,
        itemType: reference.itemType,
        creators: reference.creators,
        year: reference.year,
        publicationTitle: reference.publicationTitle,
        doi: reference.doi,
      },
    }))
  );
  try {
    const value = JSON.stringify({ ...snapshot, rows });
    if (value.length <= 1_000_000) localStorage.setItem(CACHE_KEY, value);
  } catch (error) {
    console.warn('Could not save References comparison:', error);
  }
}

export function loadComparisonSnapshot(): ComparisonSnapshot | null {
  try {
    const value = localStorage.getItem(CACHE_KEY);
    if (!value || value.length > 1_000_000) return null;
    const parsed = snapshotSchema.safeParse(JSON.parse(value));
    if (!parsed.success || parsed.data.rows.some((row) => row.length !== parsed.data.questions.length)) return null;
    return parsed.data as ComparisonSnapshot;
  } catch {
    return null;
  }
}

function decodeToolOutput(value: unknown, depth = 0): ComparisonSubmission | null {
  if (depth > 5) return null;
  if (typeof value === 'string') {
    if (value.length > 600_000) return null;
    try {
      return decodeToolOutput(JSON.parse(value), depth + 1);
    } catch {
      return null;
    }
  }
  if (Array.isArray(value)) {
    for (const entry of value) {
      const found = decodeToolOutput(entry, depth + 1);
      if (found) return found;
    }
    return null;
  }
  if (!value || typeof value !== 'object') return null;
  const record = value as Record<string, unknown>;
  if (record.isError === true) return null;
  if (record.schema === 'references-comparison/v1') {
    const parsed = comparisonSubmissionSchema.safeParse({ runId: record.runId, cells: record.cells });
    if (parsed.success) return parsed.data;
  }
  for (const field of ['structuredContent', 'content', 'text', 'result', 'output']) {
    const found = decodeToolOutput(record[field], depth + 1);
    if (found) return found;
  }
  return null;
}

/** Accept only completed comparison-tool outputs from this conversation and run. */
export function findSubmittedComparison(messages: TMessage[], runId: string): ComparisonSubmission | null {
  for (const message of messages.toReversed()) {
    let output: unknown;
    if (
      message.type === 'tool_call' &&
      message.content.status === 'completed' &&
      message.content.name.endsWith('library_submit_comparison')
    ) {
      output = message.content.output;
    } else if (
      message.type === 'acp_tool_call' &&
      message.content.update.status === 'completed' &&
      /library_submit_comparison/u.test(message.content.update.title)
    ) {
      output = message.content.update.rawOutput ?? message.content.update.raw_output ?? message.content.update.content;
    } else continue;
    const found = decodeToolOutput(output);
    if (found?.runId === runId) return found;
  }
  return null;
}

async function freshPaper(paper: PaperText) {
  if (!paper.attachmentKey) return { content: '', version: null, hash: '' };
  const attachments = await getZoteroAttachments(paper.reference.key);
  const attachment = attachments.find((item) => item.key === paper.attachmentKey);
  if (!attachment) throw new Error('Source attachment was removed.');
  const fulltext = await getZoteroFulltext(attachment.key);
  const content = fulltext?.content ?? '';
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(content));
  const hash = Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');
  return { content, version: attachment.version ?? null, hash };
}

/** Recheck source ownership, versions and literal quotes before displaying model answers as current. */
export async function applySubmittedComparison(
  rows: CellEvidence[][],
  submission: ComparisonSubmission,
  questions: string[],
  locked: Set<string>
): Promise<CellEvidence[][]> {
  validateComparisonCells(submission);
  const coordinates = new Map(rows.map((row) => [row[0].reference.key, row]));
  const cells = new Map(submission.cells.map((cell) => [`${cell.itemKey}:${cell.questionIndex}`, cell]));
  if (submission.cells.length !== rows.length * questions.length)
    throw new Error('Comparison result must include every requested cell.');
  for (const cell of submission.cells) {
    if (!coordinates.has(cell.itemKey) || cell.questionIndex >= questions.length)
      throw new Error('Comparison result does not match selected sources or questions.');
  }
  return Promise.all(
    rows.map(async (row) => {
      const fresh = await freshPaper(row[0]);
      if (fresh.version !== row[0].attachmentVersion)
        throw new Error('Source version changed. Refresh the comparison evidence.');
      return row.map((cell, questionIndex) => {
        if (!cell.stale && locked.has(`${cell.reference.key}:${questionIndex}`)) return cell;
        const answer = cells.get(`${cell.reference.key}:${questionIndex}`)!;
        for (const citation of answer.citations) {
          if (
            citation.attachmentKey !== cell.attachmentKey ||
            !citationMatchesText(citation, fresh.content, fresh.hash, fresh.version)
          ) {
            throw new Error('Citation no longer matches the current source.');
          }
        }
        return {
          ...cell,
          content: fresh.content,
          stale: false,
          answer,
          passages: answer.citations.map((citation) => ({
            quote: citation.quote,
            start: citation.start,
            end: citation.end,
            score: 0,
            citation,
          })),
        };
      });
    })
  );
}

/** Mark restored or changed evidence stale until its attachment has been revalidated locally. */
export async function refreshComparisonSources(rows: CellEvidence[][]): Promise<CellEvidence[][]> {
  return Promise.all(
    rows.map(async (row) => {
      try {
        const fresh = await freshPaper(row[0]);
        return row.map((cell) => ({
          ...cell,
          content: fresh.content,
          stale:
            fresh.version !== cell.attachmentVersion ||
            cell.passages.some((passage) =>
              passage.citation
                ? !citationMatchesText(passage.citation, fresh.content, fresh.hash, fresh.version)
                : fresh.content.slice(passage.start, passage.end) !== passage.quote
            ),
        }));
      } catch {
        return row.map((cell) => ({ ...cell, stale: true }));
      }
    })
  );
}
