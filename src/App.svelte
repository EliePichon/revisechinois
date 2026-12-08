<script lang="ts">
  import Home from './components/Home.svelte';
  import Lessons from './components/Lessons.svelte';
  import Session from './components/Session.svelte';
  import SettingsView from './components/Settings.svelte';
  import { parseWords } from './lib/hsk.ts';
  import { detectLang, messages } from './lib/i18n.ts';
  import { type Lesson, lessonWords, parseLesson } from './lib/lesson.ts';
  import { buildPuzzles, pickLessonWords, pickWords, type Puzzle } from './lib/session.ts';
  import { decodeLesson, SHARE_PREFIX } from './lib/share.ts';
  import { applyStartLevel, MAX_LEVEL, type Progress, type Word } from './lib/srs.ts';
  import {
    type Backup,
    loadLessons,
    loadProgress,
    loadSettings,
    saveLessons,
    saveProgress,
    saveSettings,
    type Settings,
  } from './lib/store.ts';

  const LEVELS = Array.from({ length: MAX_LEVEL }, (_, i) => i + 1);

  async function loadLevel(level: number): Promise<Word[]> {
    const res = await fetch(`${import.meta.env.BASE_URL}data/hsk${String(level)}.json`);
    if (!res.ok) throw new Error(`hsk${String(level)}.json: HTTP ${String(res.status)}`);
    return parseWords(await res.json());
  }

  const loading = Promise.all(LEVELS.map(loadLevel)).then((lists) => lists.flat());

  // crypto rather than Math.random (sonarjs/pseudo-random); not security-relevant here
  const rng = () => (crypto.getRandomValues(new Uint32Array(1))[0] ?? 0) / 2 ** 32;

  let progress = $state<Progress>(loadProgress());
  let settings = $state<Settings>(loadSettings(detectLang(navigator.language)));
  let lessons = $state<Lesson[]>(loadLessons());
  let view = $state<'home' | 'session' | 'settings' | 'lessons'>('home');
  let puzzles = $state<Puzzle[]>([]);
  const t = $derived(messages[settings.lang]);
  let shared = $state<ReturnType<typeof parseLesson>>();

  // share link: preview the lesson carried in the URL, then drop it from the address bar
  if (location.hash.startsWith(SHARE_PREFIX)) {
    void decodeLesson(location.hash.slice(SHARE_PREFIX.length)).then((data) => {
      shared = parseLesson(data);
      view = 'lessons';
    });
    history.replaceState(null, '', location.pathname + location.search);
  }

  $effect(() => {
    document.documentElement.lang = settings.lang;
  });

  function start(picked: Word[], pool: Word[]) {
    puzzles = buildPuzzles(picked, { progress, pool, rng });
    view = 'session';
  }

  function startLesson(lesson: Lesson, words: Word[]) {
    const own = lessonWords(lesson, words);
    start(pickLessonWords(own, progress, Date.now()), [...words, ...own]);
  }

  function withFolder(lesson: Lesson, folder: string): Lesson {
    const { title, words } = lesson;
    return folder ? { title, words, folder } : { title, words };
  }

  function updateLessons(next: Lesson[]) {
    lessons = next;
    saveLessons(next);
  }

  function update(next: Progress) {
    progress = next;
    saveProgress(next);
  }

  function changeSettings(next: Settings, words: Word[]) {
    if (next.startLevel !== settings.startLevel) {
      update(applyStartLevel(progress, words, { level: next.startLevel, now: Date.now(), rng }));
    }
    settings = next;
    saveSettings(next);
  }

  function restore(backup: Backup) {
    update(backup.progress);
    if (backup.lessons) updateLessons(backup.lessons);
    settings = backup.settings;
    saveSettings(backup.settings);
  }

  const home = () => {
    view = 'home';
  };
</script>

<main>
  {#await loading}
    <p>{t.loading}</p>
  {:then words}
    {#if view === 'session'}
      <Session {t} lang={settings.lang} {puzzles} {progress} onprogress={update} ondone={home} />
    {:else if view === 'settings'}
      <SettingsView
        {t}
        {settings}
        {progress}
        {lessons}
        onsettings={(next: Settings) => {
          changeSettings(next, words);
        }}
        onrestore={restore}
        onback={home}
      />
    {:else if view === 'lessons'}
      <Lessons
        {t}
        lang={settings.lang}
        hsk={words}
        {progress}
        {lessons}
        {shared}
        onimport={(lesson: Lesson) => {
          // same title = new version of the lesson, kept in its folder
          const folder = lessons.find((l) => l.title === lesson.title)?.folder;
          const next = folder ? { ...lesson, folder } : lesson;
          updateLessons([...lessons.filter((l) => l.title !== lesson.title), next]);
          shared = undefined;
        }}
        onfolder={(title: string, folder: string) => {
          updateLessons(lessons.map((l) => (l.title === title ? withFolder(l, folder) : l)));
        }}
        ondelete={(title: string) => {
          updateLessons(lessons.filter((l) => l.title !== title));
        }}
        onstudy={(lesson: Lesson) => {
          startLesson(lesson, words);
        }}
        onback={home}
      />
    {:else}
      <Home
        {t}
        {words}
        {progress}
        onstart={() => {
          start(pickWords(words, progress, Date.now()), words);
        }}
        onlessons={() => {
          view = 'lessons';
        }}
        onsettings={() => {
          view = 'settings';
        }}
      />
    {/if}
  {:catch e}
    <p>{t.loadError(String(e))}</p>
  {/await}
</main>
