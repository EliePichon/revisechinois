import { describe, expect, it } from 'vitest';

import { parseLesson } from './lesson.ts';
import { llmLinks, prompts } from './prompt.ts';
import { decodeLesson, encodeLesson } from './share.ts';

const lesson = {
  title: 'Leçon 3 — La famille',
  words: [{ h: '女儿', p: "nǚ'ér", fr: ['fille'], en: ['daughter'] }],
};

describe('share links', () => {
  it('round-trips a lesson through a URL-safe code', async () => {
    const code = await encodeLesson(lesson);
    expect(code).toMatch(/^[\w-]+$/);
    expect(parseLesson(await decodeLesson(code))).toEqual({ lesson, skipped: 0 });
  });

  it('returns undefined for a corrupt code', async () => {
    expect(await decodeLesson('not*base64')).toBeUndefined();
    expect(await decodeLesson('AAAA')).toBeUndefined();
  });
});

describe('llmLinks', () => {
  it('prefills the encoded prompt', () => {
    const [chatgpt] = llmLinks(prompts.fr);
    expect(chatgpt?.url).toBe(`https://chatgpt.com/?q=${encodeURIComponent(prompts.fr)}`);
  });
});
