import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { loadProgress, parseProgress, saveProgress } from './store.ts';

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
});
