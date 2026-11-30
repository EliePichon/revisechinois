import type { Word } from './srs.ts';

const MAX_LEVEL = 7;

function isWord(value: unknown): value is Word {
  if (typeof value !== 'object' || value === null) return false;
  const { h, p, l, en } = value as Record<string, unknown>;
  return (
    typeof h === 'string' &&
    h !== '' &&
    typeof p === 'string' &&
    p !== '' &&
    Number.isInteger(l) &&
    (l as number) >= 1 &&
    (l as number) <= MAX_LEVEL &&
    Array.isArray(en) &&
    en.every((s) => typeof s === 'string')
  );
}

/** Trust boundary (fetched public/data/hsk*.json): keeps only well-formed words. */
export function parseWords(data: unknown): Word[] {
  if (!Array.isArray(data)) return [];
  return data.filter(isWord).map(({ h, p, l, en }) => ({ h, p, l, en: [...en] }));
}
