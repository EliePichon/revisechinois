import { describe, expect, it } from 'vitest';

import {
  buildPuzzles,
  clashIn,
  distractors,
  levelStats,
  pickLessonWords,
  pickWords,
  type Puzzle,
  wordStats,
} from './session.ts';
import { type Card, type Progress, type Word, wordKey } from './srs.ts';

const NOW = 1_000_000_000_000;
const word = (h: string, p: string, l = 1): Word => ({ h, p, l, en: [] });
const card = (box: number, due = NOW): Card => ({ box, due, auto: false });
/** n distinct level-l single-char words, keyed by index */
const level = (l: number, n: number): Word[] =>
  Array.from({ length: n }, (_, i) =>
    word(String.fromCodePoint(0x4e00 + l * 100 + i), `w${String(l)}x${String(i)}`, l),
  );
const seq = (values: number[]) => {
  let i = 0;
  return () => values[i++ % values.length] ?? 0;
};
const withBox = (words: readonly Word[], box: number): Progress =>
  Object.fromEntries(words.map((w) => [wordKey(w), card(box)]));

describe('pickWords', () => {
  const l1 = level(1, 60);

  it('starts with 15 new words, lowest level first, file order within a level', () => {
    const short = level(1, 12);
    const l2 = level(2, 5);
    expect(pickWords([...l2, ...short], {}, NOW)).toEqual([...short, ...l2.slice(0, 3)]);
  });

  it('orders due reviews, then started words, then new ones', () => {
    const [a, b, c, d] = l1;
    if (!a || !b || !c || !d) throw new Error('fixture');
    const p: Progress = {
      [wordKey(a)]: card(7, NOW - 1),
      [wordKey(b)]: card(6, NOW - 5),
      [wordKey(c)]: card(2),
      [wordKey(d)]: card(6, NOW + 1),
    };
    expect(pickWords(l1, p, NOW)).toEqual([b, a, c, ...l1.slice(4, 16)]);
  });

  it('is not held back by one late word: the session stays full with new words', () => {
    const [late, ...others] = l1.slice(0, 10);
    if (!late) throw new Error('fixture');
    const waiting = Object.fromEntries(others.map((w) => [wordKey(w), card(6, NOW + 1)]));
    const picked = pickWords(l1, { ...waiting, [wordKey(late)]: card(1) }, NOW);
    expect(picked).toEqual([late, ...l1.slice(10, 24)]);
  });

  it('keeps 3 places for new words and rotates started ones, least recently seen first', () => {
    const started = l1.slice(0, 15);
    // seen in reverse order: the last word is the oldest
    const p = Object.fromEntries(started.map((w, i) => [wordKey(w), card((i % 5) + 1, NOW - i)]));
    const picked = pickWords(l1, p, NOW);
    expect(picked).toEqual([...started.slice(3).reverse(), ...l1.slice(15, 18)]);
  });

  it('keeps places for new words when many reviews are due', () => {
    const picked = pickWords(l1, withBox(l1.slice(0, 20), 6), NOW);
    expect(picked).toEqual([...l1.slice(0, 12), ...l1.slice(20, 23)]);
  });

  it('pauses new words at 30 started words', () => {
    expect(pickWords(l1, withBox(l1.slice(0, 30), 2), NOW)).toEqual(l1.slice(0, 15));
    expect(pickWords(l1, withBox(l1.slice(0, 29), 2), NOW)).toContain(l1[29]);
  });

  it('gives the new-word places back once every word is started', () => {
    expect(pickWords(l1.slice(0, 20), withBox(l1.slice(0, 20), 2), NOW)).toHaveLength(15);
  });
});

describe('distractors', () => {
  const wrong = (target: Word, pool: Word[]) =>
    distractors(target, { pool, clash: clashIn(pool), rng: () => 0.5 });
  const target = word('是', 'shì');
  const pool = [
    target,
    word('事', 'shì'),
    word('十', 'shí'),
    word('时', 'shí'),
    word('山', 'shān'),
    word('大', 'dà'),
    word('是', 'shi'),
    word('时间', 'shíjiān'),
    word('书', 'shū', 2),
  ];

  it('excludes same hanzi/pinyin and duplicates; prefers close pinyin, same level and length', () => {
    const d = wrong(target, pool);
    expect(d).toHaveLength(3);
    expect(d.map((w) => w.h)).toEqual(['十', '山', '大']);
  });

  it('falls back to other lengths, then other levels', () => {
    const small = [target, word('十', 'shí'), word('时间', 'shíjiān'), word('书', 'shū', 2)];
    expect(wrong(target, small).map((w) => w.h)).toEqual(['十', '时间', '书']);
    expect(wrong(target, [target])).toEqual([]);
  });

  it('excludes the same pinyin written with other spacing', () => {
    const friend = word('友人', 'yǒurén');
    expect(wrong(friend, [friend, word('有人', 'yǒu rén'), word('朋友', 'péngyou')])).toEqual([
      word('朋友', 'péngyou'),
    ]);
  });

  it('excludes a word whose other reading would also be right', () => {
    const de = word('的', 'de');
    const ground = word('地', 'dì');
    const big = word('大', 'dà');
    const pool = [de, ground, word('地', 'de'), big];
    expect(wrong(de, pool)).toEqual([big]);
    expect(wrong(ground, pool)).toEqual([big]);
  });
});

