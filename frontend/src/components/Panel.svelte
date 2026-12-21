<script lang="ts">
  import { tick } from 'svelte';
  import {
    isSelectingCoordinates,
    selectedAddress,
    selectedBoundaryMap,
    selectedCoordinates,
    selectedDistrict
  } from '../stores';
  import AddressDetails from './Sidebar/AddressDetails.svelte';
  import BoundaryDetails from './Sidebar/BoundaryDetails.svelte';
  import DistrictDetails from './Sidebar/DistrictDetails.svelte';
  import CoordinateDetails from './Sidebar/CoordinateDetails.svelte';

  let aside: HTMLElement | undefined = $state();

  let view = $derived(
    $selectedBoundaryMap && $selectedDistrict
      ? 'district'
      : $selectedBoundaryMap
        ? 'boundary'
        : $selectedAddress
          ? 'address'
          : $isSelectingCoordinates || $selectedCoordinates
            ? 'coordinates'
            : null
  );

  // Which place the panel shows: a new district or point counts as a new view
  let place = $derived(
    [view, $selectedBoundaryMap, $selectedDistrict, $selectedAddress?.name, $selectedCoordinates?.lng].join('|')
  );

  // Moving to a new view moves focus to its first element when focus would otherwise be lost
  // A click in the panel removes the focused element
  // The legend and the search keep theirs
  // Loading the page doesn't move focus
  let firstRun = true;
  $effect(() => {
    place;
    if (firstRun) {
      firstRun = false;
      return;
    }
    tick().then(() => {
      const current = document.activeElement;
      if (current && current !== document.body && !aside?.contains(current)) return;
      aside?.querySelector<HTMLElement>('[data-panel-focus]')?.focus();
    });
  });
</script>

{#if view}
  <aside class="panel" bind:this={aside} aria-labelledby="panel-title">
    {#if view === 'district'}
      <DistrictDetails />
    {:else if view === 'boundary'}
      <BoundaryDetails />
    {:else if view === 'address'}
      <AddressDetails />
    {:else}
      <CoordinateDetails />
    {/if}
  </aside>
{/if}

<style>
  /* CIL Floating Panel: 48px below the map's top, 64px clear of its bottom */
  /* 272px wide: the legend's cards start at its right edge */
  /* Its 256px of content fits the back button with the widest type name, Neighborhood Development Areas */
  .panel {
    position: absolute;
    z-index: 40;
    top: 48px;
    left: 0;
    display: flex;
    flex-direction: column;
    gap: var(--cil-space-100);
    width: 272px;
    max-height: calc(100% - 48px - 64px);
    padding: var(--cil-space-400) var(--cil-space-400) var(--cil-space-400) 0;
    background: var(--cil-color-surface-default);
  }
</style>
