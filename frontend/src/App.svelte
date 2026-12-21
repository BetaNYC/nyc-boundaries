<script lang="ts">
  import { tick } from 'svelte';
  import { get } from 'svelte/store';
  import {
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
  import Sidebar from './components/Sidebar/Sidebar.svelte';
  import Controls from './components/Controls.svelte';
  import Legend from './components/Legend.svelte';
  import SupabaseConnectionErrorPopup from './components/SupabaseConnectionErrorPopup.svelte';
  import MarkerContextMenu from './components/MarkerContextMenu.svelte';

  const params = new URLSearchParams(window.location.search);
  let firstRun = true;
  let restoring = false;

  // Each change the user makes is a history entry
  $: {
    $selectedDistrict
      ? params.set('dist', $selectedDistrict)
      : params.delete('dist');

    $selectedBoundaryMap
      ? params.set('map', $selectedBoundaryMap)
      : params.delete('map');

    $selectedAddress && $selectedAddress.name
      ? params.set('addr', $selectedAddress.name)
      : params.delete('addr');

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
    if (firstRun || restoring || search === location.search.slice(1)) {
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
    <div class="map-row flex flex-col md:flex-row">
      <Sidebar />
      <div class="relative flex-1 order-first md:order-last">
        <Controls />
        <Map />
      </div>
    </div>
    {#if $isLegendOpen}
      <Legend />
    {/if}
  </main>
  <Footer />
</div>
<SupabaseConnectionErrorPopup />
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
  .map-row {
    flex: 1;
    min-height: 400px;
  }

  /* The sidebar's list scrolls inside it instead of stretching the page */
  .map-row > :global(#sidebar) {
    contain: size;
  }
</style>
