import { type Card, MAX_BOX, type Progress } from './srs.ts';

const PROGRESS_KEY = 'revisechinois.progress.v1';

function isCard(value: unknown): value is Card {
  if (typeof value !== 'object' || value === null) return false;
  const { box, due, auto } = value as Record<string, unknown>;
  return (
    Number.isInteger(box) &&
    (box as number) >= 1 &&
    (box as number) <= MAX_BOX &&
    Number.isFinite(due) &&
    typeof auto === 'boolean'
  );
}

/** Trust boundary (localStorage, imported JSON): keeps only well-formed cards. */
export function parseProgress(data: unknown): Progress {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return {};
  const cards = Object.entries(data).filter(([, card]) => isCard(card)) as [string, Card][];
  return Object.fromEntries(cards.map(([key, c]) => [key, { box: c.box, due: c.due, auto: c.auto }]));
}

export function loadProgress(): Progress {
  const raw = localStorage.getItem(PROGRESS_KEY);
  if (raw === null) return {};
  try {
    return parseProgress(JSON.parse(raw));
  } catch {
    return {};
  }
}

export function saveProgress(progress: Progress): void {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
}
