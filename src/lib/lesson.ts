import { isStringArray } from './hsk.ts';
import { type Word, wordKey } from './srs.ts';

/** Format documented in docs/lesson-format.md and docs/lesson.schema.json. */
const LESSON_VERSION = 1;
const HANZI = /^\p{Script=Han}{1,4}$/u;

interface LessonWord {
  h: string;
  p: string;
  en?: string[];
  fr?: string[];
}

export interface Lesson {
  title: string;
  words: LessonWord[];
}

const clean = (senses: string[] | undefined): string[] =>
  (senses ?? []).map((s) => s.trim()).filter((s) => s !== '');

function isHeadword(h: unknown, p: unknown): h is string {
  return (
    typeof h === 'string' && HANZI.test(h.trim()) && typeof p === 'string' && p.trim() !== '' && !/\d/.test(p) // tone marks required, not tone numbers
  );
}

function toLessonWord(value: unknown): LessonWord | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const { h, p, en, fr } = value as Record<string, unknown>;
  if (!isHeadword(h, p)) return undefined;
  if ((en !== undefined && !isStringArray(en)) || (fr !== undefined && !isStringArray(fr))) return undefined;
  const e = clean(en);
  const f = clean(fr);
  if (e.length + f.length === 0) return undefined;
  const word: LessonWord = { h: h.trim(), p: String(p).trim().replace(/\s+/g, ' ') };
  if (e.length > 0) word.en = e;
  if (f.length > 0) word.fr = f;
  return word;
}

/** Title + words, version ignored (stored lessons carry none). */
function parseBody(data: unknown): { lesson: Lesson; skipped: number } | undefined {
  if (typeof data !== 'object' || data === null) return undefined;
  const { title, words } = data as Record<string, unknown>;
  if (typeof title !== 'string' || title.trim() === '' || !Array.isArray(words)) return undefined;
  const byKey = new Map<string, LessonWord>();
  let skipped = 0;
  for (const raw of words) {
    const w = toLessonWord(raw);
    if (!w) skipped++;
    else if (!byKey.has(wordKey(w))) byKey.set(wordKey(w), w);
  }
  if (byKey.size === 0) return undefined;
  return { lesson: { title: title.trim(), words: [...byKey.values()] }, skipped };
}

/** Trust boundary (LLM-made lesson file): invalid words skipped, duplicates merged; undefined if unusable. */
export function parseLesson(data: unknown): { lesson: Lesson; skipped: number } | undefined {
  if (typeof data !== 'object' || data === null) return undefined;
  if ((data as Record<string, unknown>).version !== LESSON_VERSION) return undefined;
  return parseBody(data);
}

/** Trust boundary (localStorage, backup): keeps only usable lessons. */
export function parseLessons(data: unknown): Lesson[] {
  if (!Array.isArray(data)) return [];
  return data.flatMap((item) => {
    const parsed = parseBody(item);
    return parsed ? [parsed.lesson] : [];
  });
}

/** Pinyin spacing differs between sources (zìjǐ vs hái yǒu): compare without separators. */
const looseKey = (w: Pick<Word, 'h' | 'p'>) => `${w.h}|${w.p.toLowerCase().replace(/[\s'’·-]/g, '')}`;

/**
 * Lesson words as SRS words. HSK matches take the HSK pinyin and level, so progress is shared;
 * lesson senses win over HSK ones. Words outside HSK get level 0.
 */
export function lessonWords(lesson: Lesson, hsk: readonly Word[]): Word[] {
  const index = new Map(hsk.map((w) => [looseKey(w), w]));
  return lesson.words.map((lw) => {
    const match = index.get(looseKey(lw));
    const fr = lw.fr ?? match?.fr;
    const word: Word = { h: lw.h, p: match?.p ?? lw.p, l: match?.l ?? 0, en: lw.en ?? match?.en ?? [] };
    if (fr) word.fr = fr;
    return word;
  });
}
