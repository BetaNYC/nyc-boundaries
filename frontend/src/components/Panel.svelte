<script lang="ts">
  import { tick } from 'svelte';
  import {
    isSelectingCoordinates,
    searchProblem,
    selectedAddress,
    selectedBoundaryMap,
    selectedCoordinates,
    selectedDistrict
  } from '../stores';
  import Alert from '../lib/cil/Alert.svelte';
  import LoadError from './LoadError.svelte';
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

{#if view || $searchProblem}
  <aside
    class="panel"
    bind:this={aside}
    aria-label={$searchProblem ? 'Address search' : undefined}
    aria-labelledby={$searchProblem ? undefined : 'panel-title'}
  >
    {#if $searchProblem === 'none'}
      <Alert intent="warning">
        No address found. Check the spelling, or pick a point on the map.
      </Alert>
    {:else if $searchProblem === 'failed'}
      <LoadError what="Addresses" />
    {/if}
    <!-- Hidden view keeps its marker, filter and results -->
    <div class="view" hidden={!!$searchProblem}>
      {#if view === 'district'}
        <DistrictDetails />
      {:else if view === 'boundary'}
        <BoundaryDetails />
      {:else if view === 'address'}
        <AddressDetails />
      {:else if view === 'coordinates'}
        <CoordinateDetails />
      {/if}
    </div>
  </aside>
{/if}

<style>
  /* CIL Floating Panel: 48px below the map's top, 64px clear of its bottom */
  /* 288px wide: the legend's cards start at its right edge */
  /* Its 272px of content fits the back button with the widest type name, Community District Tabulation Areas */
  .panel {
    position: absolute;
    z-index: 40;
    top: 48px;
    left: 0;
    display: flex;
    flex-direction: column;
    gap: var(--cil-space-100);
    width: 288px;
    max-height: calc(100% - 48px - 64px);
    padding: var(--cil-space-400) var(--cil-space-400) var(--cil-space-400) 0;
    background: var(--cil-color-surface-default);
  }

  /* Its children lay out as the panel's own */
  .view:not([hidden]) {
    display: contents;
  }
</style>
