<script lang="ts">
  import Search from './Search.svelte';
  import { isLegendOpen } from '../stores';
</script>

<div class="search-bar">
  <button
    class="toggle"
    aria-expanded={$isLegendOpen}
    aria-controls="legend"
    onclick={() => isLegendOpen.update(open => !open)}
  >
    Boundaries
    <span class="chevron" class:up={!$isLegendOpen} aria-hidden="true"></span>
  </button>
  <Search />
</div>

<style>
  /* Hangs 8px left to line the toggle's text up with the map's edge */
  .search-bar {
    position: absolute;
    z-index: 50;
    bottom: 0;
    left: calc(-1 * var(--cil-space-200));
    display: flex;
    align-items: center;
    gap: var(--cil-space-400);
    max-width: calc(100% + var(--cil-space-200));
    height: 44px;
    padding-right: var(--cil-space-300);
    background: var(--cil-color-surface-default);
  }

  .toggle {
    display: flex;
    flex: none;
    align-items: center;
    gap: var(--cil-space-100);
    height: var(--cil-size-target-sm);
    /* Moves the text down 1px: the font's capitals sit high in their line */
    padding: 2px var(--cil-space-200) 0;
    border-radius: var(--cil-radius-md);
    font-size: var(--cil-core-font-size-14);
    line-height: var(--cil-core-font-line-height-14);
    font-weight: var(--cil-font-weight-bold);
    color: var(--cil-color-text-default);
  }

  .toggle:hover {
    background: var(--cil-color-interactive-hover);
  }

  .toggle:focus-visible {
    outline: var(--cil-border-width-thick) solid var(--cil-color-border-focus);
    outline-offset: 2px;
  }

  .chevron {
    width: 16px;
    height: 16px;
    /* Cancels the text's 1px shift */
    margin-top: -2px;
    background-color: currentColor;
    mask: url('../assets/icons/expand-more.svg') center / contain no-repeat;
  }

  .chevron.up {
    mask-image: url('../assets/icons/expand-less.svg');
  }
</style>
