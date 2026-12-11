<script lang="ts">
  import { filenameLabelParts } from '../item-label';

  let { label }: { label: string } = $props();
  const parts = $derived(filenameLabelParts(label));
</script>

{#if parts}
  <span class="path-label">
    <span class="directory">{parts.leading}</span><span class="filename">{parts.filename}</span>
  </span>
{:else}
  {label}
{/if}

<style>
  .path-label {
    display: inline-flex;
    max-width: 100%;
    vertical-align: bottom;
    white-space: nowrap;
  }
  .directory,
  .filename {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .filename {
    flex-shrink: 0;
    max-width: 100%;
  }
</style>
