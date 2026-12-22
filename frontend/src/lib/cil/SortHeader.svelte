<script module lang="ts">
  export type SortKey = 'name' | 'area';
  export type SortDirection = 'ascending' | 'descending';
</script>

<script lang="ts">
  // CIL Sort Header: "Sort by:" with Name on the left and Area on the right, over the values
  let {
    key,
    direction,
    onsort
  }: { key: SortKey; direction: SortDirection; onsort: (key: SortKey) => void } = $props();

  const labels: Record<SortKey, string> = { name: 'Name', area: 'Area' };
</script>

{#snippet sortButton(k: SortKey)}
  {@const active = k === key}
  {@const shown = active ? direction : 'ascending'}
  <button
    class="sort"
    class:active
    aria-label={active
      ? `Sort by ${labels[k].toLowerCase()}, ${direction}`
      : `Sort by ${labels[k].toLowerCase()}`}
    onclick={() => onsort(k)}
  >
    {labels[k]}
    <span class="arrow" class:down={shown === 'descending'} aria-hidden="true"></span>
  </button>
{/snippet}

<div class="sort-header" role="group" aria-labelledby="sort-by">
  <div class="left">
    <span id="sort-by">Sort by:</span>
    {@render sortButton('name')}
  </div>
  {@render sortButton('area')}
</div>

<style>
  .sort-header {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: space-between;
    font-size: var(--cil-core-font-size-14);
    line-height: var(--cil-core-font-line-height-14);
    color: var(--cil-color-text-default);
  }

  .left {
    display: flex;
    align-items: center;
    gap: var(--cil-space-50);
  }

  #sort-by {
    padding-top: 2px;
  }

  .sort {
    display: flex;
    align-items: center;
    gap: var(--cil-space-50);
    height: var(--cil-size-target-sm);
    /* Moves the text down 1px: the font's capitals sit high in their line */
    padding: 2px var(--cil-space-100) 0;
    border-radius: var(--cil-radius-sm);
    color: var(--cil-color-text-secondary);
  }

  /* The second key's arrow sits on the list's right edge */
  .sort-header > .sort {
    padding-right: 0;
  }

  .sort.active {
    color: var(--cil-color-text-default);
  }

  .sort:hover {
    background: var(--cil-color-interactive-hover);
  }

  .sort:focus-visible {
    outline: var(--cil-border-width-thick) solid var(--cil-color-border-focus);
    outline-offset: calc(-1 * var(--cil-border-width-thick));
  }

  .arrow {
    width: 14px;
    height: 14px;
    /* Cancels the text's 1px shift */
    margin-top: -2px;
    background-color: currentColor;
    mask: url('../../assets/icons/arrow-upward.svg') center / contain no-repeat;
  }

  .arrow.down {
    mask-image: url('../../assets/icons/arrow-downward.svg');
  }
</style>
