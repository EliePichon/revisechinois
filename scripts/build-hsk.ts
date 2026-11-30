// Builds public/data/hsk{1..7}.json — [{h, p, l, en[]}] per level, sorted by frequency.
// Words, pinyin, level: official HSK 3.0 list (ivankra/hsk30, MIT). Level "7-9" → 7.
// English meanings + frequency rank: drkameleon/complete-hsk-vocabulary (MIT), matched on hanzi + pinyin.
// `fr` is added by step 6.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const HSK30 =
  'https://raw.githubusercontent.com/ivankra/hsk30/4ff9e3915ce87baaecd7ebe263085573a4ea3192/hsk30.csv';
const DICT =
  'https://raw.githubusercontent.com/drkameleon/complete-hsk-vocabulary/7ac65bf1a6387d35f1ade478906172a19311c7f9/complete.min.json';
const MAX_CHARS = 3;

interface DictEntry {
  s: string;
  q: number;
  f: { i: { y: string }; m: string[] }[];
}
interface Word {
  h: string;
  p: string;
  l: number;
  en: string[];
}

const norm = (p: string): string =>
  p
    .replace(/u:/g, 'ü')
    .replace(/[\s'’˙\d-]/g, '')
    .toLowerCase();
// tone marks dropped: official list and CEDICT disagree on neutral tones (学生 xuéshēng / xuésheng)
const toneless = (p: string): string => norm(p).normalize('NFD').replace(/\p{M}/gu, '');
const NOTE = /^(surname |also pr\.|colloquial pr\.|(old |unofficial )?variant of)/i;
const isStr = (v: unknown): v is string => typeof v === 'string' && v.length > 0;

async function get(url: string): Promise<Response> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${String(res.status)} for ${url}`);
  return res;
}

function checkDict(e: unknown): DictEntry {
  const x = e as DictEntry;
  const ok =
    isStr(x.s) &&
    typeof x.q === 'number' &&
    Array.isArray(x.f) &&
    x.f.every((f) => isStr(f.i.y) && Array.isArray(f.m) && f.m.every(isStr));
  if (!ok) throw new Error(`Bad dict entry: ${JSON.stringify(e)}`);
  return x;
}

// Best-matching forms: exact pinyin, else same pinyin ignoring tones, else every form
// (official reading absent from CEDICT: 血 xiě, 壳 ké).
function meaningForms(entry: DictEntry | undefined, p: string): DictEntry['f'] {
  const all = entry?.f ?? [];
  const exact = all.filter((f) => norm(f.i.y) === norm(p));
  if (exact.length > 0) return exact;
  const loose = all.filter((f) => toneless(f.i.y) === toneless(p));
  return loose.length > 0 ? loose : all;
}

// One official row → first variant only ("爸爸|爸" → 爸爸, "shéi/shuí" → shéi), homograph index and
// ellipsis dropped ("称1" → 称, "…极了" → 极了). First 6 CSV columns are never quoted.
function parseRow(line: string): { h: string; p: string; l: number } {
  const [, simplified, , pinyin, , level] = line.split(',', 6);
  const h = simplified?.split('|')[0]?.replace(/[\d…]/g, '');
  const p = pinyin?.split(/[|/]/)[0]?.replace(/…/g, '').trim();
  const l = level === '7-9' ? 7 : Number(level);
  if (!isStr(h) || !isStr(p) || !(l >= 1 && l <= 7)) throw new Error(`Bad HSK row: ${line}`);
  return { h, p, l };
}

const dict = ((await (await get(DICT)).json()) as unknown[]).map(checkDict);
const byHanzi = new Map(dict.map((e) => [e.s, e]));
const rows = (await (await get(HSK30)).text()).trim().split('\n').slice(1).map(parseRow);

const words = new Map<string, Word & { q: number }>();
const missing: string[] = [];
let tooLong = 0;
for (const { h, p, l } of rows) {
  const key = `${h}|${norm(p)}`;
  if (Array.from(h).length > MAX_CHARS) tooLong++;
  else if (!words.has(key)) {
    // same hanzi+pinyin listed twice (different POS) → keep lowest level
    const entry = byHanzi.get(h) ?? byHanzi.get(h.replace(/儿$/, '')); // erhua: 笑话儿 → 笑话
    const all = [...new Set(meaningForms(entry, p).flatMap((f) => f.m))];
    const real = all.filter((m) => !NOTE.test(m)); // drop "surname Huan", "also pr. [shuí]" when real meanings remain
    const en = real.length > 0 ? real : all;
    if (en.length === 0) missing.push(`${h} ${p}`);
    words.set(key, { h, p, l, en, q: entry?.q ?? Infinity });
  }
}

const sorted = [...words.values()].sort((a, b) => a.q - b.q);
for (let l = 1; l <= 7; l++) {
  const file = `public/data/hsk${String(l)}.json`;
  // keep FR from scripts/translate-fr.ts across rebuilds (generated once, costly)
  const old = existsSync(file)
    ? (JSON.parse(readFileSync(file, 'utf8')) as { h: string; p: string; fr?: string[] }[])
    : [];
  const fr = new Map(old.map((w) => [`${w.h}|${w.p}`, w.fr]));
  const level = sorted
    .filter((w) => w.l === l)
    .map(({ h, p, en }) => {
      const f = fr.get(`${h}|${p}`);
      return f ? { h, p, l, en, fr: f } : { h, p, l, en };
    });
  writeFileSync(file, `[\n${level.map((w) => JSON.stringify(w)).join(',\n')}\n]\n`);
  console.log(`HSK ${String(l)}: ${String(level.length)} words`);
}
console.log(
  `${String(rows.length)} rows, ${String(tooLong)} skipped (>${String(MAX_CHARS)} chars), ${String(missing.length)} without EN:`,
);
console.log(missing.join(', '));
