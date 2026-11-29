<script lang="ts">
  import { mentionParts, useThreadMentions } from '../thread-mentions';
  let { text }: { text: string } = $props();
  const { labels, openThread } = useThreadMentions();
</script>

{#each mentionParts(text, $labels) as part}
  {#if part.id}<button type="button" title={part.id} onclick={() => openThread?.(part.id!)}
      >{part.text}</button
    >{:else}{part.text}{/if}
{/each}

<style>
  button {
    border: 0;
    padding: 0;
    background: none;
    color: var(--accent);
    font: inherit;
    cursor: pointer;
    text-decoration: underline;
  }
</style>
