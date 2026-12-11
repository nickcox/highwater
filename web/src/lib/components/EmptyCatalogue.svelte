<script lang="ts">
  import { onMount } from 'svelte';

  interface SearchLocation {
    label: string;
    option: string;
    paths: string[];
  }

  let locations = $state<SearchLocation[] | null>(null);
  let failed = $state(false);
  onMount(() => {
    const controller = new AbortController();
    void fetch('/api/source-locations', { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Could not load the source locations.');
        locations = await response.json();
      })
      .catch(() => {
        if (!controller.signal.aborted) failed = true;
      });
    return () => controller.abort();
  });
</script>

<h2>No sessions discovered</h2>
{#if locations}
  <p>Locations checked and the options that change them:</p>
  <dl>
    {#each locations as { label, option, paths } (option)}
      <dt>{label} (<code>{option}</code>)</dt>
      {#each paths as path}
        <dd>{path}</dd>
      {:else}
        <dd>Not searched.</dd>
      {/each}
    {/each}
  </dl>
{:else if failed}
  <p>Could not load the locations checked. Check the terminal where Highwater is running.</p>
{/if}
<p>
  See <a href="https://github.com/nickcox/highwater/#run">Run Highwater</a> for help finding your sessions.
</p>

<style>
  dl {
    overflow-wrap: anywhere;
  }
  dt {
    margin-block-start: 0.5em;
    font-weight: 600;
  }
  dd {
    margin-inline-start: 1em;
  }
  code {
    color: var(--secondary);
  }
</style>
