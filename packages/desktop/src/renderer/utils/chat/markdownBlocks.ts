/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

const FENCE = /^ {0,3}(`{3,}|~{3,})/;
const LIST_MARKER = /^(?:[-*+]|\d+[.)])(?:\s|$)/;

/**
 * Split markdown into top-level blocks at blank lines so already-finished blocks can be
 * memoised while the tail of a streamed answer keeps growing.
 *
 * Splitting is deliberately conservative: it only happens before a column-0 line that
 * cannot continue the previous block (not a list item, quote, HTML or indented line),
 * never inside a fenced code block or `$$` math, and not at all when the text uses
 * reference definitions or footnotes (those resolve across blocks).
 */
export const splitMarkdownBlocks = (text: string): string[] => {
  if (!text.includes('\n\n')) return [text];
  if (/^ {0,3}\[[^\]]+\]:\s*\S/m.test(text) || /\[\^[^\]]+\]/.test(text)) return [text];

  const lines = text.split('\n');
  const blocks: string[] = [];
  let current: string[] = [];
  let fence: string | null = null;
  let inMath = false;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const fenceMatch = line.match(FENCE);
    if (fence) {
      if (fenceMatch && fenceMatch[1][0] === fence[0] && fenceMatch[1].length >= fence.length) fence = null;
    } else if (fenceMatch) {
      fence = fenceMatch[1];
    } else if (((line.match(/\$\$/g) ?? []).length & 1) === 1) {
      inMath = !inMath;
    }

    if (!fence && !inMath && line.trim() === '' && current.length > 0) {
      let next = i + 1;
      while (next < lines.length && lines[next].trim() === '') next += 1;
      const nextLine = lines[next];
      if (
        nextLine !== undefined &&
        /^\S/.test(nextLine) &&
        !LIST_MARKER.test(nextLine) &&
        !nextLine.startsWith('>') &&
        !nextLine.startsWith('<')
      ) {
        blocks.push(current.join('\n'));
        current = [];
        i = next - 1;
        continue;
      }
    }
    current.push(line);
  }
  if (current.length > 0) blocks.push(current.join('\n'));
  return blocks.length > 0 ? blocks : [text];
};

/**
 * Hide the unfinished tail of a streamed block that would otherwise flash as raw source:
 * an unclosed `$$` display-math section, or a lone table header row whose delimiter row
 * has not arrived yet. Closed content and fenced code are left untouched.
 */
export const holdBackIncompleteTail = (block: string): string => {
  const fences = block.match(/^ {0,3}(?:`{3,}|~{3,})/gm)?.length ?? 0;
  if (fences % 2 === 1) return block; // inside an open code fence: show as code

  const marks = [...block.matchAll(/\$\$/g)];
  if (marks.length % 2 === 1) return block.slice(0, marks[marks.length - 1].index).trimEnd();

  const lines = block.split('\n');
  const last = lines[lines.length - 1];
  if (lines.length === 1 && /^\s*\|/.test(last)) return '';
  if (lines.length > 1 && /^\s*\|/.test(last) && !/^\s*\|?[\s:|-]+\|?\s*$/.test(lines[1]) && lines.length === 2) {
    return lines.slice(0, -1).join('\n');
  }
  return block;
};
