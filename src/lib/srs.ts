export interface Word {
  h: string;
  p: string;
  l: number;
  en: string[];
  fr?: string[];
}

export interface Card {
  box: number;
  due: number;
  auto: boolean;
}

export type Progress = Record<string, Card>;

export const MAX_BOX = 11;
/** HSK 3.0 levels 1–6, plus the 7–9 band stored as 7. */
export const MAX_LEVEL = 7;
export const DAY_MS = 86_400_000;
const INTERVALS_DAYS = [1, 3, 7, 21, 60, 180];
const FIRST_REVIEW_BOX = 6;

export function wordKey(w: Pick<Word, 'h' | 'p'>): string {
  return `${w.h}|${w.p}`;
}

/** Pinyin spacing differs between sources (zìjǐ vs hái yǒu): compare without separators. */
export function looseKey(w: Pick<Word, 'h' | 'p'>): string {
  return `${w.h}|${w.p.toLowerCase().replace(/[\s'’·-]/g, '')}`;
}

function dueFor(box: number, now: number): number {
  const days = INTERVALS_DAYS[box - FIRST_REVIEW_BOX] ?? 0;
  return now + days * DAY_MS;
}

export function newCard(now: number): Card {
  return { box: 1, due: now, auto: false };
}

export interface Result {
  correct: boolean;
  hinted: boolean;
}

export function answer(card: Card, result: Result, now: number): Card {
  let box = card.box;
  if (!result.correct) box = Math.max(1, box - 1);
  else if (!result.hinted) box = Math.min(MAX_BOX, box + 1);
  return { box, due: dueFor(box, now), auto: false };
}

export function record(progress: Progress, outcome: Result & { word: Word }, now: number): Progress {
  const key = wordKey(outcome.word);
  return { ...progress, [key]: answer(progress[key] ?? newCard(now), outcome, now) };
}

export type Exercise = 'choice' | 'type' | 'review';

export function exerciseFor(box: number): Exercise {
  if (box <= 3) return 'choice';
  return box < FIRST_REVIEW_BOX ? 'type' : 'review';
}

export function isDue(card: Card, now: number): boolean {
  return card.box >= FIRST_REVIEW_BOX && card.due <= now;
}

const AUTO_MIN_DAYS = 30;
const AUTO_MAX_DAYS = 180;

/** Words below `level` become mastered (auto); auto cards at or above `level` are dropped. */
export function applyStartLevel(
  progress: Progress,
  words: readonly Word[],
  opts: { level: number; now: number; rng: () => number },
): Progress {
  const levelOf = new Map(words.map((w) => [wordKey(w), w.l]));
  const kept = Object.entries(progress).filter(
    ([key, card]) => !card.auto || (levelOf.get(key) ?? 0) < opts.level,
  );
  const next: Progress = Object.fromEntries(kept);
  for (const w of words) {
    const key = wordKey(w);
    if (w.l >= opts.level || key in next) continue;
    const days = AUTO_MIN_DAYS + opts.rng() * (AUTO_MAX_DAYS - AUTO_MIN_DAYS);
    next[key] = { box: MAX_BOX, due: opts.now + Math.round(days * DAY_MS), auto: true };
  }
  return next;
}
