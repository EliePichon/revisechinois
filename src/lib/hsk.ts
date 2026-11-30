import { MAX_LEVEL, type Word } from './srs.ts';

export const isStringArray = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((s) => typeof s === 'string');

function isWord(value: unknown): value is Word {
  if (typeof value !== 'object' || value === null) return false;
  const { h, p, l, en, fr } = value as Record<string, unknown>;
  return (
    typeof h === 'string' &&
    h !== '' &&
    typeof p === 'string' &&
    p !== '' &&
    Number.isInteger(l) &&
    (l as number) >= 1 &&
    (l as number) <= MAX_LEVEL &&
    isStringArray(en) &&
    (fr === undefined || isStringArray(fr))
  );
}

/** Trust boundary (fetched public/data/hsk*.json): keeps only well-formed words. */
export function parseWords(data: unknown): Word[] {
  if (!Array.isArray(data)) return [];
  return data
    .filter(isWord)
    .map(({ h, p, l, en, fr }) => (fr ? { h, p, l, en: [...en], fr: [...fr] } : { h, p, l, en: [...en] }));
}
