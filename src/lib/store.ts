import { isLang, type Lang } from './i18n.ts';
import { type Lesson, parseLessons } from './lesson.ts';
import { type Card, MAX_BOX, MAX_LEVEL, type Progress } from './srs.ts';

const PROGRESS_KEY = 'revisechinois.progress.v1';
const SETTINGS_KEY = 'revisechinois.settings.v1';
const LESSONS_KEY = 'revisechinois.lessons.v1';
const BACKUP_VERSION = 1;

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

function readJson(text: string | null): unknown {
  if (text === null) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

export function loadProgress(): Progress {
  return parseProgress(readJson(localStorage.getItem(PROGRESS_KEY)));
}

export function saveProgress(progress: Progress): void {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
}

export interface Settings {
  lang: Lang;
  startLevel: number;
}

/** Trust boundary: invalid fields fall back to defaults. */
export function parseSettings(data: unknown, fallbackLang: Lang): Settings {
  const { lang, startLevel } = (typeof data === 'object' && data !== null ? data : {}) as Record<
    string,
    unknown
  >;
  const level = Number.isInteger(startLevel) ? (startLevel as number) : 0;
  return {
    lang: isLang(lang) ? lang : fallbackLang,
    startLevel: level >= 1 && level <= MAX_LEVEL ? level : 1,
  };
}

export function loadSettings(fallbackLang: Lang): Settings {
  return parseSettings(readJson(localStorage.getItem(SETTINGS_KEY)), fallbackLang);
}

export function saveSettings(settings: Settings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadLessons(): Lesson[] {
  return parseLessons(readJson(localStorage.getItem(LESSONS_KEY)));
}

export function saveLessons(lessons: Lesson[]): void {
  localStorage.setItem(LESSONS_KEY, JSON.stringify(lessons));
}

export interface Backup {
  progress: Progress;
  settings: Settings;
  /** undefined for backups made before lessons existed: current lessons are kept */
  lessons: Lesson[] | undefined;
}

export function serializeBackup(backup: Backup): string {
  return JSON.stringify({ version: BACKUP_VERSION, ...backup });
}

/** Trust boundary (user-supplied file): undefined if not a backup of this app. */
export function parseBackup(text: string, fallbackLang: Lang): Backup | undefined {
  const data = readJson(text);
  if (typeof data !== 'object' || data === null) return undefined;
  const { version, progress, settings, lessons } = data as Record<string, unknown>;
  if (version !== BACKUP_VERSION) return undefined;
  return {
    progress: parseProgress(progress),
    settings: parseSettings(settings, fallbackLang),
    lessons: lessons === undefined ? undefined : parseLessons(lessons),
  };
}
