import { createHash } from 'node:crypto';
import { z } from 'zod';
import { findPassages } from '@/common/utils/textRetrieval';

export const zoteroItemSchema = z
  .object({
    key: z.string(),
    version: z.number().optional(),
    data: z
      .object({
        itemType: z.string().optional(),
        title: z.string().optional(),
        creators: z
          .array(
            z.object({ name: z.string().optional(), firstName: z.string().optional(), lastName: z.string().optional() })
          )
          .optional(),
        date: z.string().optional(),
        publicationTitle: z.string().optional(),
        DOI: z.string().optional(),
        url: z.string().optional(),
        abstractNote: z.string().optional(),
        parentItem: z.string().optional(),
        contentType: z.string().optional(),
        version: z.number().optional(),
      })
      .passthrough(),
  })
  .passthrough();

export type ZoteroResearchItem = z.infer<typeof zoteroItemSchema>;
export type ZoteroReader = (path: string, params?: Record<string, string>) => Promise<Response>;
export type SelectedResearchItems = { items: ZoteroResearchItem[]; missing: string[] };

/**
 * Resolve an explicit paper scope without trusting a list page that may not
 * contain the selected keys. Duplicate keys are collapsed and unavailable
 * items are reported so the caller can disclose a partial scope.
 */
export async function readResearchItems(request: ZoteroReader, keys: string[]): Promise<SelectedResearchItems> {
  const unique = [...new Set(keys)];
  const resolved = await Promise.all(
    unique.map(async (key) => {
      const response = await request(`users/0/items/${encodeURIComponent(key)}`, { format: 'json' });
      if (!response.ok) return null;
      const parsed = zoteroItemSchema.safeParse(await response.json());
      return parsed.success ? parsed.data : null;
    })
  );
  return {
    items: resolved.filter((item): item is ZoteroResearchItem => item !== null),
    missing: unique.filter((_, index) => resolved[index] === null),
  };
}

export function summarizeResearchItem(item: ZoteroResearchItem) {
  return {
    key: item.key,
    title: item.data.title ?? '',
    itemType: item.data.itemType ?? 'item',
    creators:
      item.data.creators?.map(
        (creator) => creator.name || [creator.firstName, creator.lastName].filter(Boolean).join(' ')
      ) ?? [],
    date: item.data.date ?? null,
    journal: item.data.publicationTitle ?? null,
    doi: item.data.DOI ?? null,
    abstract: item.data.abstractNote?.slice(0, 6000) ?? null,
  };
}

export async function readResearchJson(
  request: ZoteroReader,
  path: string,
  params?: Record<string, string>
): Promise<unknown> {
  const response = await request(path, { format: 'json', ...params });
  if (!response.ok) throw new Error(`Zotero returned HTTP ${response.status}.`);
  return response.json();
}

/** Read a fresh attachment snapshot, checking that it belongs to the requested bibliographic item. */
export async function readAttachmentSnapshot(request: ZoteroReader, itemKey: string, attachmentKey?: string) {
  const children = z
    .array(zoteroItemSchema)
    .parse(await readResearchJson(request, `users/0/items/${encodeURIComponent(itemKey)}/children`));
  const attachments = children.filter((item) => item.data.itemType === 'attachment');
  const attachment = attachmentKey
    ? attachments.find((item) => item.key === attachmentKey)
    : (attachments.find((item) => item.data.contentType?.toLowerCase().includes('pdf')) ?? attachments[0]);
  if (!attachment)
    throw new Error(
      attachmentKey
        ? 'Attachment does not belong to this paper or was removed.'
        : 'No attachment is available for this paper.'
    );
  const response = await request(`users/0/items/${encodeURIComponent(attachment.key)}/fulltext`, { format: 'json' });
  if (response.status === 404)
    return {
      itemKey,
      attachmentKey: attachment.key,
      version: attachment.version ?? attachment.data.version ?? null,
      content: '',
      contentHash: createHash('sha256').update('').digest('hex'),
    };
  if (!response.ok) throw new Error(`Zotero returned HTTP ${response.status}.`);
  const data = z.object({ content: z.string().max(8_000_000) }).parse(await response.json());
  return {
    itemKey,
    attachmentKey: attachment.key,
    version: attachment.version ?? attachment.data.version ?? null,
    content: data.content,
    contentHash: createHash('sha256').update(data.content, 'utf8').digest('hex'),
  };
}

/** Rank exact sentence windows without rewriting source text or inferring PDF pages. */
export function searchSnapshot(content: string, query: string, limit: number) {
  return findPassages(content, query, {
    maxPassages: limit,
    maxChars: Math.max(limit, 1) * 1600,
    maxQuoteChars: 1600,
    contextSentences: 1,
  });
}
