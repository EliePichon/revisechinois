<script lang="ts">
  import { type Lang, LANGS, levelName, type Messages, messages } from '../lib/i18n.ts';
  import type { Lesson } from '../lib/lesson.ts';
  import { MAX_LEVEL, type Progress } from '../lib/srs.ts';
  import { type Backup, parseBackup, serializeBackup, type Settings } from '../lib/store.ts';

  interface Props {
    t: Messages;
    settings: Settings;
    progress: Progress;
    lessons: Lesson[];
    onsettings: (settings: Settings) => void;
    onrestore: (backup: Backup) => void;
    onback: () => void;
  }
  const { t, settings, progress, lessons, onsettings, onrestore, onback }: Props = $props();

  const levels = Array.from({ length: MAX_LEVEL }, (_, i) => i + 1);
  let status = $state('');

  function exportBackup() {
    const blob = new Blob([serializeBackup({ progress, settings, lessons })], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `revisechinois-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function importBackup(e: Event & { currentTarget: HTMLInputElement }) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    const backup = parseBackup(await file.text(), settings.lang);
    input.value = '';
    if (!backup) {
      status = t.importFailed;
      return;
    }
    onrestore(backup);
    status = messages[backup.settings.lang].imported(Object.keys(backup.progress).length);
  }
</script>

<h1>{t.settings}</h1>

<label class="field">
  <span>{t.language}</span>
  <select
    value={settings.lang}
    onchange={(e) => {
      onsettings({ ...settings, lang: e.currentTarget.value as Lang });
    }}
  >
    {#each LANGS as l (l)}
      <option value={l}>{messages[l].langName}</option>
    {/each}
  </select>
</label>

<label class="field">
  <span>{t.startLevel}</span>
  <select
    value={settings.startLevel}
    onchange={(e) => {
      onsettings({ ...settings, startLevel: Number(e.currentTarget.value) });
    }}
  >
    {#each levels as l (l)}
      <option value={l}>{levelName(l)}</option>
    {/each}
  </select>
  <small>{t.startLevelHelp}</small>
</label>

<section>
  <h2>{t.backup}</h2>
  <button onclick={exportBackup}>{t.exportProgress}</button>
  <label class="field">
    <span>{t.importProgress}</span>
    <input type="file" accept="application/json,.json" onchange={importBackup} />
  </label>
  {#if status}<p role="status">{status}</p>{/if}
</section>

<button class="primary" onclick={onback}>{t.back}</button>
