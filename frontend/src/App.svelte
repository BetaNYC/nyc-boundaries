<script lang="ts">
  import {
    selectedAddress,
    selectedBoundaryMap,
    selectedCoordinates,
    selectedDistrict
  } from './stores';
  import Header from './components/Header.svelte';
  import Footer from './components/Footer.svelte';
  import Map from './components/Map.svelte';
  import Sidebar from './components/Sidebar/Sidebar.svelte';
  import Controls from './components/Controls.svelte';
  import SupabaseConnectionErrorPopup from './components/SupabaseConnectionErrorPopup.svelte';
  import MarkerContextMenu from './components/MarkerContextMenu.svelte';

  const params = new URLSearchParams(window.location.search);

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

    window.history.replaceState({}, '', `${location.pathname}?${params}`);
  }
</script>

<div class="page">
  <Header />
  <main id="main" class="flex flex-col md:flex-row">
    <Sidebar />
    <div class="relative flex-1 order-first md:order-last">
      <Controls />
      <Map />
    </div>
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

  /* Short windows scroll the page instead of squashing the map */
  main {
    flex: 1;
    min-height: 400px;
    margin: 0 var(--cil-space-400);
  }
</style>
