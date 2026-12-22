<script lang="ts">
  import { layers } from '../../assets/boundaries';
  import WebpageLink from './WebpageLink.svelte';

  // CIL List Row: one button that opens the district, and a separate link to its webpage
  let {
    layerId,
    name,
    value = undefined,
    href = undefined,
    onselect,
    onhover = undefined,
    onleave = undefined
  }: {
    layerId: string;
    name: string;
    value?: string;
    href?: string;
    onselect: () => void;
    onhover?: () => void;
    onleave?: () => void;
  } = $props();
</script>

<!-- Hovering anywhere on the row, its link included, keeps the district highlighted -->
<li class="row" onmouseenter={onhover} onmouseleave={onleave}>
  <button class="main" class:no-link={value && !href} onclick={onselect} onfocus={onhover} onblur={onleave}>
    <span
      class="swatch"
      style="background: var(--cil-map-jurisdiction-{layers[layerId].jurisdiction})"
      aria-hidden="true"
    ></span>
    <span class="name">{name}</span>
    {#if value}
      <span class="value">{value}</span>
    {/if}
  </button>
  {#if href}
    <WebpageLink {href} {name} />
  {/if}
</li>

<style>
  /* A one-line name makes a 24px row */
  /* A longer name wraps */
  .row {
    display: flex;
    align-items: flex-start;
    min-height: var(--cil-size-target-sm);
    border-radius: var(--cil-radius-sm);
  }

  .row:hover {
    background: var(--cil-color-interactive-hover);
  }

  .main {
    display: flex;
    flex: 1;
    align-items: flex-start;
    gap: var(--cil-space-100);
    min-width: 0;
    /* 1px lower than even padding: the font's capitals sit high in their line */
    padding: 6px 0 4px;
    border-radius: var(--cil-radius-sm);
    font-size: var(--cil-core-font-size-14);
    line-height: var(--cil-core-font-line-height-14);
    color: var(--cil-color-text-default);
    text-align: left;
  }

  /* Leaves the link's space empty to keep the values in one column */
  .main.no-link {
    padding-right: var(--cil-size-target-sm);
  }

  /* Inset ring: the panel's scroll area clips outer ones */
  .main:focus-visible {
    outline: var(--cil-border-width-thick) solid var(--cil-color-border-focus);
    outline-offset: calc(-1 * var(--cil-border-width-thick));
  }

  /* Centered on the name's first line */
  .swatch {
    flex: none;
    width: 10px;
    height: 10px;
    margin-top: 1px;
    border-radius: var(--cil-radius-sm);
  }

  .name {
    flex: 1;
  }

  .value {
    flex: none;
    font-variant-numeric: tabular-nums;
  }
</style>
