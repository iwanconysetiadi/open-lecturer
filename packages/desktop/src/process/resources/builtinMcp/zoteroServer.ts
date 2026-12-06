import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { registerZoteroResearchTools } from './zoteroResearchTools';

const API_BASE = 'http://127.0.0.1:23119/api/';
const API_HEADERS = { 'Zotero-API-Version': '3' };

type ZoteroItem = {
  key?: string;
  data?: {
    itemType?: string;
    title?: string;
    creators?: Array<{ name?: string; firstName?: string; lastName?: string }>;
    date?: string;
    publicationTitle?: string;
    DOI?: string;
    url?: string;
    abstractNote?: string;
    [field: string]: unknown;
  };
};

function itemSummary(item: ZoteroItem) {
  const data = item.data ?? {};
  const creators = (data.creators ?? [])
    .map((creator) => creator.name || [creator.firstName, creator.lastName].filter(Boolean).join(' '))
    .filter(Boolean);
  return {
    key: item.key ?? '',
    itemType: data.itemType ?? 'item',
    title: data.title ?? 'Untitled',
    creators,
    date: data.date ?? null,
    publicationTitle: data.publicationTitle ?? null,
    DOI: data.DOI ?? null,
    url: data.url ?? null,
    abstractNote: data.abstractNote ?? null,
  };
}

async function zoteroRequest(path: string, params: Record<string, string> = {}): Promise<Response> {
  const url = new URL(path, API_BASE);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  return fetch(url, { headers: API_HEADERS, signal: AbortSignal.timeout(5000) });
}

async function zoteroJson(path: string, params: Record<string, string> = {}): Promise<unknown> {
  const response = await zoteroRequest(path, params);
  if (!response.ok) {
    throw new Error(`Zotero returned HTTP ${response.status}. Check that Zotero is open and its local API is enabled.`);
  }
  return response.json();
}

function toolError(error: unknown) {
  const networkFailure =
    error instanceof TypeError ||
    (error instanceof Error && /ECONNREFUSED|ENOTFOUND|fetch failed/i.test(error.message));
  const message =
    error instanceof Error && error.name === 'TimeoutError'
      ? 'Zotero did not respond within 5 seconds. Open Zotero and enable its local API in Settings → Advanced.'
      : networkFailure
        ? 'Could not connect to Zotero at 127.0.0.1:23119. Open Zotero and enable its local API in Settings → Advanced.'
        : error instanceof Error
          ? error.message
          : 'Could not connect to the Zotero local API. Open Zotero and enable its local API in Settings → Advanced.';
  return {
    content: [{ type: 'text' as const, text: message }],
    isError: true,
  };
}

function jsonResult(value: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(value, null, 2) }] };
}

async function main() {
  const server = new McpServer({ name: 'open-lecturer-zotero', version: '1.0.0' });
  registerZoteroResearchTools(server, zoteroRequest);

  server.tool(
    'zotero_status',
    'Check whether the local Zotero desktop API is reachable. Call this before searching if connection status is uncertain.',
    {},
    async () => {
      try {
        const response = await zoteroRequest('users/0/items/top', { format: 'json', limit: '1' });
        if (!response.ok) throw new Error(`Zotero returned HTTP ${response.status}.`);
        return jsonResult({ connected: true, apiVersion: response.headers.get('Zotero-API-Version') });
      } catch (error) {
        return toolError(error);
      }
    }
  );

  server.tool(
    'zotero_list_collections',
    'List collections in the connected Zotero library, including collection keys for scoped searches.',
    {},
    async () => {
      try {
        const result = await zoteroJson('users/0/collections', { format: 'json', limit: '100' });
        if (!Array.isArray(result)) throw new Error('Zotero returned an unexpected collections response.');
        return jsonResult(
          result.map((item) => ({
            key: item.key,
            name: item.data?.name,
            parentCollection: item.data?.parentCollection ?? null,
          }))
        );
      } catch (error) {
        return toolError(error);
      }
    }
  );

  server.tool(
    'zotero_search_references',
    'Search the connected Zotero library by title, creator, tag, or other Zotero fields. Returns verified item keys and bibliographic metadata; optionally restrict to a collection key.',
    {
      query: z.string().optional().describe('Search phrase. Leave empty to list recent items.'),
      collection_key: z.string().optional().describe('Optional Zotero collection key from zotero_list_collections.'),
      limit: z.number().int().min(1).max(100).optional().describe('Maximum items to return; defaults to 25.'),
      start: z.number().int().min(0).optional().describe('Result offset for continuing a metadata search.'),
    },
    async ({ query, collection_key, limit, start }) => {
      try {
        const path = collection_key
          ? `users/0/collections/${encodeURIComponent(collection_key)}/items`
          : 'users/0/items/top';
        const result = await zoteroJson(path, {
          format: 'json',
          limit: String(limit ?? 25),
          start: String(start ?? 0),
          itemType: '-attachment',
          ...(query?.trim() ? { q: query.trim() } : {}),
        });
        if (!Array.isArray(result)) throw new Error('Zotero returned an unexpected search response.');
        return jsonResult(result.map(itemSummary));
      } catch (error) {
        return toolError(error);
      }
    }
  );

  server.tool(
    'zotero_get_reference',
    'Read complete bibliographic metadata for one Zotero item using its verified item key.',
    { item_key: z.string().min(1).describe('Zotero item key returned by a search.') },
    async ({ item_key }) => {
      try {
        const result = await zoteroJson(`users/0/items/${encodeURIComponent(item_key)}`, { format: 'json' });
        if (!result || typeof result !== 'object') throw new Error('Zotero returned an unexpected item response.');
        return jsonResult(itemSummary(result as ZoteroItem));
      } catch (error) {
        return toolError(error);
      }
    }
  );

  server.tool(
    'zotero_get_bibtex',
    'Export the exact BibTeX entry for a Zotero item. Preserve the returned citation key and fields; do not invent or rewrite them.',
    { item_key: z.string().min(1).describe('Zotero item key returned by a search.') },
    async ({ item_key }) => {
      try {
        const response = await zoteroRequest(`users/0/items/${encodeURIComponent(item_key)}`, { format: 'bibtex' });
        if (!response.ok) throw new Error(`Zotero returned HTTP ${response.status}.`);
        const bibtex = await response.text();
        if (!bibtex.trimStart().startsWith('@')) throw new Error('Zotero did not return a valid BibTeX entry.');
        return { content: [{ type: 'text' as const, text: bibtex }] };
      } catch (error) {
        return toolError(error);
      }
    }
  );

  server.tool(
    'zotero_list_attachments',
    'List file attachments for a Zotero item, including file name, content type, attachment key, and link mode. This reports attachment metadata only; it does not read PDF contents.',
    { item_key: z.string().min(1).describe('Parent Zotero item key returned by a search.') },
    async ({ item_key }) => {
      try {
        const result = await zoteroJson(`users/0/items/${encodeURIComponent(item_key)}/children`, { format: 'json' });
        if (!Array.isArray(result)) throw new Error('Zotero returned an unexpected attachments response.');
        return jsonResult(
          result
            .filter((item) => item.data?.itemType === 'attachment')
            .map((item) => ({
              key: item.key,
              fileName: item.data?.filename ?? item.data?.title ?? null,
              contentType: item.data?.contentType ?? null,
              linkMode: item.data?.linkMode ?? null,
            }))
        );
      } catch (error) {
        return toolError(error);
      }
    }
  );

  await server.connect(new StdioServerTransport());
}

main().catch((error: unknown) => {
  process.stderr.write(`[open-lecturer-zotero] ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
