import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { parseWords } from './hsk.ts';
import {
  extractJson,
  type Lesson,
  lessonWords,
  organizeLessons,
  parseLesson,
  parseLessons,
  pinyinWarnings,
} from './lesson.ts';
import { MAX_LEVEL, type Word } from './srs.ts';

const papa = { h: '爸爸', p: 'bàba', fr: ['papa'] };
const lesson = (words: unknown[]) => ({ version: 1, title: 'L1', words });

describe('parseLesson', () => {
  it('accepts the documented example without skipping any word', () => {
    const example: unknown = JSON.parse(readFileSync('docs/lesson-example.json', 'utf8'));
    const parsed = parseLesson(example);
    expect(parsed?.skipped).toBe(0);
    expect(parsed?.lesson.words).toHaveLength(16);
  });

  it('trims fields, drops empty senses and extra fields', () => {
    const raw = { h: ' 你好 ', p: ' nǐ   hǎo ', en: [' hello ', ''], fr: [], x: 1 };
    expect(parseLesson({ ...lesson([raw]), title: ' T ' })).toEqual({
      lesson: { title: 'T', words: [{ h: '你好', p: 'nǐ hǎo', en: ['hello'] }] },
      skipped: 0,
    });
  });

  it('skips invalid words and merges duplicates', () => {
    const bad = [
      { ...papa, h: 'abc' },
      { ...papa, h: '一二三四五' },
      { ...papa, h: '你好！' },
      { ...papa, p: 'ba4ba' },
      { ...papa, p: ' ' },
      { ...papa, fr: 'papa' },
      { ...papa, en: [1] },
      { h: '爸爸', p: 'bàba', fr: [' '] },
      null,
    ];
    const parsed = parseLesson(lesson([papa, { ...papa, fr: ['père'] }, ...bad]));
    expect(parsed).toEqual({ lesson: { title: 'L1', words: [papa] }, skipped: bad.length });
  });

  it('rejects unusable lessons', () => {
    expect(parseLesson(null)).toBeUndefined();
    expect(parseLesson({ ...lesson([papa]), version: 2 })).toBeUndefined();
    expect(parseLesson({ ...lesson([papa]), title: ' ' })).toBeUndefined();
    expect(parseLesson({ ...lesson([papa]), words: {} })).toBeUndefined();
    expect(parseLesson(lesson([{ h: 'x' }]))).toBeUndefined();
  });
});

describe('parseLessons', () => {
  it('keeps stored lessons (no version), drops broken ones', () => {
    const stored: Lesson = { title: 'L1', words: [papa] };
    expect(parseLessons([stored, { title: 'L2', words: [] }, 'x'])).toEqual([stored]);
    expect(parseLessons({})).toEqual([]);
  });

  it('keeps a non-empty folder, trimmed', () => {
    const [kept, blank, wrong] = parseLessons([
      { title: 'A', words: [papa], folder: ' Manuel 1 ' },
      { title: 'B', words: [papa], folder: ' ' },
      { title: 'C', words: [papa], folder: 3 },
    ]);
    expect(kept?.folder).toBe('Manuel 1');
    expect(blank && 'folder' in blank).toBe(false);
    expect(wrong && 'folder' in wrong).toBe(false);
  });
});

describe('organizeLessons', () => {
  const l = (title: string, folder?: string): Lesson => ({
    title,
    words: [papa],
    ...(folder ? { folder } : {}),
  });

  it('groups by folder, no folder first, import order kept, mastered set apart', () => {
    const lessons = [l('1', 'Z'), l('2'), l('3', 'A'), l('4', 'Z'), l('5', 'A')];
    const shelf = organizeLessons(lessons, (x) => x.title === '5');
    expect(shelf.folders.map(([name, ls]) => [name, ls.map((x) => x.title)])).toEqual([
      ['', ['2']],
      ['A', ['3']],
      ['Z', ['1', '4']],
    ]);
    expect(shelf.mastered.map((x) => x.title)).toEqual(['5']);
  });
});

