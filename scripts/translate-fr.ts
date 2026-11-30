// Merge FR meanings into public/data/hsk*.json. Translations are written once by Claude Code
// (no API, no SDK) as `{ "h|p": ["sens", …] }` files, then validated and merged here.
// Idempotent: merging the same file twice gives the same data. Usage: npm run merge:fr -- a.json b.json
import { readFileSync, writeFileSync } from 'node:fs';

interface Entry {
  h: string;
  p: string;
  l: number;
  en: string[];
  fr?: string[];
}

const LEVELS = [1, 2, 3, 4, 5, 6, 7];
const fileOf = (l: number): string => `public/data/hsk${String(l)}.json`;
const data = new Map(LEVELS.map((l) => [l, JSON.parse(readFileSync(fileOf(l), 'utf8')) as Entry[]]));
const byKey = new Map([...data.values()].flat().map((w) => [`${w.h}|${w.p}`, w]));

// Translation files are external data: keep non-empty string arrays of known keys only.
function clean(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const fr = value.map((m) => (typeof m === 'string' ? m.trim() : '')).filter((m) => m !== '');
  return fr.length > 0 && fr.length === value.length ? fr : undefined;
}

const rejected: string[] = [];
let merged = 0;
for (const file of process.argv.slice(2)) {
  const input = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
  for (const [key, value] of Object.entries(input)) {
    const word = byKey.get(key);
    const fr = clean(value);
    if (word && fr) {
      word.fr = fr;
      merged++;
    } else rejected.push(key);
  }
}

for (const [l, words] of data) {
  writeFileSync(fileOf(l), `[\n${words.map((w) => JSON.stringify(w)).join(',\n')}\n]\n`);
  const done = words.filter((w) => w.fr).length;
  console.log(`HSK ${String(l)}: ${String(done)} / ${String(words.length)} FR`);
}
console.log(`${String(merged)} merged, ${String(rejected.length)} rejected: ${rejected.join(', ')}`);
