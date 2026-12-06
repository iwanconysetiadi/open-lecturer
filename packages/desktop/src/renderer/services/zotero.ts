import { httpRequest } from '@/common/adapter/httpBridge';

export interface ZoteroStatus {
  connected: boolean;
  apiVersion?: string | null;
}

export interface ZoteroCollection {
  key: string;
  name: string;
  parentCollection?: string | null;
}

export interface ZoteroReference {
  key: string;
  itemType: string;
  title: string;
  creators: string[];
  year?: string | null;
  publicationTitle?: string | null;
  doi?: string | null;
  url?: string | null;
  abstractNote?: string | null;
}

export interface ZoteroReferencePage {
  items: ZoteroReference[];
  /** Total matching items reported by Zotero; null when the header is absent. */
  total: number | null;
  start: number;
  limit: number;
  /** 'zotero' for a live page, 'cache' when served from the last successful fetch. */
  source?: 'zotero' | 'cache';
  /** Epoch milliseconds when the served page was fetched. */
  builtAt?: number;
}

export const getZoteroStatus = () => httpRequest<ZoteroStatus>('GET', '/api/zotero/status');

export const getZoteroCollections = () => httpRequest<ZoteroCollection[]>('GET', '/api/zotero/collections');

export function getZoteroReferences(options: {
  query?: string;
  collectionKey?: string;
  start?: number;
  limit?: number;
}) {
  const params = new URLSearchParams();
  if (options.query?.trim()) params.set('q', options.query.trim());
  if (options.collectionKey) params.set('collectionKey', options.collectionKey);
  if (typeof options.start === 'number') params.set('start', String(options.start));
  if (typeof options.limit === 'number') params.set('limit', String(options.limit));
  return httpRequest<ZoteroReferencePage>('GET', `/api/zotero/references?${params.toString()}`);
}

export function getZoteroBibtex(key: string) {
  return httpRequest<string>('GET', `/api/zotero/references/${encodeURIComponent(key)}/bibtex`);
}

export type ZoteroAttachment = {
  key: string;
  title: string;
  contentType?: string | null;
  filename?: string | null;
  /** Local object version; changes when the attachment is replaced. */
  version?: number | null;
};

export type ZoteroFulltext = {
  content: string;
  indexedPages?: number | null;
  totalPages?: number | null;
  indexedChars?: number | null;
  totalChars?: number | null;
};

export const getZoteroAttachments = (itemKey: string) =>
  httpRequest<ZoteroAttachment[]>('GET', `/api/zotero/items/${encodeURIComponent(itemKey)}/attachments`);

/** `null` means Zotero indexed no text for this attachment (for example a scanned PDF). */
export const getZoteroFulltext = (attachmentKey: string) =>
  httpRequest<ZoteroFulltext | null>('GET', `/api/zotero/items/${encodeURIComponent(attachmentKey)}/fulltext`);
