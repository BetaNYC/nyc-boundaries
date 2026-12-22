<script lang="ts">
  import { mapStore } from '../stores';

  // CIL Map Controls: zoom in and out in one outlined box, top right of the map
  let zoom = $state(0);
  let minZoom = $state(0);
  let maxZoom = $state(24);
  // The bounds stop zooming out before minZoom at a zoom MapLibre doesn't report
  // A zoom out that ends without zooming out records it
  let floor = $state(-Infinity);

  // Each button is disabled at its zoom limit
  $effect(() => {
    const map = $mapStore;
    if (!map) return;
    const update = () => {
      zoom = map.getZoom();
      minZoom = map.getMinZoom();
      maxZoom = map.getMaxZoom();
    };
    // The lowest zoom the bounds allow depends on the map's size
    const reset = () => (floor = -Infinity);
    update();
    map.on('zoom', update);
    map.on('resize', reset);
    return () => {
      map.off('zoom', update);
      map.off('resize', reset);
    };
  });

  function zoomOut() {
    const map = $mapStore;
    const before = map.getZoom();
    map.zoomOut();
    map.once('moveend', () => {
      if (map.getZoom() > before - 0.01) floor = map.getZoom();
    });
  }
</script>

{#if $mapStore}
  <div class="controls">
    <button aria-label="Zoom in" disabled={zoom >= maxZoom} onclick={() => $mapStore.zoomIn()}>
      <span class="icon zoom-in" aria-hidden="true"></span>
    </button>
    <div class="rule" aria-hidden="true"></div>
    <button
      aria-label="Zoom out"
      disabled={zoom <= Math.max(minZoom, floor) + 0.01}
      onclick={zoomOut}
    >
      <span class="icon zoom-out" aria-hidden="true"></span>
    </button>
  </div>
{/if}

<style>
  /* 12px from the map's top right */
  .controls {
    position: absolute;
    z-index: 40;
    top: var(--cil-space-300);
    right: var(--cil-space-300);
    display: flex;
    flex-direction: column;
    border: var(--cil-border-width-thin) solid var(--cil-color-border-strong);
    border-radius: var(--cil-radius-md);
    background: var(--cil-color-surface-default);
  }

  button {
    display: flex;
    align-items: center;
    justify-content: center;
    height: var(--cil-size-target-sm);
    padding: 0 var(--cil-space-200);
    border-radius: var(--cil-radius-md);
    color: var(--cil-color-text-default);
  }

  button:hover:not(:disabled) {
    background: var(--cil-color-interactive-hover);
  }

  button:active:not(:disabled) {
    background: var(--cil-color-interactive-pressed);
  }

  button:focus-visible {
    outline: var(--cil-border-width-thick) solid var(--cil-color-border-focus);
    outline-offset: 2px;
  }

  button:disabled {
    color: var(--cil-color-text-disabled);
    cursor: default;
  }

  .rule {
    height: var(--cil-border-width-thin);
    background: var(--cil-color-border-strong);
  }

  .icon {
    width: 16px;
    height: 16px;
    background-color: currentColor;
  }

  .zoom-in {
    mask: url('../assets/icons/add.svg') center / contain no-repeat;
  }

  .zoom-out {
    mask: url('../assets/icons/remove.svg') center / contain no-repeat;
  }
</style>
