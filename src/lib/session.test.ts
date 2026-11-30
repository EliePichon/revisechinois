import { describe, expect, it } from 'vitest';

import {
  buildPuzzles,
  currentStep,
  distractors,
  levelStats,
  pickLessonWords,
  pickWords,
  type Puzzle,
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

describe('currentStep', () => {
  const l1 = level(1, 12);
  const l2 = level(2, 5);
  const words = [...l2, ...l1];

  it('starts with the first 10 words of the lowest level', () => {
    expect(currentStep(words, {})).toEqual(l1.slice(0, 10));
  });

  it('advances when every word reaches box 4; blocks never span levels', () => {
    const first = withBox(l1.slice(0, 10), 4);
    expect(currentStep(words, first)).toEqual(l1.slice(10));
    expect(currentStep(words, withBox(l1, 4))).toEqual(l2);
  });

  it('stays while one word is below box 4, empty when all learned', () => {
    const p = { ...withBox(l1.slice(0, 10), 4), [wordKey(l1[3] ?? word('', ''))]: card(3) };
    expect(currentStep(words, p)).toEqual(l1.slice(0, 10));
    expect(currentStep(words, withBox(words, 4))).toEqual([]);
  });
});

describe('pickWords', () => {
  const l1 = level(1, 30);

  it('orders due reviews, then started step words, then new ones', () => {
    const [a, b, c, d] = l1;
    if (!a || !b || !c || !d) throw new Error('fixture');
    const p: Progress = {
      [wordKey(a)]: card(7, NOW - 1),
      [wordKey(b)]: card(6, NOW - 5),
      [wordKey(c)]: card(2),
      [wordKey(d)]: card(6, NOW + 1),
    };
    const picked = pickWords(l1, p, NOW);
    expect(picked.slice(0, 3)).toEqual([b, a, c]);
    expect(picked).not.toContain(d);
    expect(picked).toEqual([b, a, c, ...l1.slice(4, 10)]);
  });

  it('keeps typing words (box 4-5) of a finished step after the next step opens', () => {
    const done = l1.slice(0, 10);
    const picked = pickWords(l1, withBox(done, 4), NOW);
    expect(picked.slice(0, 10)).toEqual(done);
    expect(picked.slice(10)).toEqual(l1.slice(10, 15));
  });

  it('caps the session at 15 words', () => {
    const due = withBox(l1.slice(10, 30), 6);
    expect(pickWords(l1, due, NOW)).toHaveLength(15);
  });
});

describe('distractors', () => {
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
    const d = distractors(target, pool, () => 0.5);
    expect(d).toHaveLength(3);
    expect(d.map((w) => w.h)).toEqual(['十', '山', '大']);
  });

  it('falls back to other lengths, then other levels', () => {
    const small = [target, word('十', 'shí'), word('时间', 'shíjiān'), word('书', 'shū', 2)];
    expect(distractors(target, small, () => 0.5).map((w) => w.h)).toEqual(['十', '时间', '书']);
    expect(distractors(target, [target], () => 0.5)).toEqual([]);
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
