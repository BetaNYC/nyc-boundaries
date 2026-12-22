<script lang="ts">
  import { tick } from 'svelte';
  import { get } from 'svelte/store';
  import {
    pendingAddress,
    selectedAddress,
    selectedBoundaryMap,
    selectedCoordinates,
    selectedDistrict,
    isLegendOpen,
    isSelectingCoordinates,
    getLngLatObjectFromUrl,
    type Address
  } from './stores';
  import Header from './components/Header.svelte';
  import Footer from './components/Footer.svelte';
  import Map from './components/Map.svelte';
  import Panel from './components/Panel.svelte';
  import MapControls from './components/MapControls.svelte';
  import MapTooltip from './components/MapTooltip.svelte';
  import Toast from './lib/cil/Toast.svelte';
  import Controls from './components/Controls.svelte';
  import Legend from './components/Legend.svelte';
  import MarkerContextMenu from './components/MarkerContextMenu.svelte';

  const params = new URLSearchParams(window.location.search);
  let firstRun = true;
  let restoring = false;
  let wasPending = false;

  // Each change the user makes is a history entry
  $: {
    $selectedDistrict
      ? params.set('dist', $selectedDistrict)
      : params.delete('dist');

    $selectedBoundaryMap
      ? params.set('map', $selectedBoundaryMap)
      : params.delete('map');

    const addressName = $selectedAddress?.name || $pendingAddress;
    addressName ? params.set('addr', addressName) : params.delete('addr');

    if ($selectedCoordinates) {
      params.set('lng', $selectedCoordinates.lng.toString());
      params.set('lat', $selectedCoordinates.lat.toString());
    } else {
      params.delete('lng');
      params.delete('lat');
    }

    const search = params.toString();
    const url = location.pathname + (search ? `?${search}` : '');
    const state = { address: $selectedAddress ?? null };
    // Matching the link's address, or giving up on it, isn't a step of the user's
    const settled = wasPending && !$pendingAddress;
    wasPending = !!$pendingAddress;
    if (firstRun || restoring || settled || search === location.search.slice(1)) {
      history.replaceState(state, '', url);
    } else {
      history.pushState(state, '', url);
    }
    firstRun = false;
  }

  // Back and forward set the selection from the entry
  async function restore(event: PopStateEvent) {
    const entry = new URLSearchParams(location.search);
    const address: Address | null = event.state?.address ?? null;
    const current = get(selectedAddress);
    restoring = true;
    selectedBoundaryMap.set(entry.get('map'));
    selectedDistrict.set(entry.get('dist'));
    selectedCoordinates.set(getLngLatObjectFromUrl(entry.get('lng'), entry.get('lat')));
    // Reuses the current address object when the name matches
    selectedAddress.set(address && current?.name === address.name ? current : address);
    isSelectingCoordinates.set(false);
    await tick();
    restoring = false;
  }

</script>

<svelte:window on:popstate={restore} />

<div class="page">
  <Header />
  <main id="main">
    <div class="map-area">
      <Controls />
      <Map />
      <MapControls />
      <MapTooltip />
      <Panel />
      <Toast />
    </div>
    {#if $isLegendOpen}
      <Legend />
    {/if}
  </main>
  <Footer />
</div>
<MarkerContextMenu />

<style>
  /* A definite height lets the sidebar's and map's percentage heights resolve */
  .page {
    display: flex;
    flex-direction: column;
    height: 100dvh;
  }

  main {
    display: flex;
    flex: 1;
    flex-direction: column;
    margin: 0 var(--cil-space-400);
  }

  /* Short windows scroll the page instead of squashing the map */
  .map-area {
    position: relative;
    flex: 1;
    min-height: 400px;
  }
</style>
