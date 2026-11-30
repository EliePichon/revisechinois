<script lang="ts">
  // ponytail: placeholder proving data + base path work; replaced by Home.svelte at step 3
  const count = fetch(`${import.meta.env.BASE_URL}data/hsk1.json`)
    .then((r) => r.json() as Promise<unknown[]>)
    .then((words) => words.length);
</script>

<h1>ReviseChinois</h1>
{#await count}
  <p>…</p>
{:then n}
  <p>HSK 1 : {n} mots</p>
{:catch e}
  <p>Erreur : {String(e)}</p>
{/await}
