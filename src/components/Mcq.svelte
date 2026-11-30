<script lang="ts">
  import { type Word, wordKey } from '../lib/srs.ts';

  interface Props {
    dir: 'h2p' | 'p2h';
    word: Word;
    choices: Word[];
    onanswer: (correct: boolean) => void;
  }
  const { dir, word, choices, onanswer }: Props = $props();

  let picked = $state<Word | undefined>();
  const prompt = $derived(dir === 'h2p' ? word.h : word.p);
  const label = (w: Word) => (dir === 'h2p' ? w.p : w.h);
  const isAnswer = (w: Word) => wordKey(w) === wordKey(word);

  function pick(w: Word) {
    if (picked) return;
    picked = w;
    onanswer(isAnswer(w));
  }
</script>

<p class="prompt" class:hanzi={dir === 'h2p'} lang={dir === 'h2p' ? 'zh' : undefined}>{prompt}</p>
<div class="choices">
  {#each choices as c (wordKey(c))}
    <button
      class:hanzi={dir === 'p2h'}
      class:good={picked && isAnswer(c)}
      class:bad={picked === c && !isAnswer(c)}
      lang={dir === 'p2h' ? 'zh' : undefined}
      disabled={picked !== undefined}
      onclick={() => {
        pick(c);
      }}
    >
      {label(c)}
    </button>
  {/each}
</div>
