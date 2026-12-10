/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import { countTermMatches, findPassages, normalizeToken, queryTerms, tokenize } from '@/common/utils/textRetrieval';

describe('textRetrieval query terms', () => {
  it('removes Indonesian and English filler while keeping content words', () => {
    expect(queryTerms('Apa temuan utama dari studi ini tentang kenyamanan termal?')).toEqual([
      'utama',
      'kenyamanan',
      'termal',
    ]);
  });

  it('normalizes common plural and possessive forms', () => {
    expect(normalizeToken('Studies')).toBe('study');
    expect(normalizeToken('temperatures')).toBe('temperature');
    expect(normalizeToken("paper's")).toBe('paper');
    expect(tokenize('Thermal-comfort studies')).toEqual(['thermal', 'comfort', 'study']);
  });

  it('returns no terms for an empty question', () => {
    expect(queryTerms('   ')).toEqual([]);
  });

  it('keeps short academic abbreviations as content terms', () => {
    expect(queryTerms('AI adoption in ML pipelines')).toEqual(['ai', 'adoption', 'ml', 'pipeline']);
  });
});

describe('textRetrieval passage matching', () => {
  it('does not treat Indonesian stopwords as substrings of English words', () => {
    const content =
      'The management of plant capacity is a standard procedure in this industry. Operators review the standard every year.';
    expect(findPassages(content, 'Apa manfaat dan dampak dari kebijakan ini?')).toEqual([]);
  });

  it('matches whole content words and preserves exact source offsets', () => {
    const content =
      'This review examines thermal comfort in tropical buildings. The study reports that natural ventilation reduces cooling demand.';
    const passages = findPassages(content, 'natural ventilation cooling demand');

    expect(passages.length).toBeGreaterThan(0);
    for (const passage of passages) {
      expect(content.slice(passage.start, passage.end)).toBe(passage.quote);
    }
    expect(passages.some((passage) => passage.quote.includes('natural ventilation'))).toBe(true);
  });

  it('expands a match with neighbouring sentences as context', () => {
    const content =
      'The first sentence explains the background of the field. Adaptive thermal comfort depends on occupant expectations. The final sentence describes the study limitations.';
    const passages = findPassages(content, 'occupant expectations', { contextSentences: 1 });

    expect(passages).toHaveLength(1);
    expect(passages[0].quote).toContain('The first sentence explains');
    expect(passages[0].quote).toContain('The final sentence describes');
  });

  it('returns no evidence when the query has no content words', () => {
    const content = 'A sufficiently long sentence about the study design and its limitations.';
    expect(findPassages(content, 'apa itu ini')).toEqual([]);
  });

  it('returns no evidence for an empty source', () => {
    expect(findPassages('', 'thermal comfort')).toEqual([]);
  });
});

describe('textRetrieval item scoring', () => {
  it('counts distinct normalized terms instead of raw substrings', () => {
    expect(
      countTermMatches('Studies of thermal comfort and comfort expectations', ['study', 'comfort', 'daylight'])
    ).toBe(2);
  });

  it('returns zero when no term is present as a whole word', () => {
    expect(countTermMatches('The management of capacity', ['apa', 'dan', 'ini'])).toBe(0);
  });
});
