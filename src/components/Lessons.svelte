<script lang="ts">
  import type { Messages } from '../lib/i18n.ts';
  import { type Lesson, parseLesson } from '../lib/lesson.ts';

  interface Props {
    t: Messages;
    lessons: Lesson[];
    onimport: (lesson: Lesson) => void;
    ondelete: (title: string) => void;
    onstudy: (lesson: Lesson) => void;
    onback: () => void;
  }
  const { t, lessons, onimport, ondelete, onstudy, onback }: Props = $props();

  let status = $state('');

  async function importLesson(e: Event & { currentTarget: HTMLInputElement }) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    let data: unknown;
    try {
      data = JSON.parse(await file.text());
    } catch {
      data = undefined;
    }
    input.value = '';
    const parsed = parseLesson(data);
    if (!parsed) {
      status = t.lessonInvalid;
      return;
    }
    onimport(parsed.lesson);
    status = t.lessonImported(parsed.lesson.words.length, parsed.skipped);
  }
</script>

<h1>{t.lessons}</h1>

<label class="field">
  <span>{t.importLesson}</span>
  <input type="file" accept="application/json,.json" onchange={importLesson} />
</label>
{#if status}<p role="status">{status}</p>{/if}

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
            ondelete(lesson.title);
          }}
        >
          {t.remove}
        </button>
      </li>
    {/each}
  </ul>
{/if}

<button class="primary" onclick={onback}>{t.back}</button>
