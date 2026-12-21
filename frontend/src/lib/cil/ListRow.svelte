<script lang="ts">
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
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<li class="row" onmouseenter={onhover} onmouseleave={onleave}>
  <button class="main" onclick={onselect} onfocus={onhover} onblur={onleave}>
    <span
      class="swatch"
      style="background: var(--cil-map-layer-{layerId})"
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
  .row {
    display: flex;
    align-items: center;
    height: var(--cil-size-target-sm);
    border-radius: var(--cil-radius-sm);
  }

  .row:hover {
    background: var(--cil-color-interactive-hover);
  }

  .main {
    display: flex;
    flex: 1;
    align-items: center;
    gap: var(--cil-space-100);
    min-width: 0;
    height: 100%;
    border-radius: var(--cil-radius-sm);
    font-size: var(--cil-core-font-size-14);
    line-height: var(--cil-core-font-line-height-14);
    color: var(--cil-color-text-default);
    text-align: left;
  }

  /* Inset ring: the panel's scroll area clips outer ones */
  .main:focus-visible {
    outline: var(--cil-border-width-thick) solid var(--cil-color-border-focus);
    outline-offset: calc(-1 * var(--cil-border-width-thick));
  }

  .swatch {
    flex: none;
    width: 10px;
    height: 10px;
    border-radius: var(--cil-radius-sm);
  }

  .name {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .value {
    flex: none;
    font-variant-numeric: tabular-nums;
  }
</style>
