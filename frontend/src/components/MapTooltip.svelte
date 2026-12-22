<script lang="ts">
  import { mapHover, mapStore } from '../stores';

  // CIL Tooltip: the hovered district's name over its type, beside the pointer
  const OFFSET = 12;
  let dismissed = $state('');
  let width = $state(0);
  let height = $state(0);

  let shown = $derived($mapHover && $mapHover.name !== dismissed ? $mapHover : null);

  // Flips to the pointer's other side near the map's right or bottom edge
  let position = $derived.by(() => {
    if (!shown || !$mapStore) return '';
    const box = $mapStore.getContainer();
    const left =
      shown.x + OFFSET + width > box.clientWidth ? shown.x - OFFSET - width : shown.x + OFFSET;
    const top =
      shown.y + OFFSET + height > box.clientHeight ? shown.y - OFFSET - height : shown.y + OFFSET;
    return `left: ${left}px; top: ${top}px`;
  });

  // Escape hides it until the pointer reaches another district
  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && $mapHover) dismissed = $mapHover.name;
  }

  $effect(() => {
    if (!$mapHover) dismissed = '';
  });
</script>

<svelte:window {onkeydown} />

<!-- Pointer-only: the panel names the same district for screen readers -->
{#if shown}
  <div
    class="tooltip"
    style={position}
    bind:clientWidth={width}
    bind:clientHeight={height}
    aria-hidden="true"
  >
    <span class="name">{shown.name}</span>
    <span class="type">{shown.type}</span>
  </div>
{/if}

<style>
  /* The pointer passes through: the tooltip never blocks the map */
  .tooltip {
    position: absolute;
    z-index: 45;
    max-width: 240px;
    /* Figma draws the border inside the padding */
    padding: calc(var(--cil-space-200) - var(--cil-border-width-thin));
    border: var(--cil-border-width-thin) solid var(--cil-color-border-strong);
    border-radius: var(--cil-radius-sm);
    background: var(--cil-color-surface-default);
    font-size: var(--cil-core-font-size-12);
    line-height: var(--cil-core-font-line-height-16);
    color: var(--cil-color-text-default);
    pointer-events: none;
  }

  .name,
  .type {
    display: block;
  }

  .type {
    color: var(--cil-color-text-secondary);
  }
</style>
