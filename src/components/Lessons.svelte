<script lang="ts">
  import type { Lang, Messages } from '../lib/i18n.ts';
  import { type Lesson, lessonWords, organizeLessons, type parseLesson } from '../lib/lesson.ts';
  import { wordStats } from '../lib/session.ts';
  import type { Progress, Word } from '../lib/srs.ts';
  import LessonImport from './LessonImport.svelte';
  import LessonList from './LessonList.svelte';

  interface Props {
    t: Messages;
    lang: Lang;
    hsk: readonly Word[];
    progress: Progress;
    lessons: Lesson[];
    shared: ReturnType<typeof parseLesson>;
    onimport: (lesson: Lesson) => void;
    onfolder: (title: string, folder: string) => void;
    ondelete: (title: string) => void;
    onstudy: (lesson: Lesson) => void;
    onback: () => void;
  }
  const { t, lang, hsk, progress, lessons, shared, onimport, onfolder, ondelete, onstudy, onback }: Props =
    $props();

  let status = $state('');
  const onstatus = (message: string) => {
    status = message;
  };

  // ponytail: lessonWords rebuilds the HSK index per call; memoize the index if long lists get slow
  const statsOf = (lesson: Lesson) => wordStats(lessonWords(lesson, hsk), progress);
  const shelf = $derived(
    organizeLessons(lessons, (lesson) => {
      const s = statsOf(lesson);
      return s.mastered === s.total;
    }),
  );
  const flat = $derived(shelf.folders.length === 1 && shelf.folders[0]?.[0] === '');
  const folderNames = $derived([...new Set(lessons.flatMap((l) => (l.folder ? [l.folder] : [])))]);
</script>

<h1>{t.lessons}</h1>

{#if lessons.length === 0}
  <p>{t.noLessons}</p>
{/if}
{#each shelf.folders as [name, items] (name)}
  {#if flat}
    <LessonList {t} lessons={items} {statsOf} {onstudy} {onfolder} {ondelete} {onstatus} />
  {:else}
    <details class="folder" open>
      <summary>{name || t.noFolder} ({items.length})</summary>
      <LessonList {t} lessons={items} {statsOf} {onstudy} {onfolder} {ondelete} {onstatus} />
    </details>
  {/if}
{/each}
{#if shelf.mastered.length > 0}
  <details class="folder">
    <summary>{t.masteredLessons(shelf.mastered.length)}</summary>
    <LessonList {t} lessons={shelf.mastered} {statsOf} {onstudy} {onfolder} {ondelete} {onstatus} />
  </details>
{/if}
<datalist id="folders">
  {#each folderNames as name (name)}<option value={name}></option>{/each}
</datalist>

{#if status}<p role="status">{status}</p>{/if}

<LessonImport {t} {lang} {hsk} {shared} {onimport} />

<button class="primary" onclick={onback}>{t.back}</button>
