/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Shared lexical retrieval for Zotero-indexed text.
 *
 * This is deliberately conservative: it matches whole normalized words, drops
 * common Indonesian/English filler, and returns exact source slices. It never
 * infers page numbers or rewrites source text. Callers must treat an empty
 * result as "no evidence found", not as proof that a paper does not discuss a
 * topic.
 */

export type TextPassage = {
  quote: string;
  start: number;
  end: number;
  score: number;
};

export type PassageOptions = {
  /** Maximum number of non-overlapping passages to return. */
  maxPassages?: number;
  /** Maximum total characters across all returned quotes. */
  maxChars?: number;
  /** Maximum characters for one quote. */
  maxQuoteChars?: number;
  /** Number of neighbouring sentences to include on each side. */
  contextSentences?: number;
  /** Sentences shorter than this are ignored as match candidates. */
  minSentenceLength?: number;
};

type Sentence = {
  index: number;
  start: number;
  end: number;
  text: string;
  words: Set<string>;
};

const WORD_PATTERN = /[\p{L}\p{N}]+/gu;
const SENTENCE_PATTERN = /[^.!?\n]+(?:[.!?]+|$)/gu;

/**
 * Terms that carry no retrieval signal. Entries are normalized the same way as
 * source tokens, so inflected forms such as "studies" are covered by "study".
 */
const STOP_WORDS = new Set([
  // English
  'about',
  'after',
  'again',
  'against',
  'all',
  'also',
  'among',
  'and',
  'any',
  'are',
  'because',
  'been',
  'before',
  'being',
  'between',
  'both',
  'but',
  'can',
  'could',
  'did',
  'does',
  'doing',
  'during',
  'each',
  'few',
  'for',
  'from',
  'further',
  'had',
  'has',
  'have',
  'having',
  'here',
  'how',
  'into',
  'its',
  'itself',
  'just',
  'more',
  'most',
  'not',
  'now',
  'off',
  'once',
  'only',
  'other',
  'our',
  'ours',
  'out',
  'over',
  'own',
  'same',
  'she',
  'should',
  'some',
  'such',
  'than',
  'that',
  'the',
  'their',
  'them',
  'then',
  'there',
  'these',
  'they',
  'this',
  'those',
  'through',
  'too',
  'under',
  'until',
  'very',
  'was',
  'were',
  'what',
  'when',
  'where',
  'which',
  'while',
  'who',
  'whom',
  'why',
  'will',
  'with',
  'would',
  'you',
  'your',
  // Academic filler
  'aim',
  'article',
  'author',
  'based',
  'conclusion',
  'data',
  'discussion',
  'find',
  'finding',
  'however',
  'introduction',
  'method',
  'paper',
  'research',
  'result',
  'review',
  'study',
  'therefore',
  'thus',
  'use',
  'used',
  'using',
  // Indonesian
  'adalah',
  'akan',
  'antara',
  'apa',
  'apakah',
  'atas',
  'atau',
  'bagaimana',
  'bagi',
  'bahwa',
  'banyak',
  'bisa',
  'dalam',
  'dan',
  'dapat',
  'dari',
  'daripada',
  'dengan',
  'di',
  'dimana',
  'harus',
  'ini',
  'itu',
  'jadi',
  'juga',
  'karena',
  'ke',
  'kepada',
  'ketika',
  'kita',
  'lebih',
  'maka',
  'mana',
  'masih',
  'melalui',
  'mereka',
  'mungkin',
  'oleh',
  'pada',
  'para',
  'pun',
  'secara',
  'sebagai',
  'sebuah',
  'sedang',
  'sehingga',
  'selama',
  'seperti',
  'setelah',
  'setiap',
  'serta',
  'siapa',
  'suatu',
  'sudah',
  'tanpa',
  'telah',
  'tentang',
  'terhadap',
  'tersebut',
  'tidak',
  'untuk',
  'yang',
  // Indonesian academic filler
  'artikel',
  'hasil',
  'jurnal',
  'kajian',
  'makalah',
  'metode',
  'penelitian',
  'penulis',
  'pertanyaan',
  'studi',
  'temuan',
]);

