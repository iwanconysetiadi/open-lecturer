import { z } from 'zod';

export const libraryCitationSchema = z
  .object({
    itemKey: z.string().regex(/^[A-Z0-9]{8}$/u),
    attachmentKey: z.string().regex(/^[A-Z0-9]{8}$/u),
    version: z.number().int().nonnegative().nullable(),
    contentHash: z.string().regex(/^[a-f0-9]{64}$/u),
    start: z.number().int().nonnegative(),
    end: z.number().int().positive(),
    quote: z.string().min(1).max(1600),
  })
  .strict();

export const comparisonSubmissionSchema = z
  .object({
    runId: z.string().uuid(),
    cells: z
      .array(
        z
          .object({
            itemKey: z.string().regex(/^[A-Z0-9]{8}$/u),
            questionIndex: z.number().int().min(0).max(5),
            status: z.enum(['supported', 'conflicting', 'not_reported', 'insufficient']),
            answer: z.string().max(1200),
            citations: z.array(libraryCitationSchema).max(4),
          })
          .strict()
      )
      .min(1)
      .max(48),
  })
  .strict();

export type LibraryCitation = z.infer<typeof libraryCitationSchema>;
export type ComparisonSubmission = z.infer<typeof comparisonSubmissionSchema>;
export type ComparisonCellAnswer = ComparisonSubmission['cells'][number];

/** Validate literal provenance; a matching passage does not establish semantic correctness. */
export function citationMatchesText(
  citation: LibraryCitation,
  text: string,
  hash: string,
  version: number | null
): boolean {
  return (
    citation.contentHash === hash &&
    citation.version === version &&
    citation.end > citation.start &&
    citation.end <= text.length &&
    text.slice(citation.start, citation.end) === citation.quote
  );
}

/** Reject unsupported populated cells and repeated cell coordinates. */
export function validateComparisonCells(submission: ComparisonSubmission): void {
  const seen = new Set<string>();
  for (const cell of submission.cells) {
    const coordinate = `${cell.itemKey}:${cell.questionIndex}`;
    if (seen.has(coordinate)) throw new Error('Duplicate comparison cell.');
    seen.add(coordinate);
    if (cell.citations.some((citation) => citation.itemKey !== cell.itemKey))
      throw new Error('Citation belongs to another paper.');
    if (
      (cell.status === 'supported' || cell.status === 'conflicting') &&
      (!cell.answer.trim() || !cell.citations.length)
    ) {
      throw new Error('A supported answer requires exact source citations.');
    }
    if (cell.status === 'conflicting' && cell.citations.length < 2)
      throw new Error('Conflicting evidence requires at least two citations.');
  }
}
