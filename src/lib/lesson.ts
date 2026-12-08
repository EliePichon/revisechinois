import { isStringArray } from './hsk.ts';
import { looseKey, type Word, wordKey } from './srs.ts';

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
  /** App-side grouping, not part of the LLM format. */
  folder?: string;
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
  const { title, words, folder } = data as Record<string, unknown>;
  if (typeof title !== 'string' || title.trim() === '' || !Array.isArray(words)) return undefined;
  const byKey = new Map<string, LessonWord>();
  let skipped = 0;
  for (const raw of words) {
    const w = toLessonWord(raw);
    if (!w) skipped++;
    else if (!byKey.has(wordKey(w))) byKey.set(wordKey(w), w);
  }
  if (byKey.size === 0) return undefined;
  const lesson: Lesson = { title: title.trim(), words: [...byKey.values()] };
  if (typeof folder === 'string' && folder.trim() !== '') lesson.folder = folder.trim();
  return { lesson, skipped };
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

// ponytail: rewrites every yí/yì of a word holding 一 (一亿 yíyì → yīyī, never in HSK); align syllables if it bites
/** Courses print 一 and 不 with tone sandhi (yìqǐ, búyào); HSK lists citation tones (yīqǐ, bùyào). */
function citationKey(w: Pick<Word, 'h' | 'p'>): string {
  let p = w.p.toLowerCase();
  if (w.h.includes('一')) p = p.replace(/y[íì]/g, 'yī');
  if (w.h.includes('不')) p = p.replace(/bú/g, 'bù');
  return looseKey({ h: w.h, p });
}

/**
 * Lesson words as SRS words. HSK matches take the HSK pinyin and level, so progress is shared;
 * lesson senses win over HSK ones. Words outside HSK get level 0.
 */
export function lessonWords(lesson: Lesson, hsk: readonly Word[]): Word[] {
  const index = new Map(hsk.map((w) => [looseKey(w), w]));
  return lesson.words.map((lw) => {
    const match = index.get(looseKey(lw)) ?? index.get(citationKey(lw));
    const fr = lw.fr ?? match?.fr;
    const word: Word = { h: lw.h, p: match?.p ?? lw.p, l: match?.l ?? 0, en: lw.en ?? match?.en ?? [] };
    if (fr) word.fr = fr;
    return word;
  });
}

/** LLM replies wrap JSON in ``` fences or prose: parse from the first `{` to the last `}`. */
export function extractJson(text: string): unknown {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end < start) return undefined;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return undefined;
  }
}

export interface PinyinWarning {
  h: string;
  p: string;
  hsk: string[];
}

/** Hanzi known to HSK but with another pinyin: likely a wrong tone from the LLM, shown before import. */
export function pinyinWarnings(lesson: Lesson, hsk: readonly Word[]): PinyinWarning[] {
  const keys = new Set(hsk.map(looseKey));
  return lesson.words.flatMap((lw) => {
    if (keys.has(looseKey(lw)) || keys.has(citationKey(lw))) return [];
    const readings = hsk.filter((w) => w.h === lw.h).map((w) => w.p);
    return readings.length > 0 ? [{ h: lw.h, p: lw.p, hsk: readings }] : [];
  });
}

export interface LessonShelf {
  /** Folder name ('' = no folder, first) and its lessons in import order. */
  folders: [string, Lesson[]][];
  mastered: Lesson[];
}

/** Lessons grouped by folder (alphabetical), mastered ones set apart. */
export function organizeLessons(lessons: readonly Lesson[], isMastered: (l: Lesson) => boolean): LessonShelf {
  const folders = new Map<string, Lesson[]>();
  const mastered: Lesson[] = [];
  for (const lesson of lessons) {
    if (isMastered(lesson)) mastered.push(lesson);
    else folders.set(lesson.folder ?? '', [...(folders.get(lesson.folder ?? '') ?? []), lesson]);
  }
  return { folders: [...folders].sort(([a], [b]) => a.localeCompare(b)), mastered };
}
