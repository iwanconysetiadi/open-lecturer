import { uploadFileRef, type ChatFileRef } from '@/common/types/chatFile';
import { uploadFileViaHttp } from '@renderer/services/FileService';
import { getZoteroPdf } from '@renderer/services/zotero';
import type { SourceEvidence } from './prompt';

const INVALID_FILENAME_CHARS = /[<>:"/\\|?*]/gu;

/** Produce a Windows-safe, unique attachment name without exposing the Zotero path. */
export function safePdfFileName(title: string, key: string): string {
  const base = Array.from(title.normalize('NFKC'))
    .filter((char) => char.charCodeAt(0) >= 32)
    .join('')
    .replace(INVALID_FILENAME_CHARS, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
    .replace(/[. ]+$/u, '');
  const trimmed = base.length > 80 ? base.slice(0, 80).trim() : base;
  return `${trimmed || 'paper'}-${key}.pdf`;
}

/**
 * Upload the selected Zotero PDFs so Rita can inspect original pages, figures,
 * and tables. Individual failures are tolerated: the evidence bundle still
 * carries exact quotes, so the handoff can proceed without a PDF.
 */
export async function uploadEvidencePdfs(sources: SourceEvidence[]): Promise<ChatFileRef[]> {
  const targets = sources.filter((source): source is SourceEvidence & { attachmentKey: string } =>
    Boolean(source.attachmentKey)
  );
  const results = await Promise.allSettled(
    targets.map(async (source) => {
      const blob = await getZoteroPdf(source.attachmentKey);
      const file = new File([blob], safePdfFileName(source.reference.title, source.reference.key), {
        type: 'application/pdf',
      });
      const path = await uploadFileViaHttp(file, '');
      return uploadFileRef(path);
    })
  );
  results.forEach((result, index) => {
    if (result.status === 'rejected') {
      console.warn('Could not attach Zotero PDF for Rita:', targets[index]?.reference.key, result.reason);
    }
  });
  return results.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []));
}
