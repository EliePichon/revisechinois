import { exerciseFor, isDue, type Progress, type Word, wordKey } from './srs.ts';

const STEP_SIZE = 10;
const SESSION_SIZE = 15;
const LEARNED_BOX = 4;
const REVIEW_BOX = 6;
const PAIRS_SIZE = 5;
const PAIRS_CHANCE = 0.25;
const DISTRACTORS = 3;

type Rng = () => number;

export type Puzzle =
  | { kind: 'mcq'; dir: 'h2p' | 'p2h'; word: Word; choices: Word[] }
  | { kind: 'pairs'; words: Word[] }
  | { kind: 'type'; word: Word };

function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  return items
    .map((item) => ({ item, key: rng() }))
    .sort((a, b) => a.key - b.key)
    .map((o) => o.item);
}

/** Curriculum order (level, then file frequency) cut into fixed blocks of STEP_SIZE per level. */
function steps(words: readonly Word[]): Word[][] {
  const out: Word[][] = [];
  let block: Word[] = [];
  for (const w of [...words].sort((a, b) => a.l - b.l)) {
    const first = block[0];
    if (block.length === STEP_SIZE || (first && first.l !== w.l)) {
      out.push(block);
      block = [];
    }
    block.push(w);
  }
  if (block.length > 0) out.push(block);
  return out;
}

/** First block still holding a word that is new or below LEARNED_BOX; no stored state. */
export function currentStep(words: readonly Word[], progress: Progress): Word[] {
  const learning = (w: Word) => (progress[wordKey(w)]?.box ?? 0) < LEARNED_BOX;
  return steps(words).find((block) => block.some(learning)) ?? [];
}

/** Due reviews first, then current step words in progress, then its new words. */
export function pickWords(words: readonly Word[], progress: Progress, now: number): Word[] {
  const dueOf = (w: Word) => progress[wordKey(w)]?.due ?? Infinity;
  const due = words
    .filter((w) => {
      const card = progress[wordKey(w)];
      return card !== undefined && isDue(card, now);
    })
    .sort((a, b) => dueOf(a) - dueOf(b));
  const step = currentStep(words, progress);
  const started = step.filter((w) => (progress[wordKey(w)]?.box ?? REVIEW_BOX) < REVIEW_BOX);
  const fresh = step.filter((w) => !(wordKey(w) in progress));
  return [...due, ...started, ...fresh].slice(0, SESSION_SIZE);
}

function toneless(pinyin: string): string {
  return pinyin.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

// ponytail: closeness = same toneless pinyin or same initial letter; per-syllable distance if choices feel too easy
function closeness(a: Word, b: Word): number {
  const ta = toneless(a.p);
  const tb = toneless(b.p);
  if (ta === tb) return 2;
  return tb.startsWith(ta.charAt(0)) ? 1 : 0;
}

/** Up to 3 wrong choices, distinct hanzi and pinyin; same level + length preferred, then close pinyin. */
export function distractors(word: Word, pool: readonly Word[], rng: Rng): Word[] {
  const valid = pool.filter((w) => w.h !== word.h && w.p !== word.p);
  const sameLevel = valid.filter((w) => w.l === word.l);
  const tiers = [sameLevel.filter((w) => w.h.length === word.h.length), sameLevel, valid];
  const candidates = tiers.find((t) => t.length >= DISTRACTORS) ?? valid;
  const ranked = candidates
    .map((w) => ({ w, score: closeness(word, w) + rng() }))
    .sort((a, b) => b.score - a.score);
  const chosen: Word[] = [];
  for (const { w } of ranked) {
    if (chosen.length === DISTRACTORS) break;
    if (!chosen.some((c) => c.h === w.h || c.p === w.p)) chosen.push(w);
  }
  return chosen;
}

function mcq(word: Word, pool: readonly Word[], rng: Rng): Puzzle {
  const dir = rng() < 0.5 ? 'h2p' : 'p2h';
  return { kind: 'mcq', dir, word, choices: shuffle([word, ...distractors(word, pool, rng)], rng) };
}

/** Boxes 1–3: MCQ or 5-pair grids; 4–5: typing; review boxes: typing or MCQ. */
export function buildPuzzles(
  picked: readonly Word[],
  ctx: { progress: Progress; pool: readonly Word[]; rng: Rng },
): Puzzle[] {
  const { progress, pool, rng } = ctx;
  const exercise = (w: Word) => exerciseFor(progress[wordKey(w)]?.box ?? 1);
  const choice = picked.filter((w) => exercise(w) === 'choice');
  const puzzles: Puzzle[] = [];
  while (choice.length >= PAIRS_SIZE && rng() < PAIRS_CHANCE) {
    puzzles.push({ kind: 'pairs', words: choice.splice(0, PAIRS_SIZE) });
  }
  for (const w of choice) puzzles.push(mcq(w, pool, rng));
  for (const w of picked) {
    const ex = exercise(w);
    if (ex === 'type' || (ex === 'review' && rng() < 0.5)) puzzles.push({ kind: 'type', word: w });
    else if (ex === 'review') puzzles.push(mcq(w, pool, rng));
  }
  return shuffle(puzzles, rng);
}
