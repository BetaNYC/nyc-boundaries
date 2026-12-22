<script lang="ts">
  import { onDestroy } from 'svelte';
  import {
    mapStore,
    addressMarker,
    coordinatesMarker,
    isSelectingCoordinates,
    selectedCoordinates
  } from '../../stores';
  import OverlapList from './OverlapList.svelte';
  import type { LngLat } from 'maplibre-gl';
  import * as maplibregl from 'maplibre-gl';
  import { attachContextMenuToMarker } from '../../helpers/helpers';
  import { createMarker } from '../../helpers/marker';

  let cleanupContextMenu: (() => void) | null = null;

  // Latitude, longitude to 6 decimals: the marker's copy menu format
  function getCoordinateTitle(lngLat: LngLat | null) {
    return lngLat
      ? `${lngLat.lat.toFixed(6)}, ${lngLat.lng.toFixed(6)}`
      : 'Click a point on the map';
  }

  $: if ($mapStore && $selectedCoordinates) {
    $mapStore.flyTo({ center: $selectedCoordinates, zoom: 13 });

    if (cleanupContextMenu) {
      cleanupContextMenu();
      cleanupContextMenu = null;
    }
    if ($addressMarker) $addressMarker.remove();
    if ($coordinatesMarker) $coordinatesMarker.remove();
    $coordinatesMarker = createMarker().setLngLat($selectedCoordinates).addTo($mapStore);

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

<p class="place" id="panel-title" tabindex="-1" data-panel-focus>
  {getCoordinateTitle($selectedCoordinates)}
</p>
{#if $selectedCoordinates}
  <OverlapList
    url={`https://bm-api.beta.nyc/pt_int_new?p_lng=${$selectedCoordinates.lng}&p_lat=${$selectedCoordinates.lat}`}
    loadingText="Finding the boundaries at this point…"
    emptyText="No boundaries found at this point. Pick a point within NYC."
  />
{/if}

