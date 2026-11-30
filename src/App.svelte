<script lang="ts">
  import Home from './components/Home.svelte';
  import Session from './components/Session.svelte';
  import { parseWords } from './lib/hsk.ts';
  import { buildPuzzles, pickWords, type Puzzle } from './lib/session.ts';
  import type { Progress, Word } from './lib/srs.ts';
  import { loadProgress, saveProgress } from './lib/store.ts';

  const LEVELS = [1, 2, 3, 4, 5, 6, 7];

  async function loadLevel(level: number): Promise<Word[]> {
    const res = await fetch(`${import.meta.env.BASE_URL}data/hsk${String(level)}.json`);
    if (!res.ok) throw new Error(`hsk${String(level)}.json: HTTP ${String(res.status)}`);
    return parseWords(await res.json());
  }

  const loading = Promise.all(LEVELS.map(loadLevel)).then((lists) => lists.flat());

  // crypto rather than Math.random (sonarjs/pseudo-random); not security-relevant here
  const rng = () => (crypto.getRandomValues(new Uint32Array(1))[0] ?? 0) / 2 ** 32;

  let progress = $state<Progress>(loadProgress());
  let puzzles = $state<Puzzle[] | undefined>();

  function start(words: Word[]) {
    const picked = pickWords(words, progress, Date.now());
    puzzles = buildPuzzles(picked, { progress, pool: words, rng });
  }

  function update(next: Progress) {
    progress = next;
    saveProgress(next);
  }
</script>

<main>
  {#await loading}
    <p>Chargement…</p>
  {:then words}
    {#if puzzles}
      <Session
        {puzzles}
        {progress}
        onprogress={update}
        ondone={() => {
          puzzles = undefined;
        }}
      />
    {:else}
      <Home
        {words}
        {progress}
        onstart={() => {
          start(words);
        }}
      />
    {/if}
  {:catch e}
    <p>Erreur de chargement : {String(e)}</p>
  {/await}
</main>
