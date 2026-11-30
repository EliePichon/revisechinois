import { describe, expect, it } from 'vitest';

import { detectLang, LANGS, levelName, meaning, messages } from './i18n.ts';

const word = { h: '你', p: 'nǐ', l: 1, en: ['you', 'thou', 'ye'] };

describe('detectLang', () => {
  it('maps any French locale to fr, everything else to en', () => {
    expect(detectLang('fr-FR')).toBe('fr');
    expect(detectLang('FR')).toBe('fr');
    expect(detectLang('en-US')).toBe('en');
    expect(detectLang('zh-CN')).toBe('en');
  });
});

describe('meaning', () => {
  it('joins the first two senses, French when available', () => {
    expect(meaning(word, 'en')).toBe('you ; thou');
    expect(meaning({ ...word, fr: ['tu', 'toi', 'vous'] }, 'fr')).toBe('tu ; toi');
    expect(meaning({ ...word, fr: ['tu'] }, 'en')).toBe('you ; thou');
  });

  it('falls back to English when French is missing or empty', () => {
    expect(meaning(word, 'fr')).toBe('you ; thou');
    expect(meaning({ ...word, fr: [] }, 'fr')).toBe('you ; thou');
  });

  it('falls back to French when English is empty (lesson words)', () => {
    expect(meaning({ ...word, en: [], fr: ['tu'] }, 'en')).toBe('tu');
    expect(meaning({ ...word, en: [] }, 'en')).toBe('');
  });
});

describe('levelName', () => {
  it('names the 7–9 band', () => {
    expect(levelName(1)).toBe('HSK 1');
    expect(levelName(7)).toBe('HSK 7–9');
  });
});

describe('messages', () => {
  it.each(LANGS)('formats parametrized messages in %s', (lang) => {
    const t = messages[lang];
    expect(t.summary(3, 5)).toContain('3 / 5');
    expect(t.imported(42)).toContain('42');
    expect(t.imported(1)).not.toMatch(/1 \w+s\b/);
    expect(t.loadError('HTTP 404')).toContain('HTTP 404');
    expect(t.lessonImported(12, 0)).toContain('12');
    expect(t.lessonImported(12, 0)).not.toMatch(/\(/);
    expect(t.lessonImported(12, 2)).toContain('2');
    expect(t.lessonImported(1, 1)).not.toMatch(/1 \w+s\b/);
    expect(t.wordCount(1)).not.toMatch(/s$/);
    expect(t.wordCount(3)).toMatch(/s$/);
  });
});
