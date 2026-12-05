<script lang="ts">
  import type { Lang, Messages } from '../lib/i18n.ts';
  import type { Lesson, parseLesson } from '../lib/lesson.ts';
  import { encodeLesson, SHARE_PREFIX } from '../lib/share.ts';
  import type { Word } from '../lib/srs.ts';
  import LessonImport from './LessonImport.svelte';

  interface Props {
    t: Messages;
    lang: Lang;
    hsk: readonly Word[];
    lessons: Lesson[];
    shared: ReturnType<typeof parseLesson>;
    onimport: (lesson: Lesson) => void;
    ondelete: (title: string) => void;
    onstudy: (lesson: Lesson) => void;
    onback: () => void;
  }
  const { t, lang, hsk, lessons, shared, onimport, ondelete, onstudy, onback }: Props = $props();

  let status = $state('');

  async function share(lesson: Lesson) {
    const url = `${location.origin}${location.pathname}${SHARE_PREFIX}${await encodeLesson(lesson)}`;
    const data = { title: lesson.title, url };
    if ('canShare' in navigator && navigator.canShare(data)) {
      await navigator.share(data).catch(() => undefined); // cancelled by the user
      return;
    }
    await navigator.clipboard.writeText(url);
    status = t.linkCopied;
  }
</script>

<h1>{t.lessons}</h1>

{#if lessons.length === 0}
  <p>{t.noLessons}</p>
{:else}
  <ul class="lessons">
    {#each lessons as lesson (lesson.title)}
      <li>
        <span class="title">{lesson.title}</span>
        <small>{t.wordCount(lesson.words.length)}</small>
        <button
          onclick={() => {
            onstudy(lesson);
          }}
        >
          {t.study}
        </button>
        <button
          class="secondary"
          onclick={() => {
            void share(lesson);
          }}
        >
          {t.share}
        </button>
        <button
          class="secondary"
          onclick={() => {
            ondelete(lesson.title);
          }}
        >
          {t.remove}
        </button>
      </li>
    {/each}
  </ul>
{/if}

{#if status}<p role="status">{status}</p>{/if}

<LessonImport {t} {lang} {hsk} {shared} {onimport} />

<button class="primary" onclick={onback}>{t.back}</button>
