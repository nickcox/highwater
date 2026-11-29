<script lang="ts">
  import { resolveJumpCallIndex } from '../context-river/viewport';
  let {
    callIndices,
    current = null,
    ready = false,
    showLabel = true,
    onJumpToCall,
    message = $bindable(''),
  }: {
    callIndices: number[];
    /** The pinned call, shown when nothing has been typed. */
    current?: number | null;
    ready?: boolean;
    showLabel?: boolean;
    onJumpToCall: (index: number) => void;
    message?: string;
  } = $props();
  // What has been typed since the last jump. Null shows the current call.
  let draft: string | null = $state(null);
  let disabled = $derived(!ready || callIndices.length === 0);
  let first = $derived(callIndices[0] ?? 1);
  let last = $derived(callIndices[callIndices.length - 1] ?? 1);
  function cancelEntry(event: KeyboardEvent) {
    if (event.key !== 'Escape') return;
    // Let the input/IME cancel composition without bubbling into workspace dismissal.
    if (event.isComposing) {
      event.stopPropagation();
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    draft = null;
    message = '';
  }
  function jump(event: SubmitEvent) {
    event.preventDefault();
    const entered = draft ?? (current === null ? '' : String(current));
    const target = resolveJumpCallIndex(entered, callIndices);
    if (target === null) {
      message = 'Enter a whole-number call index.';
      return;
    }
    message =
      Number(entered) === target
        ? ''
        : `Call ${entered} is not available; moving to call ${target}.`;
    draft = null;
    onJumpToCall(target);
  }
</script>

<form class="call-jump" onsubmit={jump} novalidate>
  <label
    >{#if showLabel}Call{/if}
    <input
      aria-label="Call number"
      title="Type a call number and press Enter to pin it without changing zoom"
      type="number"
      inputmode="numeric"
      step="1"
      min={first}
      max={last}
      placeholder="–"
      style:--digits={String(last).length}
      value={draft ?? current ?? ''}
      oninput={(event) => (draft = event.currentTarget.value)}
      onblur={() => (draft = null)}
      onkeydown={cancelEntry}
      {disabled}
    /></label
  >
  <span class="total">/ {callIndices.length}</span>
</form>

<style>
  .call-jump {
    display: flex;
    align-items: center;
    gap: 5px;
    min-width: 0;
    margin: 0 4px;
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    white-space: nowrap;
  }
  label {
    display: flex;
    align-items: center;
    gap: 5px;
  }
  input {
    width: calc(max(var(--digits), 3) * 1ch + 18px);
    height: var(--control-size);
    min-width: 0;
    padding: 0 8px;
    font-size: inherit;
    font-weight: 600;
    text-align: center;
    appearance: textfield;
  }
  input::-webkit-inner-spin-button,
  input::-webkit-outer-spin-button {
    margin: 0;
    appearance: none;
  }
  .total {
    color: var(--secondary);
    font-weight: 500;
  }
</style>