/** Normalize one token for indexing and query matching. */
export function normalizeToken(token: string): string {
  let value = token
    .toLocaleLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/['\u2019]s$/u, '');

  if (!/^\p{L}+$/u.test(value)) return value;

  if (value.length > 4 && value.endsWith('ies')) value = `${value.slice(0, -3)}y`;
  else if (value.length > 4 && /(?:ses|xes|zes|ches|shes)$/u.test(value)) value = value.slice(0, -2);
  else if (value.length > 4 && value.endsWith('s') && !/(?:ss|us|is)$/u.test(value)) value = value.slice(0, -1);

  if (value.length > 6 && value.endsWith('ing')) value = value.slice(0, -3);
  else if (value.length > 5 && value.endsWith('ed')) value = value.slice(0, -2);

  if (value.length > 5 && /(?:nya|kah|lah|pun)$/u.test(value)) value = value.replace(/(?:nya|kah|lah|pun)$/u, '');

  return value;
}

/** Split text into normalized content words without changing source offsets. */
export function tokenize(text: string): string[] {
  return (text.match(WORD_PATTERN) ?? []).map(normalizeToken).filter(Boolean);
}

/**
 * Two-letter academic abbreviations that carry retrieval signal even though
 * they are shorter than the normal content-word threshold.
 */
const SHORT_TERMS = new Set(['ai', 'bim', 'cad', 'gis', 'hci', 'iot', 'ml', 'nlp', 'sem', 'ui', 'ux']);

/** Content terms for a user question, with filler and duplicates removed. */
export function queryTerms(query: string): string[] {
  return [...new Set(tokenize(query))]
    .filter((term) => (term.length >= 3 || SHORT_TERMS.has(term) || /\d/u.test(term)) && !STOP_WORDS.has(term))
    .slice(0, 24);
}

/** Count how many distinct query terms occur as whole words in the text. */
export function countTermMatches(text: string, terms: string[]): number {
  if (!terms.length || !text.trim()) return 0;
  const words = new Set(tokenize(text));
  return terms.reduce((sum, term) => sum + Number(words.has(term)), 0);
}

function splitSentences(content: string): Sentence[] {
  const sentences: Sentence[] = [];
  for (const match of content.matchAll(SENTENCE_PATTERN)) {
    const raw = match[0];
    const text = raw.trim();
    if (!text) continue;
    const start = (match.index ?? 0) + raw.length - raw.trimStart().length;
    sentences.push({
      index: sentences.length,
      start,
      end: start + text.length,
      text,
      words: new Set(tokenize(text)),
    });
  }
  return sentences;
}

function rankSentences(sentences: Sentence[], terms: string[], minSentenceLength: number) {
  const candidates = sentences.filter((sentence) => sentence.text.length >= minSentenceLength);
  if (!candidates.length) return [];

  const documentFrequency = new Map<string, number>();
  for (const sentence of candidates) {
    for (const term of terms) {
      if (sentence.words.has(term)) {
        documentFrequency.set(term, (documentFrequency.get(term) ?? 0) + 1);
      }
    }
  }

  return candidates
    .map((sentence) => {
      const score = terms.reduce((sum, term) => {
        const frequency = documentFrequency.get(term) ?? 0;
        if (!frequency || !sentence.words.has(term)) return sum;
        const idf = Math.log(1 + (candidates.length - frequency + 0.5) / (frequency + 0.5));
        return sum + idf;
      }, 0);
      return { sentence, score };
    })
    .filter((candidate) => candidate.score > 0)
    .toSorted((left, right) => right.score - left.score || left.sentence.start - right.sentence.start);
}

/**
 * Find exact, non-overlapping source passages for a query.
 *
 * `start`/`end` are UTF-16 code-unit offsets into `content`, matching the
 * offsets exposed by Zotero's full-text endpoint and by the comparison tools.
 */
export function findPassages(content: string, query: string, options: PassageOptions = {}): TextPassage[] {
  const {
    maxPassages = 6,
    maxChars = 2600,
    maxQuoteChars = 1600,
    contextSentences = 0,
    minSentenceLength = 30,
  } = options;
  const terms = queryTerms(query);
  if (!terms.length || !content.trim()) return [];

  const sentences = splitSentences(content);
  const ranked = rankSentences(sentences, terms, minSentenceLength);
  if (!ranked.length) return [];

  const windows: Array<{ start: number; end: number; score: number }> = [];
  for (const candidate of ranked) {
    if (windows.length >= maxPassages) break;
    const position = candidate.sentence.index;
    const first = Math.max(0, position - contextSentences);
    const last = Math.min(sentences.length - 1, position + contextSentences);
    const start = sentences[first].start;
    const end = sentences[last].end;
    if (windows.some((window) => start < window.end && end > window.start)) continue;
    windows.push({ start, end, score: candidate.score });
  }

  const passages: TextPassage[] = [];
  let remaining = maxChars;
  for (const window of windows.toSorted((left, right) => left.start - right.start)) {
    const available = Math.min(window.end - window.start, maxQuoteChars, remaining);
    if (available <= 0) break;
    const raw = content.slice(window.start, window.start + available);
    const quote = raw.trim();
    if (!quote) continue;
    const leading = raw.length - raw.trimStart().length;
    const start = window.start + leading;
    passages.push({ quote, start, end: start + quote.length, score: window.score });
    remaining -= quote.length;
  }
  return passages;
}
