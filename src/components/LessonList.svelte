<script lang="ts">
  import type { Messages } from '../lib/i18n.ts';
  import type { Lesson } from '../lib/lesson.ts';
  import type { WordStats } from '../lib/session.ts';
  import { encodeLesson, SHARE_PREFIX } from '../lib/share.ts';

  interface Props {
    t: Messages;
    lessons: Lesson[];
    statsOf: (lesson: Lesson) => WordStats;
    onstudy: (lesson: Lesson) => void;
    onfolder: (title: string, folder: string) => void;
    ondelete: (title: string) => void;
    onstatus: (message: string) => void;
  }
  const { t, lessons, statsOf, onstudy, onfolder, ondelete, onstatus }: Props = $props();

  async function share(lesson: Lesson) {
    const url = `${location.origin}${location.pathname}${SHARE_PREFIX}${await encodeLesson(lesson)}`;
    const data = { title: lesson.title, url };
    if ('canShare' in navigator && navigator.canShare(data)) {
      await navigator.share(data).catch(() => undefined); // cancelled by the user
      return;
    }
    await navigator.clipboard.writeText(url);
    onstatus(t.linkCopied);
  }
</script>

<ul class="lessons">
  {#each lessons as lesson (lesson.title)}
    {@const stats = statsOf(lesson)}
    <li>
      <span class="title">{lesson.title}</span>
      <button
        onclick={() => {
          onstudy(lesson);
        }}
      >
        {t.study}
      </button>
      <progress max={stats.total} value={stats.learned}></progress>
      <small>{stats.learned} / {stats.total}</small>
      <details class="more">
        <summary>{t.moreActions}</summary>
        <label class="field">
          <span>{t.folder}</span>
          <input
            list="folders"
            value={lesson.folder ?? ''}
            onchange={(e) => {
              onfolder(lesson.title, e.currentTarget.value.trim());
            }}
          />
        </label>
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
      </details>
    </li>
  {/each}
</ul>
