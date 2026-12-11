<script lang="ts">
  import { onMount } from 'svelte';
  import { harnessName } from '../cost-assessment';

  function agentLabel(label: string, option: string): string {
    if (option === '--copilot-home') return harnessName('copilot');
    if (option === '--vscode-user-dir') return harnessName('vscode-copilot');
    return label;
  }

  interface SearchLocation {
    label: string;
    option: string;
    paths: string[];
  }

  interface SearchLocations {
    locations: SearchLocation[];
    helpUrl: string;
  }

  let sources = $state<SearchLocations | null>(null);
  let failed = $state(false);
  onMount(() => {
    const controller = new AbortController();
    void fetch('/api/source-locations', { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Could not load the source locations.');
        sources = await response.json();
      })
      .catch(() => {
        if (!controller.signal.aborted) failed = true;
      });
    return () => controller.abort();
  });
</script>

<h2>No sessions discovered</h2>
{#if sources}
  <p>Locations checked and the options that change them:</p>
  <dl>
    {#each sources.locations as { label, option, paths } (option)}
      <dt>{agentLabel(label, option)} (<code>{option}</code>)</dt>
      {#each paths as path}
        <dd>{path}</dd>
      {:else}
        <dd>Not searched.</dd>
      {/each}
    {/each}
  </dl>
  <p>See <a href={sources.helpUrl}>Run Highwater</a> for help finding your sessions.</p>
{:else if failed}
  <p>Could not load the locations checked. Check the terminal where Highwater is running.</p>
{/if}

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
