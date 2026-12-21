<script lang="ts">
  import { layers } from '../assets/boundaries';
  import { selectedBoundaryMap, selectedDistrict } from '../stores';

  const ids = Object.keys(layers);
  const ITEM_WIDTH = 238;
  const GAP = 8;

  let width = $state(0);
  let selected = $derived($selectedBoundaryMap ? layers[$selectedBoundaryMap] : undefined);
  // 5 columns, or 4 beside the description, unless fewer fit
  let columns = $derived(
    Math.max(1, Math.min(selected ? 4 : 5, Math.floor((width + GAP) / (ITEM_WIDTH + GAP))))
  );
  // The grid fills column by column, so the row count sets how many columns there are
  let rows = $derived(Math.ceil(ids.length / columns));

  function choose(id: string) {
    selectedBoundaryMap.set($selectedBoundaryMap === id ? null : id);
    selectedDistrict.set(null);
  }
</script>

<section id="legend" class="legend">
  {#if selected}
    <div class="description">
      <p class="key">
        <span
          class="swatch key-swatch"
          style="background: var(--cil-map-jurisdiction-{selected.jurisdiction})"
          aria-hidden="true"
        ></span>
        <span class="small">
          {selected.jurisdiction[0].toUpperCase() + selected.jurisdiction.slice(1)} Boundary
        </span>
      </p>
      {#if selected.description}
        <p class="small">{selected.description}</p>
      {/if}
    </div>
  {/if}
  <div class="items" bind:clientWidth={width}>
    <div
      class="grid"
      style="grid-template-rows: repeat({rows}, auto)"
      role="group"
      aria-label="Boundaries"
    >
      {#each ids as id}
        <button
          class="item"
          aria-pressed={id === $selectedBoundaryMap}
          onclick={() => choose(id)}
        >
          <span
            class="swatch"
            style="background: var(--cil-map-layer-{id})"
            aria-hidden="true"
          ></span>
          <span class="name">{layers[id].name_plural}</span>
        </button>
      {/each}
    </div>
  </div>
</section>

<style>
  /* Six rows tall, whether or not a type is selected */
  .legend {
    display: flex;
    /* 232px description and 40px gap start the cards at the panel's right edge, 272px in */
    gap: var(--cil-space-1000);
    min-height: calc(6 * var(--cil-size-target-sm));
    margin-top: var(--cil-space-400);
  }

  .description {
    display: flex;
    flex: none;
    flex-direction: column;
    gap: var(--cil-space-300);
    width: 232px;
  }

  .key {
    display: flex;
    align-items: center;
    gap: var(--cil-space-100);
    padding: var(--cil-space-100) 0;
  }

  /* App/Small/Regular */
  .small {
    font-size: var(--cil-core-font-size-12);
    line-height: var(--cil-core-font-line-height-16);
    text-box: trim-both cap alphabetic;
  }

  .items {
    flex: 1;
    min-width: 0;
  }

  /* Cards grow to 287px, where a 6th 238px column would fit */
  .grid {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(238px, 287px);
    column-gap: var(--cil-space-200);
  }

  .item {
    display: flex;
    align-items: center;
    gap: var(--cil-space-100);
    height: var(--cil-size-target-sm);
    border-bottom: var(--cil-border-width-thin) solid var(--cil-color-border-strong);
    border-radius: var(--cil-radius-sm) var(--cil-radius-sm) 0 0;
    font-size: var(--cil-core-font-size-14);
    line-height: var(--cil-core-font-line-height-14);
    color: var(--cil-color-text-default);
    text-align: left;
  }

  .item[aria-pressed='true'] {
    border-bottom-width: var(--cil-border-width-thick);
    background: var(--cil-map-boundary-fill-default);
  }

  /* An inset shadow lays the overlay over the selected fill */
  .item:hover {
    box-shadow: inset 0 0 0 100px var(--cil-color-interactive-hover);
  }

  .item:active {
    box-shadow: inset 0 0 0 100px var(--cil-color-interactive-pressed);
  }

  .item:focus-visible {
    outline: var(--cil-border-width-thick) solid var(--cil-color-border-focus);
    outline-offset: 2px;
  }

  .swatch {
    flex: none;
    width: 10px;
    height: 10px;
    border-radius: var(--cil-radius-sm);
  }

  .key-swatch {
    width: 9px;
    height: 9px;
  }

  .name {
    white-space: nowrap;
    text-box: trim-both cap alphabetic;
  }

  @media (max-width: 767px) {
    .legend {
      flex-direction: column;
    }
  }
</style>
