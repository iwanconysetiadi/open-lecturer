/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import type { ZoteroReference } from '@renderer/services/zotero';
import {
  answerLanguage,
  buildAskEvidencePrompt,
  buildAskSearchPrompt,
  buildRitaSynthesisPrompt,
  type SourceEvidence,
} from '@renderer/pages/zotero/AskPanel/prompt';
import { buildComparisonPrompt } from '@renderer/pages/zotero/ComparePanel/prompt';

const reference: ZoteroReference = {
  key: 'ABCD1234',
  itemType: 'journalArticle',
  title: 'Thermal comfort review',
  creators: ['Doe, Jane'],
  year: '2021',
  publicationTitle: 'Building Research',
  doi: '10.1000/example',
  url: null,
  abstractNote: 'A review of adaptive thermal comfort research.',
};

const source: SourceEvidence = {
  reference,
  attachmentKey: 'PDF12345',
  version: 7,
  state: 'matched',
  passages: [
    {
      quote: 'Adaptive thermal comfort depends on occupant expectations.',
      start: 120,
      end: 174,
      score: 2.5,
    },
  ],
};

describe('References prompt builders', () => {
  it('selects the answer language from the UI locale', () => {
    expect(answerLanguage('id-ID')).toBe('Bahasa Indonesia');
    expect(answerLanguage('en-US')).toBe('English');
    expect(answerLanguage(undefined)).toBe('English');
  });

  it('asks Cita to answer from supplied evidence without printing keys or offsets', () => {
    const prompt = buildAskEvidencePrompt({
      question: 'Bagaimana kenyamanan termal adaptif?',
      sources: [source],
      language: 'Bahasa Indonesia',
    });

    expect(prompt).toContain('Answer in Bahasa Indonesia.');
    expect(prompt).toContain('EVIDENCE [1] - Thermal comfort review');
    expect(prompt).toContain('CHARACTERS: 120-174');
    expect(prompt).toContain('Do not print item keys');
    expect(prompt).toContain('tidak didukung bukti yang diambil');
  });

  it('omits the evidence prompt when no passage was retrieved', () => {
    expect(
      buildAskEvidencePrompt({
        question: 'Question',
        sources: [{ ...source, passages: [], state: 'noMatch' }],
        language: 'English',
      })
    ).toBe('');
  });

  it('hands the evidence bundle to Rita without Zotero library access', () => {
    const prompt = buildRitaSynthesisPrompt({
      question: 'Bagaimana kenyamanan termal adaptif?',
      sources: [source],
      language: 'Bahasa Indonesia',
    });

    expect(prompt).toContain('You are Rita, the Research Reader.');
    expect(prompt).toContain('Do not use the Zotero library');
    expect(prompt).toContain('EVIDENCE [1] - Thermal comfort review');
    expect(prompt).toContain('Answer in Bahasa Indonesia.');
    expect(prompt).toContain('original PDFs');
  });

  it('omits the Rita prompt when no passage was retrieved', () => {
    expect(
      buildRitaSynthesisPrompt({
        question: 'Question',
        sources: [{ ...source, passages: [], state: 'noMatch' }],
        language: 'English',
      })
    ).toBe('');
  });

  it('requires selected paper keys and bilingual search terms in the fallback prompt', () => {
    const prompt = buildAskSearchPrompt({
      question: 'Bagaimana kenyamanan termal?',
      references: [reference],
      collectionKey: '',
      language: 'Bahasa Indonesia',
    });

    expect(prompt).toContain('Pass their keys as item_keys');
    expect(prompt).toContain('ABCD1234');
    expect(prompt).toContain('English search keywords');
    expect(prompt).toContain('do not answer from general knowledge');
  });

  it('scopes a collection search when no paper is selected', () => {
    const prompt = buildAskSearchPrompt({
      question: 'Question',
      references: [],
      collectionKey: 'COL12345',
      language: 'English',
    });

    expect(prompt).toContain('collection_key=COL12345');
  });

  it('builds a comparison prompt with the run id and every selected paper', () => {
    const prompt = buildComparisonPrompt({
      runId: '11111111-1111-4111-8111-111111111111',
      questions: ['What is the sample size?'],
      papers: [{ itemKey: 'ABCD1234', title: reference.title, attachmentKey: 'PDF12345', version: 7 }],
      language: 'English',
    });

    expect(prompt).toContain('RUN ID: 11111111-1111-4111-8111-111111111111');
    expect(prompt).toContain('library_submit_comparison');
    expect(prompt).toContain('ABCD1234');
    expect(prompt).toContain('under 1200 characters');
  });
});
