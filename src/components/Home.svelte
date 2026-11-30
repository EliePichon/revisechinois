<script lang="ts">
  import { currentStep, levelStats } from '../lib/session.ts';
  import type { Progress, Word } from '../lib/srs.ts';

  interface Props {
    words: Word[];
    progress: Progress;
    onstart: () => void;
  }
  const { words, progress, onstart }: Props = $props();

  const stats = $derived(levelStats(words, progress));
  const step = $derived(currentStep(words, progress));
  const levelName = (l: number) => (l === 7 ? 'HSK 7–9' : `HSK ${String(l)}`);
</script>

<h1>ReviseChinois</h1>

{#if step[0]}
  <section>
    <h2>Étape en cours · {levelName(step[0].l)}</h2>
    <p class="step hanzi" lang="zh">{step.map((w) => w.h).join(' ')}</p>
  </section>
{/if}
<button class="primary" onclick={onstart}>Commencer</button>

<section>
  <h2>Progression</h2>
  {#each stats as s (s.level)}
    <label class="level">
      <span>{levelName(s.level)}</span>
      <progress max={s.total} value={s.learned}></progress>
      <span>{s.learned} / {s.total}</span>
    </label>
  {/each}
</section>
