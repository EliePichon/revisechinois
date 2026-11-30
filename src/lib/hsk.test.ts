import { describe, expect, it } from 'vitest';

import { parseWords } from './hsk.ts';

const good = { h: '你', p: 'nǐ', l: 1, en: ['you'] };

describe('parseWords', () => {
  it('keeps valid words, strips extra fields', () => {
    expect(parseWords([{ ...good, x: 1 }])).toEqual([good]);
    expect(parseWords([{ ...good, fr: ['tu'] }])).toEqual([{ ...good, fr: ['tu'] }]);
  });

  it('drops malformed entries and non-array input', () => {
    const bad = [
      { ...good, h: '' },
      { ...good, p: 1 },
      { ...good, l: 0 },
      { ...good, l: 8 },
      { ...good, l: 1.5 },
      { ...good, en: 'you' },
      { ...good, en: [1] },
      { ...good, fr: 'tu' },
      null,
    ];
    expect(parseWords(bad)).toEqual([]);
    expect(parseWords({})).toEqual([]);
  });
});
