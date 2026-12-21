<script lang="ts">
  import { onDestroy } from 'svelte';
  import SidebarHeader from './SidebarHeader.svelte';
  import {
    mapStore,
    addressMarker,
    coordinatesMarker,
    isSelectingCoordinates,
    selectedCoordinates,
    showSupabaseConnectionErrorPopup
  } from '../../stores';
  import OverlapList from './OverlapList.svelte';
  import type { Feature } from 'geojson';
  import type { LngLat } from 'maplibre-gl';
  import * as maplibregl from 'maplibre-gl';
  import mapTokens from '../../styles/map-tokens.js';
  import { resetZoom, attachContextMenuToMarker } from '../../helpers/helpers';

  let districtsIntersectingAddress: Feature[];
  let cleanupContextMenu: (() => void) | null = null;
  let isLoading = false;

  async function queryAllDistrictsForCoordinates(lngLat: LngLat) {
    districtsIntersectingAddress = [];
    isLoading = true;
    const intersectsUrl = `https://bm-api.beta.nyc/pt_int_new?p_lng=${lngLat.lng}&p_lat=${lngLat.lat}`;
    const options = {
      headers: {
        'Accept': 'application/geo+json'
      }
    };
    await fetch(intersectsUrl, options)
      .then(res => res.json())
      .then(({ features }) => {
        isLoading = false;
        districtsIntersectingAddress = features;
      })
      .catch(error => {
        isLoading = false;
        console.error('Error fetching coordinate details:', error);
        if (error instanceof TypeError && (error.message.toLowerCase().includes('failed to fetch') || error.message.toLowerCase().includes('networkerror'))) {
          showSupabaseConnectionErrorPopup.set(true);
        }
        districtsIntersectingAddress = [];
      });
  }

  function getCoordinateTitle(lngLat: LngLat | null) {
    return lngLat ? `${lngLat.lng}, ${lngLat.lat}` : 'Click a point on the map';
  }

  function handleBack() {
    if (cleanupContextMenu) {
      cleanupContextMenu();
      cleanupContextMenu = null;
    }
    selectedCoordinates.set(null);
    isSelectingCoordinates.set(false);
    if ($coordinatesMarker) $coordinatesMarker.remove();
    resetZoom($mapStore);
  }

  $: if ($mapStore && $selectedCoordinates) {
    queryAllDistrictsForCoordinates($selectedCoordinates);
    $mapStore.flyTo({ center: $selectedCoordinates, zoom: 13 });

    if (cleanupContextMenu) {
      cleanupContextMenu();
      cleanupContextMenu = null;
    }
    if ($addressMarker) $addressMarker.remove();
    if ($coordinatesMarker) $coordinatesMarker.remove();
    $coordinatesMarker = new maplibregl.Marker({ color: mapTokens.boundary.stroke })
      .setLngLat($selectedCoordinates)
      .addTo($mapStore);

    const coords = $selectedCoordinates;
    cleanupContextMenu = attachContextMenuToMarker($coordinatesMarker, () => ({
      lng: coords.lng,
      lat: coords.lat
    }));
  }

  function pick(e: maplibregl.MapMouseEvent) {
    selectedCoordinates.set(e.lngLat);
    isSelectingCoordinates.set(false);
  }

  // Leaving the coordinates view by any route removes its marker and ends picking
  onDestroy(() => {
    if (cleanupContextMenu) cleanupContextMenu();
    if ($coordinatesMarker) $coordinatesMarker.remove();
    if ($mapStore) {
      $mapStore.off('click', pick);
      $mapStore.getCanvas().style.cursor = '';
    }
    isSelectingCoordinates.set(false);
  });

  $: if ($mapStore) {
    if ($isSelectingCoordinates) {
      $mapStore.getCanvas().style.cursor = 'crosshair';

      $mapStore.once('click', pick);
    } else {
      // Picking can end without a click, such as on Back
      $mapStore.off('click', pick);
      $mapStore.getCanvas().style.cursor = '';
    }
  }
</script>

<SidebarHeader
  title={getCoordinateTitle($selectedCoordinates)}
  onBack={handleBack}
/>
<div class="py-2">
  {#if $selectedCoordinates}
    <OverlapList districts={districtsIntersectingAddress} {isLoading} />
  {/if}
</div>
