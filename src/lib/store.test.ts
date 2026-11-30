import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  loadLessons,
  loadProgress,
  loadSettings,
  parseBackup,
  parseProgress,
  parseSettings,
  saveLessons,
  saveProgress,
  saveSettings,
  serializeBackup,
} from './store.ts';

const good = { box: 3, due: 5, auto: false };

describe('parseProgress', () => {
  it('keeps valid cards, strips extra fields', () => {
    expect(parseProgress({ 'a|a': { ...good, extra: 1 } })).toEqual({ 'a|a': good });
  });

  it('drops malformed cards and non-object input', () => {
    const bad = {
      box0: { ...good, box: 0 },
      box12: { ...good, box: 12 },
      float: { ...good, box: 1.5 },
      due: { ...good, due: 'x' },
      auto: { ...good, auto: 1 },
      nul: null,
    };
    expect(parseProgress(bad)).toEqual({});
    expect(parseProgress([good])).toEqual({});
    expect(parseProgress(null)).toEqual({});
    expect(parseProgress('x')).toEqual({});
  });
});

describe('parseSettings', () => {
  it('keeps valid settings', () => {
    expect(parseSettings({ lang: 'en', startLevel: 3 }, 'fr')).toEqual({ lang: 'en', startLevel: 3 });
  });

  it('falls back field by field', () => {
    expect(parseSettings({ lang: 'de', startLevel: 8 }, 'fr')).toEqual({ lang: 'fr', startLevel: 1 });
    expect(parseSettings({ startLevel: 2.5 }, 'en')).toEqual({ lang: 'en', startLevel: 1 });
    expect(parseSettings(null, 'en')).toEqual({ lang: 'en', startLevel: 1 });
  });
});

describe('backup', () => {
  const settings = { lang: 'en' as const, startLevel: 2 };

  const lessons = [{ title: 'L', words: [{ h: '你', p: 'nǐ', en: ['you'] }] }];

  it('round-trips progress, settings and lessons', () => {
    const backup = { progress: { 'a|a': good }, settings, lessons };
    expect(parseBackup(serializeBackup(backup), 'fr')).toEqual(backup);
  });

  it('leaves lessons undefined in backups made before lessons existed', () => {
    const text = JSON.stringify({ version: 1, progress: {}, settings });
    expect(parseBackup(text, 'fr')?.lessons).toBeUndefined();
  });

  it('rejects invalid JSON, other versions and non-objects', () => {
    expect(parseBackup('{oops', 'fr')).toBeUndefined();
    expect(parseBackup('{"version":2,"progress":{}}', 'fr')).toBeUndefined();
    expect(parseBackup('null', 'fr')).toBeUndefined();
  });

  it('sanitizes the content of a valid backup', () => {
    const text = JSON.stringify({ version: 1, progress: { x: { box: 99 } } });
    expect(parseBackup(text, 'fr')).toEqual({
      progress: {},
      settings: { lang: 'fr', startLevel: 1 },
      lessons: undefined,
    });
    expect(parseBackup(JSON.stringify({ version: 1, lessons: 'x' }), 'fr')?.lessons).toEqual([]);
  });
});

describe('load/save', () => {
  const data = new Map<string, string>();
  beforeEach(() => {
    data.clear();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => data.set(k, v),
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('round-trips progress, empty when absent', () => {
    expect(loadProgress()).toEqual({});
    saveProgress({ 'a|a': good });
    expect(loadProgress()).toEqual({ 'a|a': good });
  });

  it('returns empty progress on corrupted JSON', () => {
    data.set('revisechinois.progress.v1', '{oops');
    expect(loadProgress()).toEqual({});
  });

  it('round-trips settings, defaults when absent', () => {
    expect(loadSettings('en')).toEqual({ lang: 'en', startLevel: 1 });
    saveSettings({ lang: 'fr', startLevel: 4 });
    expect(loadSettings('en')).toEqual({ lang: 'fr', startLevel: 4 });
  });

  it('round-trips lessons, empty when absent', () => {
    expect(loadLessons()).toEqual([]);
    const lessons = [{ title: 'L', words: [{ h: '你', p: 'nǐ', fr: ['tu'] }] }];
    saveLessons(lessons);
    expect(loadLessons()).toEqual(lessons);
  });
});
