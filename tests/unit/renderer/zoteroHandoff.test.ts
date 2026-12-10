/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getZoteroPdf } from '@renderer/services/zotero';
import { uploadFileViaHttp } from '@renderer/services/FileService';
import { safePdfFileName, uploadEvidencePdfs } from '@renderer/pages/zotero/AskPanel/handoff';
import type { SourceEvidence } from '@renderer/pages/zotero/AskPanel/prompt';

vi.mock('@renderer/services/zotero', () => ({ getZoteroPdf: vi.fn() }));
vi.mock('@renderer/services/FileService', () => ({ uploadFileViaHttp: vi.fn() }));

const getPdf = vi.mocked(getZoteroPdf);
const upload = vi.mocked(uploadFileViaHttp);

const PDF = new Blob(['%PDF-1.7'], { type: 'application/pdf' });

const source = (key: string, attachmentKey: string | null): SourceEvidence => ({
  reference: {
    key,
    itemType: 'journalArticle',
    title: `Paper ${key}`,
    creators: ['Doe, Jane'],
    year: '2021',
    publicationTitle: 'Journal',
    doi: null,
    url: null,
    abstractNote: null,
  },
  attachmentKey,
  version: 3,
  passages: [],
  state: 'matched',
});

describe('safePdfFileName', () => {
  it('removes Windows-invalid characters and keeps a stable paper key', () => {
    expect(safePdfFileName('A/B: C?', 'ABCD1234')).toBe('A B C-ABCD1234.pdf');
  });

  it('falls back to a generic name when the title is empty', () => {
    expect(safePdfFileName('   ', 'ABCD1234')).toBe('paper-ABCD1234.pdf');
  });

  it('caps long titles before adding the key and extension', () => {
    const name = safePdfFileName('x'.repeat(200), 'ABCD1234');

    expect(name.length).toBeLessThan(100);
    expect(name.endsWith('-ABCD1234.pdf')).toBe(true);
  });
});

describe('uploadEvidencePdfs', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getPdf.mockResolvedValue(PDF);
    upload.mockResolvedValue('/uploads/paper.pdf');
  });

  it('uploads each attachment-backed paper and returns upload references', async () => {
    const refs = await uploadEvidencePdfs([
      source('ABCD1234', 'PDF12345'),
      source('EFGH5678', 'PDF67890'),
      source('IJKL9012', null),
    ]);

    expect(getPdf).toHaveBeenCalledTimes(2);
    expect(refs).toEqual([
      { kind: 'upload', path: '/uploads/paper.pdf' },
      { kind: 'upload', path: '/uploads/paper.pdf' },
    ]);
  });

  it('continues with the remaining PDFs when one attachment cannot be read', async () => {
    getPdf.mockRejectedValueOnce(new Error('Zotero is offline')).mockResolvedValueOnce(PDF);

    const refs = await uploadEvidencePdfs([source('ABCD1234', 'PDF12345'), source('EFGH5678', 'PDF67890')]);

    expect(refs).toEqual([{ kind: 'upload', path: '/uploads/paper.pdf' }]);
  });

  it('returns no references when the papers have no attachments', async () => {
    const refs = await uploadEvidencePdfs([source('ABCD1234', null)]);

    expect(refs).toEqual([]);
    expect(getPdf).not.toHaveBeenCalled();
  });
});
