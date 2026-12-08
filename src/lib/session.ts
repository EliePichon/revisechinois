import { exerciseFor, isDue, looseKey, type Progress, type Word, wordKey } from './srs.ts';

const SESSION_SIZE = 15;
const NEW_PER_SESSION = 3;
/** Words in boxes 1-5 above which no place is kept for new ones. */
const MAX_STARTED = 30;
const LEARNED_BOX = 4;
const REVIEW_BOX = 6;
const PAIRS_SIZE = 5;
const PAIRS_CHANCE = 0.25;
const DISTRACTORS = 3;

type Rng = () => number;

export type Puzzle =
  | { kind: 'mcq'; dir: 'h2p' | 'p2h'; word: Word; choices: Word[] }
  | { kind: 'pairs'; words: Word[]; right: Word[] }
  | { kind: 'type'; word: Word };

function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  return items
    .map((item) => ({ item, key: rng() }))
    .sort((a, b) => a.key - b.key)
    .map((o) => o.item);
}

const boxOf = (w: Word, progress: Progress): number => progress[wordKey(w)]?.box ?? 0;

export interface WordStats {
  total: number;
  /** box >= LEARNED_BOX */
  learned: number;
  /** box >= REVIEW_BOX: past typing, in spaced review */
  mastered: number;
}

export function wordStats(words: readonly Word[], progress: Progress): WordStats {
  return {
    total: words.length,
    learned: words.filter((w) => boxOf(w, progress) >= LEARNED_BOX).length,
    mastered: words.filter((w) => boxOf(w, progress) >= REVIEW_BOX).length,
  };
}

export interface LevelStat {
  level: number;
  total: number;
  learned: number;
}

/** Per HSK level: word count and words at LEARNED_BOX or above. */
export function levelStats(words: readonly Word[], progress: Progress): LevelStat[] {
  const stats = new Map<number, LevelStat>();
  for (const w of words) {
    const stat = stats.get(w.l) ?? { level: w.l, total: 0, learned: 0 };
    stat.total++;
    if (boxOf(w, progress) >= LEARNED_BOX) stat.learned++;
    stats.set(w.l, stat);
  }
  return [...stats.values()].sort((a, b) => a.level - b.level);
}

/**
 * Due reviews, then started words (boxes 1-5), then new words in curriculum order (level, then file
 * frequency). New words fill the session and keep NEW_PER_SESSION places until MAX_STARTED is reached.
 */
export function pickWords(words: readonly Word[], progress: Progress, now: number): Word[] {
  const dueOf = (w: Word) => progress[wordKey(w)]?.due ?? Infinity;
  const oldestFirst = (a: Word, b: Word) => dueOf(a) - dueOf(b);
  const due = words
    .filter((w) => {
      const card = progress[wordKey(w)];
      return card !== undefined && isDue(card, now);
    })
    .sort(oldestFirst);
  // in boxes 1-5, due is the time of the last answer: least recently seen first
  const started = words
    .filter((w) => (progress[wordKey(w)]?.box ?? REVIEW_BOX) < REVIEW_BOX)
    .sort(oldestFirst);
  const fresh = words.filter((w) => !(wordKey(w) in progress)).sort((a, b) => a.l - b.l);
  const kept = started.length < MAX_STARTED ? Math.min(NEW_PER_SESSION, fresh.length) : 0;
  const known = [...due, ...started].slice(0, SESSION_SIZE - kept);
  return [...known, ...fresh].slice(0, SESSION_SIZE);
}

/** Lesson review: the usual pick, topped up with the lesson's other words, soonest due first. */
export function pickLessonWords(words: readonly Word[], progress: Progress, now: number): Word[] {
  const picked = pickWords(words, progress, now);
  const chosen = new Set(picked);
  const dueOf = (w: Word) => progress[wordKey(w)]?.due ?? 0;
  const rest = words.filter((w) => !chosen.has(w)).sort((a, b) => dueOf(a) - dueOf(b));
  return [...picked, ...rest].slice(0, SESSION_SIZE);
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

type Clash = (a: Word, b: Word) => boolean;

/** Two words clash when one's hanzi can be read as the other's pinyin: both would be right answers. */
export function clashIn(pool: readonly Word[]): Clash {
  const readings = new Set(pool.map(looseKey));
  return (a, b) => readings.has(looseKey({ h: a.h, p: b.p })) || readings.has(looseKey({ h: b.h, p: a.p }));
}

/** `chosen` extended up to `size` with the first candidates that clash with none of the others. */
function extend(chosen: readonly Word[], candidates: readonly Word[], opts: { size: number; clash: Clash }) {
  const out = [...chosen];
  for (const w of candidates) {
    if (out.length === opts.size) break;
    if (!out.some((c) => opts.clash(c, w))) out.push(w);
  }
  return out;
}

interface ChoiceContext {
  pool: readonly Word[];
  clash: Clash;
  rng: Rng;
}

/** Up to 3 wrong choices, no two choices clashing; same level + length preferred, then close pinyin. */
export function distractors(word: Word, { pool, clash, rng }: ChoiceContext): Word[] {
  const sameLevel = pool.filter((w) => w.l === word.l);
  let choices = [word];
  for (const tier of [sameLevel.filter((w) => w.h.length === word.h.length), sameLevel, pool]) {
    if (choices.length > DISTRACTORS) break;
    const ranked = tier
      .map((w) => ({ w, score: closeness(word, w) + rng() }))
      .sort((a, b) => b.score - a.score)
      .map((o) => o.w);
    choices = extend(choices, ranked, { size: DISTRACTORS + 1, clash });
  }
  return choices.slice(1);
}

function mcq(word: Word, ctx: ChoiceContext): Puzzle {
  const dir = ctx.rng() < 0.5 ? 'h2p' : 'p2h';
  return { kind: 'mcq', dir, word, choices: shuffle([word, ...distractors(word, ctx)], ctx.rng) };
}

/** Boxes 1–3: MCQ or 5-pair grids; 4–5: typing; review boxes: typing or MCQ. */
export function buildPuzzles(
  picked: readonly Word[],
  ctx: { progress: Progress; pool: readonly Word[]; rng: Rng },
): Puzzle[] {
  const { progress, pool, rng } = ctx;
  const clash = clashIn(pool);
  const choiceCtx = { pool, clash, rng };
  const exercise = (w: Word) => exerciseFor(progress[wordKey(w)]?.box ?? 1);
  let choice = picked.filter((w) => exercise(w) === 'choice');
  const puzzles: Puzzle[] = [];
  const nextGrid = () => extend([], choice, { size: PAIRS_SIZE, clash });
  let words = nextGrid();
  while (words.length === PAIRS_SIZE && rng() < PAIRS_CHANCE) {
    puzzles.push({ kind: 'pairs', words, right: shuffle(words, rng) });
    const used = new Set(words);
    choice = choice.filter((w) => !used.has(w));
    words = nextGrid();
  }
  for (const w of choice) puzzles.push(mcq(w, choiceCtx));
  for (const w of picked) {
    const ex = exercise(w);
    if (ex === 'type' || (ex === 'review' && rng() < 0.5)) puzzles.push({ kind: 'type', word: w });
    else if (ex === 'review') puzzles.push(mcq(w, choiceCtx));
  }
  return shuffle(puzzles, rng);
}
