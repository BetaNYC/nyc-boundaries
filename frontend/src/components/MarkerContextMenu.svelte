<script lang="ts">
  import { contextMenuState } from '../stores';
  import { onMount, onDestroy, tick } from 'svelte';

  let copied = false;
  let copyTimeout: ReturnType<typeof setTimeout>;
  let item: HTMLButtonElement;

  // Focus moves into the popup when it opens
  // A right-click opens it, so the ring stays hidden until the keyboard is used
  // TypeScript's DOM types don't list focusVisible yet
  $: if ($contextMenuState) tick().then(() => item?.focus({ focusVisible: false } as FocusOptions));

  function formatCoordinates(lng: number, lat: number): string {
    return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
  }

  async function copyToClipboard() {
    if (!$contextMenuState) return;

    const { lng, lat } = $contextMenuState.coordinates;
    const text = formatCoordinates(lng, lat);

    await navigator.clipboard.writeText(text);
    copied = true;

    clearTimeout(copyTimeout);
    copyTimeout = setTimeout(() => {
      copied = false;
      closeMenu();
    }, 1500);
  }

  function closeMenu() {
    contextMenuState.set(null);
    copied = false;
  }

  function handleClickOutside(event: MouseEvent) {
    const target = event.target as HTMLElement;
    if (!target.closest('.marker-context-menu')) {
      closeMenu();
    }
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      closeMenu();
    }
  }

  onMount(() => {
    document.addEventListener('click', handleClickOutside);
    document.addEventListener('keydown', handleKeydown);
  });

  onDestroy(() => {
    document.removeEventListener('click', handleClickOutside);
    document.removeEventListener('keydown', handleKeydown);
    clearTimeout(copyTimeout);
  });
</script>

{#if $contextMenuState}
  <div
    class="marker-context-menu popup"
    role="menu"
    style="left: {$contextMenuState.position.x}px; top: {$contextMenuState.position.y}px;"
  >
    <button class="item" role="menuitem" bind:this={item} on:click={copyToClipboard}>
      {formatCoordinates($contextMenuState.coordinates.lng, $contextMenuState.coordinates.lat)}
      {#if copied}
        <span class="action copied">
          <span class="icon check" aria-hidden="true"></span>
          Copied
        </span>
      {:else}
        <span class="action">
          <span class="icon copy" aria-hidden="true"></span>
          <span class="visually-hidden">, copy</span>
        </span>
      {/if}
    </button>
    <div class="visually-hidden" role="status">{copied ? 'Copied' : ''}</div>
  </div>
{/if}

<style>
  /* CIL Popup, beside the marker */
  .popup {
    position: fixed;
    z-index: 50;
    padding: var(--cil-space-100);
    border: var(--cil-border-width-thin) solid var(--cil-color-border-strong);
    border-radius: var(--cil-radius-sm);
    background: var(--cil-color-surface-default);
  }

  .item {
    display: flex;
    align-items: center;
    gap: var(--cil-space-300);
    height: var(--cil-size-target-sm);
    /* Moves the text down 1px: the font's capitals sit high in their line */
    padding: 2px var(--cil-space-200) 0;
    border-radius: var(--cil-radius-sm);
    font-size: var(--cil-core-font-size-14);
    line-height: var(--cil-core-font-line-height-14);
    color: var(--cil-color-text-default);
    white-space: nowrap;
  }

  .item:hover {
    background: var(--cil-color-interactive-hover);
  }

  .item:focus-visible {
    outline: var(--cil-border-width-thick) solid var(--cil-color-border-focus);
    outline-offset: calc(-1 * var(--cil-border-width-thick));
  }

  .action {
    display: flex;
    align-items: center;
    gap: var(--cil-space-50);
    color: var(--cil-color-text-secondary);
  }

  .copied {
    color: var(--cil-color-status-success-default);
  }

  .icon {
    width: 14px;
    height: 14px;
    /* Cancels the text's 1px shift */
    margin-top: -2px;
    background-color: currentColor;
  }

  .copy {
    mask: url('../assets/icons/content-copy.svg') center / contain no-repeat;
  }

  .check {
    mask: url('../assets/icons/check.svg') center / contain no-repeat;
  }
</style>
