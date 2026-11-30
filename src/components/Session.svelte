<script lang="ts">
  import { type Lang, meaning, type Messages } from '../lib/i18n.ts';
  import type { Puzzle } from '../lib/session.ts';
  import { type Progress, record, type Word } from '../lib/srs.ts';
  import Mcq from './Mcq.svelte';
  import PairGrid from './PairGrid.svelte';
  import TypeIn from './TypeIn.svelte';

  interface Props {
    t: Messages;
    lang: Lang;
    puzzles: Puzzle[];
    progress: Progress;
    onprogress: (progress: Progress) => void;
    ondone: () => void;
  }
  const { t, lang, puzzles, progress, onprogress, ondone }: Props = $props();

  type Outcome = { word: Word; correct: boolean }[];

  let index = $state(0);
  let hinted = $state(false);
  let outcome = $state<Outcome | undefined>();
  let score = $state({ correct: 0, total: 0 });
  const puzzle = $derived(puzzles[index]);
  const translation = (w: Word) => meaning(w, lang);

  function settle(results: Outcome) {
    let next = progress;
    for (const r of results) next = record(next, { ...r, hinted }, Date.now());
    onprogress(next);
    const correct = results.filter((r) => r.correct).length;
    score = { correct: score.correct + correct, total: score.total + results.length };
    outcome = results;
  }

  function single(word: Word) {
    return (correct: boolean) => {
      settle([{ word, correct }]);
    };
  }

  function advance() {
    index++;
    hinted = false;
    outcome = undefined;
  }
</script>

{#if puzzle}
  <p class="counter">{index + 1} / {puzzles.length}</p>
  {#key index}
    {#if puzzle.kind === 'mcq'}
      <Mcq dir={puzzle.dir} word={puzzle.word} choices={puzzle.choices} onanswer={single(puzzle.word)} />
    {:else if puzzle.kind === 'pairs'}
      <PairGrid words={puzzle.words} right={puzzle.right} onanswer={settle} />
    {:else}
      <TypeIn {t} word={puzzle.word} onanswer={single(puzzle.word)} />
    {/if}
  {/key}

  {#if outcome}
    <ul class="feedback">
      {#each outcome as r (r.word.h + r.word.p)}
        <li class:good={r.correct} class:bad={!r.correct}>
          <span>{r.correct ? '✓' : '✗'}</span>
          <span class="hanzi" lang="zh">{r.word.h}</span>
          <span>{r.word.p}</span>
          <span class="meaning">{translation(r.word)}</span>
        </li>
      {/each}
    </ul>
    <button class="primary" onclick={advance}>{t.next}</button>
  {:else if puzzle.kind !== 'pairs'}
    {#if hinted}
      <p class="meaning">{translation(puzzle.word)}</p>
    {:else}
      <button
        class="hint"
        onclick={() => {
          hinted = true;
        }}
      >
        {t.hint}
      </button>
    {/if}
  {/if}
{:else}
  <p class="summary">{t.summary(score.correct, score.total)}</p>
  <button class="primary" onclick={ondone}>{t.back}</button>
{/if}
