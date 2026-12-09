import { httpBlobRequest, httpRequest } from '@/common/adapter/httpBridge';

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
  return httpRequest<ZoteroReferencePage | ZoteroReference[]>(
    'GET',
    `/api/zotero/references?${params.toString()}`
  ).then((response): ZoteroReferencePage => {
    // Older local core builds returned the page as a bare array. Accept that
    // shape during renderer/core upgrades so References remains usable.
    if (Array.isArray(response)) {
      return {
        items: response,
        total: null,
        start: options.start ?? 0,
        limit: options.limit ?? response.length,
      };
    }

    if (response && Array.isArray(response.items)) return response;
    throw new Error('Invalid Zotero references response');
  });
}

export function getZoteroBibtex(key: string) {
  return httpRequest<string>('GET', `/api/zotero/references/${encodeURIComponent(key)}/bibtex`);
}

export type ZoteroCreateCreator = {
  firstName?: string;
  lastName?: string;
  name?: string;
};

export type ZoteroCreateItemInput = {
  itemType?: string;
  title: string;
  creators?: ZoteroCreateCreator[];
  date?: string;
  publicationTitle?: string;
  doi?: string;
  url?: string;
  abstractNote?: string;
};

export type ZoteroCreateItemResult = {
  key?: string | null;
  duplicate: boolean;
};

/** Create one item through Zotero's connector API; duplicate DOI is reported, not re-created. */
export const createZoteroItem = (input: ZoteroCreateItemInput) =>
  httpRequest<ZoteroCreateItemResult>('POST', '/api/zotero/items', input);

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

export const getZoteroPdf = (attachmentKey: string) =>
  httpBlobRequest(`/api/zotero/items/${encodeURIComponent(attachmentKey)}/file`);
