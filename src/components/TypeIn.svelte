<script lang="ts">
  import type { Messages } from '../lib/i18n.ts';
  import type { Word } from '../lib/srs.ts';

  interface Props {
    t: Messages;
    word: Word;
    onanswer: (correct: boolean) => void;
  }
  const { t, word, onanswer }: Props = $props();

  let value = $state('');
  let done = $state(false);

  function submit(e: SubmitEvent) {
    e.preventDefault();
    if (done || value.trim() === '') return;
    done = true;
    onanswer(value.trim() === word.h);
  }

  // copy-paste would defeat the exercise: the word must be typed through a pinyin IME
  const block = (e: Event) => {
    e.preventDefault();
  };
</script>

<p class="prompt hanzi" lang="zh">{word.h}</p>
<form onsubmit={submit}>
  <input
    bind:value
    lang="zh"
    aria-label={t.typeWord}
    autocomplete="off"
    autocapitalize="off"
    spellcheck="false"
    disabled={done}
    onpaste={block}
    ondrop={block}
  />
  <button type="submit" disabled={done}>{t.submit}</button>
</form>