describe('buildPuzzles', () => {
  const l1 = level(1, 10);
  const kinds = (ps: Puzzle[]) =>
    ps.map((p) => (p.kind === 'mcq' ? `mcq-${p.dir}` : p.kind)).sort((x, y) => x.localeCompare(y));

  it('builds MCQs with 4 shuffled choices for new words', () => {
    const ps = buildPuzzles(l1.slice(0, 2), { progress: {}, pool: l1, rng: seq([0.9, 0.1]) });
    expect(ps).toHaveLength(2);
    for (const p of ps) {
      expect(p.kind).toBe('mcq');
      if (p.kind === 'mcq') expect(p.choices).toContain(p.word);
      if (p.kind === 'mcq') expect(p.choices).toHaveLength(4);
    }
  });

  it('groups 5 choice words into a pair grid when the dice says so', () => {
    const ps = buildPuzzles(l1.slice(0, 6), { progress: {}, pool: l1, rng: () => 0.1 });
    expect(kinds(ps)).toEqual(['mcq-h2p', 'pairs']);
  });

  it('never puts two words with the same pinyin in one grid', () => {
    const he = word('他', 'tā');
    const she = word('她', 'tā');
    const build = (picked: Word[]) =>
      buildPuzzles(picked, { progress: {}, pool: [...l1, he, she], rng: () => 0.1 });
    const grids = build([he, she, ...l1.slice(0, 4)]).filter((p) => p.kind === 'pairs');
    expect(grids.map((p) => p.words)).toEqual([[he, ...l1.slice(0, 4)]]);
    expect(kinds(build([he, she, ...l1.slice(0, 3)]))).not.toContain('pairs');
  });

  it('types boxes 4-5, picks typing or MCQ for reviews', () => {
    const [a, b, c] = l1;
    if (!a || !b || !c) throw new Error('fixture');
    const progress = { [wordKey(a)]: card(4), [wordKey(b)]: card(8), [wordKey(c)]: card(9) };
    const ps = buildPuzzles([a, b, c], { progress, pool: l1, rng: seq([0.3, 0.7, 0.9]) });
    expect(kinds(ps)).toEqual(['mcq-p2h', 'type', 'type']);
  });
});

describe('levelStats', () => {
  it('counts words and learned (box >= 4) per level, sorted', () => {
    const l1 = level(1, 3);
    const l2 = level(2, 2);
    const progress = { ...withBox(l1.slice(0, 2), 4), ...withBox(l2, 3) };
    expect(levelStats([...l2, ...l1], progress)).toEqual([
      { level: 1, total: 3, learned: 2 },
      { level: 2, total: 2, learned: 0 },
    ]);
  });
});

describe('wordStats', () => {
  it('counts learned (box >= 4) and mastered (box >= 6), unseen words included in total', () => {
    const words = level(1, 5);
    const progress = {
      ...withBox(words.slice(0, 1), 3),
      ...withBox(words.slice(1, 2), 4),
      ...withBox(words.slice(2, 4), 6),
    };
    expect(wordStats(words, progress)).toEqual({ total: 5, learned: 3, mastered: 2 });
  });
});

describe('pickLessonWords', () => {
  const lesson = level(0, 20);
  const notDue = (words: readonly Word[], due: number): Progress =>
    Object.fromEntries(words.map((w) => [wordKey(w), card(8, due)]));

  it('tops up with not-due review words, soonest due first, up to 15', () => {
    const progress = { ...notDue(lesson, NOW + 10), ...notDue(lesson.slice(7, 9), NOW + 1) };
    expect(pickWords(lesson, progress, NOW)).toEqual([]);
    const picked = pickLessonWords(lesson, progress, NOW);
    expect(picked).toHaveLength(15);
    expect(picked.slice(0, 2)).toEqual(lesson.slice(7, 9));
  });

  it('keeps the usual pick first', () => {
    const picked = pickLessonWords(lesson, notDue(lesson.slice(5), NOW + 10), NOW);
    expect(picked.slice(0, 5)).toEqual(lesson.slice(0, 5));
    expect(new Set(picked).size).toBe(15);
  });
});
