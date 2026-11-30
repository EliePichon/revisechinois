<script lang="ts">
  import { SvelteSet } from 'svelte/reactivity';

  import { type Word, wordKey } from '../lib/srs.ts';

  interface Props {
    words: Word[];
    right: Word[];
    onanswer: (results: { word: Word; correct: boolean }[]) => void;
  }
  const { words, right, onanswer }: Props = $props();

  let selected = $state<Word | undefined>();
  let wrongPick = $state<Word | undefined>();
  const matched = new SvelteSet<string>();
  const failed = new SvelteSet<string>();

  function pickRight(w: Word) {
    if (!selected || matched.has(wordKey(w))) return;
    const key = wordKey(selected);
    if (key === wordKey(w)) {
      matched.add(key);
      selected = undefined;
      wrongPick = undefined;
      if (matched.size === words.length) {
        onanswer(words.map((x) => ({ word: x, correct: !failed.has(wordKey(x)) })));
      }
    } else {
      failed.add(key);
      wrongPick = w;
    }
  }
</script>

<div class="pairs">
  <div class="col">
    {#each words as w (wordKey(w))}
      <button
        class="hanzi"
        lang="zh"
        class:selected={selected === w}
        class:good={matched.has(wordKey(w))}
        disabled={matched.has(wordKey(w))}
        onclick={() => {
          selected = w;
          wrongPick = undefined;
        }}
      >
        {w.h}
      </button>
    {/each}
  </div>
  <div class="col">
    {#each right as w (wordKey(w))}
      <button
        class:good={matched.has(wordKey(w))}
        class:bad={wrongPick === w}
        disabled={matched.has(wordKey(w))}
        onclick={() => {
          pickRight(w);
        }}
      >
        {w.p}
      </button>
    {/each}
  </div>
</div>
