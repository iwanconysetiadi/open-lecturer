import { describe, expect, it } from 'vitest';
import { holdBackIncompleteTail, splitMarkdownBlocks } from '@/renderer/utils/chat/markdownBlocks';

describe('splitMarkdownBlocks', () => {
  it('splits paragraphs and headings at blank lines', () => {
    expect(splitMarkdownBlocks('# Title\n\nFirst\n\nSecond')).toEqual(['# Title', 'First', 'Second']);
  });

  it('keeps a list together across blank lines between items', () => {
    const text = 'Intro\n\n- a\n\n- b\n\n- c\n\nOutro';
    expect(splitMarkdownBlocks(text)).toEqual(['Intro\n\n- a\n\n- b\n\n- c', 'Outro']);
  });

  it('never splits inside fenced code or $$ math', () => {
    const code = 'Before\n\n```ts\nconst a = 1;\n\nconst b = 2;\n```\n\nAfter';
    expect(splitMarkdownBlocks(code)).toEqual(['Before', '```ts\nconst a = 1;\n\nconst b = 2;\n```', 'After']);
    const math = 'Eq:\n\n$$\na = b\n\nc = d\n$$\n\nDone';
    expect(splitMarkdownBlocks(math)).toEqual(['Eq:', '$$\na = b\n\nc = d\n$$', 'Done']);
  });

  it('does not split when references or footnotes need the whole document', () => {
    const ref = 'See [a][1]\n\nMore\n\n[1]: https://example.com';
    expect(splitMarkdownBlocks(ref)).toEqual([ref]);
    const note = 'Claim[^1]\n\nMore\n\n[^1]: Source';
    expect(splitMarkdownBlocks(note)).toEqual([note]);
  });

  it('keeps earlier blocks stable while the tail grows', () => {
    const before = splitMarkdownBlocks('One\n\nTwo');
    const after = splitMarkdownBlocks('One\n\nTwo is longer now');
    expect(after[0]).toBe(before[0]);
  });

  it('round-trips to the same content', () => {
    const text = 'A\n\n> quote\n\n| h |\n|---|\n| c |\n\nEnd';
    expect(splitMarkdownBlocks(text).join('\n\n')).toBe(text);
  });
});

describe('holdBackIncompleteTail', () => {
  it('hides an unclosed display-math section but keeps closed ones', () => {
    expect(holdBackIncompleteTail('Text\n\n$$ x = 1')).toBe('Text');
    expect(holdBackIncompleteTail('$$x = 1$$ done')).toBe('$$x = 1$$ done');
  });

  it('hides a lone table header row until the delimiter arrives', () => {
    expect(holdBackIncompleteTail('| a | b |')).toBe('');
    expect(holdBackIncompleteTail('| a | b |\n|---|---|')).toBe('| a | b |\n|---|---|');
  });

  it('leaves an open code fence as code', () => {
    expect(holdBackIncompleteTail('```js\nlet a = $$')).toBe('```js\nlet a = $$');
  });
});
