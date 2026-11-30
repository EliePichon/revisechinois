<script lang="ts">
  import Home from './components/Home.svelte';
  import Session from './components/Session.svelte';
  import SettingsView from './components/Settings.svelte';
  import { parseWords } from './lib/hsk.ts';
  import { detectLang, messages } from './lib/i18n.ts';
  import { buildPuzzles, pickWords, type Puzzle } from './lib/session.ts';
  import { applyStartLevel, MAX_LEVEL, type Progress, type Word } from './lib/srs.ts';
  import { loadProgress, loadSettings, saveProgress, saveSettings, type Settings } from './lib/store.ts';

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
  let view = $state<'home' | 'session' | 'settings'>('home');
  let puzzles = $state<Puzzle[]>([]);
  const t = $derived(messages[settings.lang]);

  $effect(() => {
    document.documentElement.lang = settings.lang;
  });

  function start(words: Word[]) {
    const picked = pickWords(words, progress, Date.now());
    puzzles = buildPuzzles(picked, { progress, pool: words, rng });
    view = 'session';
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

  function restore(backup: { progress: Progress; settings: Settings }) {
    update(backup.progress);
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
        onsettings={(next: Settings) => {
          changeSettings(next, words);
        }}
        onrestore={restore}
        onback={home}
      />
    {:else}
      <Home
        {t}
        {words}
        {progress}
        onstart={() => {
          start(words);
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
