<script lang="ts">
  import { levelName, type Messages } from '../lib/i18n.ts';
  import { currentStep, levelStats } from '../lib/session.ts';
  import type { Progress, Word } from '../lib/srs.ts';

  interface Props {
    t: Messages;
    words: Word[];
    progress: Progress;
    onstart: () => void;
    onlessons: () => void;
    onsettings: () => void;
  }
  const { t, words, progress, onstart, onlessons, onsettings }: Props = $props();

  const stats = $derived(levelStats(words, progress));
  const step = $derived(currentStep(words, progress));
</script>

<h1>ReviseChinois</h1>

{#if step[0]}
  <section>
    <h2>{t.currentStep} · {levelName(step[0].l)}</h2>
    <p class="step hanzi" lang="zh">{step.map((w) => w.h).join(' ')}</p>
  </section>
{/if}
<button class="primary" onclick={onstart}>{t.start}</button>

<section>
  <h2>{t.progress}</h2>
  {#each stats as s (s.level)}
    <label class="level">
      <span>{levelName(s.level)}</span>
      <progress max={s.total} value={s.learned}></progress>
      <span>{s.learned} / {s.total}</span>
    </label>
  {/each}
</section>

<button class="secondary" onclick={onlessons}>{t.lessons}</button>
<button class="secondary" onclick={onsettings}>{t.settings}</button>
