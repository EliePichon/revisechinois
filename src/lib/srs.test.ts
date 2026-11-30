import { describe, expect, it } from 'vitest';

import {
  answer,
  applyStartLevel,
  type Card,
  DAY_MS,
  exerciseFor,
  isDue,
  MAX_BOX,
  newCard,
  record,
  type Word,
  wordKey,
} from './srs.ts';

const NOW = 1_000_000_000_000;
const ok = { correct: true, hinted: false };
const card = (box: number, auto = false): Card => ({ box, due: NOW, auto });
const word = (h: string, p: string, l: number): Word => ({ h, p, l, en: [] });

describe('answer', () => {
  it('moves up on success, down on error, holds on hint', () => {
    expect(answer(card(3), ok, NOW).box).toBe(4);
    expect(answer(card(3), { correct: false, hinted: false }, NOW).box).toBe(2);
    expect(answer(card(3), { correct: true, hinted: true }, NOW).box).toBe(3);
    expect(answer(card(3), { correct: false, hinted: true }, NOW).box).toBe(2);
  });

  it('clamps to boxes 1..11', () => {
    expect(answer(card(1), { correct: false, hinted: false }, NOW).box).toBe(1);
    expect(answer(card(MAX_BOX), ok, NOW).box).toBe(MAX_BOX);
  });

  it('schedules review boxes 6..11 at 1, 3, 7, 21, 60, 180 days', () => {
    const days = [5, 6, 7, 8, 9, 10].map((box) => (answer(card(box), ok, NOW).due - NOW) / DAY_MS);
    expect(days).toEqual([1, 3, 7, 21, 60, 180]);
    expect(answer(card(MAX_BOX), ok, NOW).due).toBe(NOW + 180 * DAY_MS);
  });

  it('keeps learning boxes due now and clears auto', () => {
    const next = answer(card(MAX_BOX, true), { correct: false, hinted: false }, NOW);
    expect(next.auto).toBe(false);
    expect(answer(card(2), ok, NOW).due).toBe(NOW);
  });
});

describe('exerciseFor / isDue / newCard', () => {
  it('maps boxes to exercises', () => {
    expect([1, 3, 4, 5, 6, 11].map(exerciseFor)).toEqual([
      'choice',
      'choice',
      'type',
      'type',
      'review',
      'review',
    ]);
  });

  it('only review boxes past due are due', () => {
    expect(isDue({ box: 6, due: NOW, auto: false }, NOW)).toBe(true);
    expect(isDue({ box: 6, due: NOW + 1, auto: false }, NOW)).toBe(false);
    expect(isDue(card(5), NOW)).toBe(false);
    expect(newCard(NOW)).toEqual({ box: 1, due: NOW, auto: false });
  });

  it('keys words by hanzi and pinyin', () => {
    expect(wordKey(word('还', 'hái', 1))).toBe('还|hái');
  });
});

describe('applyStartLevel', () => {
  const words = [word('我', 'wǒ', 1), word('你', 'nǐ', 1), word('得', 'děi', 2), word('因', 'yīn', 3)];
  const opts = { now: NOW, rng: () => 0.5 };

  it('marks lower levels mastered with due spread 30..180 days', () => {
    const p = applyStartLevel({}, words, { ...opts, level: 3 });
    expect(Object.keys(p)).toEqual(['我|wǒ', '你|nǐ', '得|děi']);
    expect(p['我|wǒ']).toEqual({ box: MAX_BOX, due: NOW + 105 * DAY_MS, auto: true });
    const low = applyStartLevel({}, words, { now: NOW, rng: () => 0, level: 2 });
    expect(low['我|wǒ']?.due).toBe(NOW + 30 * DAY_MS);
  });

  it('keeps reviewed cards and reverses untouched auto cards', () => {
    const reviewed = card(4);
    const p = applyStartLevel({ '我|wǒ': reviewed }, words, { ...opts, level: 3 });
    expect(p['我|wǒ']).toBe(reviewed);
    const back = applyStartLevel(p, words, { ...opts, level: 1 });
    expect(back).toEqual({ '我|wǒ': reviewed });
  });

  it('keeps auto cards of words absent from the list', () => {
    const orphan = { 'x|x': card(MAX_BOX, true) };
    expect(applyStartLevel(orphan, words, { ...opts, level: 1 })).toEqual(orphan);
  });
});

describe('record', () => {
  it('creates a card for a new word, updates an existing one', () => {
    const w = word('你', 'nǐ', 1);
    const first = record({}, { word: w, ...ok }, NOW);
    expect(first[wordKey(w)]?.box).toBe(2);
    expect(record(first, { word: w, ...ok }, NOW)[wordKey(w)]?.box).toBe(3);
  });
});