const hsk: Word[] = [
  { h: '爸爸', p: 'bàba', l: 1, en: ['dad'] },
  { h: '还有', p: 'hái yǒu', l: 1, en: ['also'], fr: ['aussi'] },
  { h: '一起', p: 'yīqǐ', l: 2, en: ['together'] },
  { h: '不要', p: 'bùyào', l: 2, en: ["don't"] },
];
/** Courses print 一 and 不 with tone sandhi; HSK lists citation tones. */
const sandhi = [
  { h: '一起', p: 'yìqǐ', fr: ['ensemble'] },
  { h: '不要', p: 'Búyào', fr: ['ne pas'] },
];

describe('lessonWords', () => {
  it('takes HSK pinyin and level on a loose match, lesson senses first', () => {
    const words = lessonWords({ title: 'L', words: [papa, { h: '还有', p: 'Háiyǒu', en: ['still'] }] }, hsk);
    expect(words).toEqual([
      { h: '爸爸', p: 'bàba', l: 1, en: ['dad'], fr: ['papa'] },
      { h: '还有', p: 'hái yǒu', l: 1, en: ['still'], fr: ['aussi'] },
    ]);
  });

  it('matches 一 and 不 written with tone sandhi to their HSK citation form', () => {
    const words = lessonWords({ title: 'L', words: sandhi }, hsk);
    expect(words.map((w) => [w.p, w.l])).toEqual([
      ['yīqǐ', 2],
      ['bùyào', 2],
    ]);
  });

  it('gives level 0 to words outside HSK', () => {
    const words = lessonWords({ title: 'L', words: [{ h: '全家福', p: 'quánjiāfú', fr: ['photo'] }] }, hsk);
    expect(words).toEqual([{ h: '全家福', p: 'quánjiāfú', l: 0, en: [], fr: ['photo'] }]);
  });
});

describe('extractJson', () => {
  it('reads JSON wrapped in fences or prose', () => {
    expect(extractJson('Voici :\n```json\n{"a": 1}\n```\nBonne révision !')).toEqual({ a: 1 });
  });

  it('returns undefined without valid JSON', () => {
    expect(extractJson('')).toBeUndefined();
    expect(extractJson('} {')).toBeUndefined();
    expect(extractJson('{"a": }')).toBeUndefined();
  });
});

describe('pinyinWarnings', () => {
  it('flags HSK hanzi with another pinyin, ignores matches and words outside HSK', () => {
    const words = [papa, { h: '还有', p: 'háiyòu', fr: ['x'] }, { h: '全家福', p: 'quánjiāfú', fr: ['y'] }];
    expect(pinyinWarnings({ title: 'L', words }, hsk)).toEqual([
      { h: '还有', p: 'háiyòu', hsk: ['hái yǒu'] },
    ]);
  });

  it('does not flag tone sandhi of 一 and 不', () => {
    expect(pinyinWarnings({ title: 'L', words: sandhi }, hsk)).toEqual([]);
  });
});

describe('real LLM answers (fixtures/lessons) against the HSK data', () => {
  const allHsk = Array.from({ length: MAX_LEVEL }, (_, i) =>
    parseWords(JSON.parse(readFileSync(`public/data/hsk${String(i + 1)}.json`, 'utf8'))),
  ).flat();
  const read = (name: string) => parseLesson(JSON.parse(readFileSync(`fixtures/lessons/${name}`, 'utf8')));

  it.each([
    // course with a vocabulary list (生词 12 个): exactly that list, all HSK
    { name: 'hsk4-l5-llm.json', count: 12, outside: 0, warned: [] },
    // course without a list, older "every word" prompt; 合同 hétong vs HSK hétóng is a real variant
    { name: 's08-llm.json', count: 181, outside: 23, warned: ['合同'] },
  ])(
    '$name: nothing skipped, sandhi matched, only real variants flagged',
    ({ name, count, outside, warned }) => {
      const parsed = read(name);
      expect(parsed?.skipped).toBe(0);
      const lesson = parsed?.lesson ?? { title: '', words: [] };
      expect(lesson.words).toHaveLength(count);
      expect(lessonWords(lesson, allHsk).filter((w) => w.l === 0)).toHaveLength(outside);
      expect(pinyinWarnings(lesson, allHsk).map((w) => w.h)).toEqual(warned);
    },
  );
});
