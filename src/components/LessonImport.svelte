<script lang="ts">
  import type { Lang, Messages } from '../lib/i18n.ts';
  import { extractJson, type Lesson, parseLesson, pinyinWarnings } from '../lib/lesson.ts';
  import { llmLinks, prompts } from '../lib/prompt.ts';
  import type { Word } from '../lib/srs.ts';

  type Parsed = NonNullable<ReturnType<typeof parseLesson>>;

  interface Props {
    t: Messages;
    lang: Lang;
    hsk: readonly Word[];
    /** Lesson opened from a share link, shown in preview. */
    shared: Parsed | undefined;
    onimport: (lesson: Lesson) => void;
  }
  const { t, lang, hsk, shared, onimport }: Props = $props();

  let text = $state('');
  let status = $state('');
  // writable derived: starts from the shared lesson, then follows paste/file previews
  let preview = $derived<Parsed | undefined>(shared);
  const warnings = $derived(preview ? pinyinWarnings(preview.lesson, hsk) : []);
  const prompt = $derived(prompts[lang]);

  function show(raw: string) {
    preview = parseLesson(extractJson(raw));
    status = preview ? '' : t.lessonInvalid;
  }

  async function copyPrompt() {
    await navigator.clipboard.writeText(prompt);
    status = t.promptCopied;
  }

  async function readFile(e: Event & { currentTarget: HTMLInputElement }) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (file) show(await file.text());
    input.value = '';
  }

  function confirm(parsed: Parsed) {
    onimport(parsed.lesson);
    status = t.lessonImported(parsed.lesson.words.length, parsed.skipped);
    preview = undefined;
    text = '';
  }
</script>

{#if preview}
  <section class="preview">
    <h2>{preview.lesson.title}</h2>
    <p>{t.wordCount(preview.lesson.words.length)}</p>
    {#if warnings.length > 0}
      <p>{t.pinyinCheck}</p>
      <ul>
        {#each warnings as w (w.h + w.p)}
          <li lang="zh">{w.h} {w.p} → HSK {w.hsk.join(', ')}</li>
        {/each}
      </ul>
    {/if}
    <ul class="words">
      {#each preview.lesson.words as w (w.h + w.p)}
        <li>
          <span lang="zh">{w.h}</span>
          {w.p} <small>{(w[lang] ?? w.fr ?? w.en ?? []).join(' ; ')}</small>
        </li>
      {/each}
    </ul>
    <button
      class="primary"
      onclick={() => {
        if (preview) confirm(preview);
      }}
    >
      {t.confirmImport}
    </button>
    <button
      class="secondary"
      onclick={() => {
        preview = undefined;
      }}
    >
      {t.cancel}
    </button>
  </section>
{:else}
  <h2>{t.importLesson}</h2>
  <p>{t.importHelp}</p>
  <div class="actions">
    <button onclick={copyPrompt}>{t.copyPrompt}</button>
    {#each llmLinks(prompt) as link (link.name)}
      <a class="button" href={link.url} target="_blank" rel="noopener">{t.openIn(link.name)}</a>
    {/each}
  </div>
  <label class="field">
    <span>{t.pasteAnswer}</span>
    <textarea rows="5" bind:value={text}></textarea>
  </label>
  <button
    disabled={text.trim() === ''}
    onclick={() => {
      show(text);
    }}
  >
    {t.preview}
  </button>
  <label class="field">
    <span>{t.orFile}</span>
    <input type="file" accept="application/json,.json" onchange={readFile} />
  </label>
{/if}
{#if status}<p role="status">{status}</p>{/if}
