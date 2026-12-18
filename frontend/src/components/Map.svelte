<script lang="ts">
  import {
    selectedBoundaryMap,
    selectedDistrict,
    mapStore,
    hoveredDistrictId,
    showSupabaseConnectionErrorPopup
  } from '../stores';
  import type { Feature } from 'geojson';
  import * as maplibregl from 'maplibre-gl';
  import 'maplibre-gl/dist/maplibre-gl.css';
  import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
  import { Protocol } from 'pmtiles';
  import mapTokens from '../styles/map-tokens.js';
  import { layers } from '../assets/boundaries';
  import * as turf from '@turf/turf';
  import {
    defaultZoom,
    findPolylabel,
    getDistrictFromSource,
    zoomToBound
  } from '../helpers/helpers';

  let map: maplibregl.Map;
  let isSourceLoaded = false;
  let prevLayerId: string | null = null;
  let prevDistrictId: string | null = null;

  // For MapLibre to find its worker
  maplibregl.setWorkerUrl(maplibreWorkerUrl);
  // The basemap's tiles are PMTiles files, read with range requests
  maplibregl.addProtocol('pmtiles', new Protocol().tile);

  function initMap(container: any) {
    map = new maplibregl.Map({
      container,
      // Switch to Beta's self-hosted basemap
      style: 'https://basemap.beta.nyc/style.json',
      minZoom: 9,
      maxZoom: 16,
      maxBounds: [
        [-74.66184938203348, 40.25252938803669], // Southwestern NYC bounds + buffer
        [-72.97034397052578, 41.282818272331866] // Northeastern NYC bounds + buffer
      ],
      ...defaultZoom
    });

    map.addControl(
      new maplibregl.NavigationControl({ showCompass: false }),
      'bottom-right'
    );

    // Override default browser zoom hotkeys
    window.addEventListener(
      'keydown',
      e => {
        if (e.metaKey && (e.key === '=' || e.key === '-')) {
          e.preventDefault();
          e.key === '=' && map.zoomIn();
          e.key === '-' && map.zoomOut();
        }
      },
      true
    );

    map.on('click', () => onDistrictChange(null));

    $mapStore = map;
    $mapStore.resize();

    return {
      destroy: () => {
        map.remove();
        $mapStore = map;
      }
    };
  }

  function clearMap() {
    if ($mapStore && prevLayerId) {
      // Remove previous layers
      $mapStore.getLayer(`${prevLayerId}-layer`) &&
        $mapStore.removeLayer(`${prevLayerId}-layer`);

      $mapStore.getLayer(`${prevLayerId}-stroke-layer`) &&
        $mapStore.removeLayer(`${prevLayerId}-stroke-layer`);

      $mapStore.getLayer(`${prevLayerId}-label-layer`) &&
        $mapStore.removeLayer(`${prevLayerId}-label-layer`);
    }
  }

  async function showMap(boundaryId: string) {
    clearMap();

    // Load source if not already loaded
    if ($mapStore && !$mapStore.getSource(boundaryId)) {
      const url = layers[boundaryId].apiUrl;
      const options = {
        headers: {
          'Accept': 'application/geo+json'
        }
      };
      let data = null;
      try {
        const response = await fetch(url, options);
        if (!response.ok) {
          // Handle HTTP errors like 4xx, 5xx
          console.error('HTTP error fetching map data:', response.status, response.statusText);
          showSupabaseConnectionErrorPopup.set(true); 
        } else {
          data = await response.json();
        }
      } catch (error) {
        console.error('Network error fetching map data:', error);
        if (error instanceof TypeError && (error.message.toLowerCase().includes('failed to fetch') || error.message.toLowerCase().includes('networkerror'))) {
          showSupabaseConnectionErrorPopup.set(true);
        }
        // data stays null
      }

      if (!data) {
        console.error('Failed to load map data for', boundaryId);
        return; // Exit if data couldn't be fetched/parsed
      }

      $mapStore
        .addSource(boundaryId, {
          type: 'geojson',
          promoteId: 'namecol',
          data
        })
        .addSource(`${boundaryId}-centerpoints`, {
          type: 'geojson',
          data: {
            type: 'FeatureCollection',
            // MapLibre reads the polygon source's data after this runs
            features: data.features.map((feature: Feature) => ({
              ...feature,
              geometry: {
                type: 'Point',
                coordinates: findPolylabel(feature)
              }
            }))
          }
        });

      $mapStore.on('sourcedata', (source: maplibregl.MapSourceDataEvent) => {
        if (source.sourceId === boundaryId && source.isSourceLoaded) {
          const features = map?.querySourceFeatures(boundaryId);
          isSourceLoaded = !!features?.length;
        }
      });
    }

    if ($mapStore) {
      $mapStore
        .addLayer({
          id: `${boundaryId}-layer`,
          type: 'fill',
          source: boundaryId,
          paint: {
            // Each fill token carries its own opacity
            'fill-color': [
              'case',
              ['boolean', ['feature-state', 'selected'], false],
              mapTokens.boundary.fill.selected,
              mapTokens.boundary.fill.default
            ]
          }
        })
        .addLayer({
          id: `${boundaryId}-stroke-layer`,
          type: 'line',
          source: boundaryId,
          paint: {
            'line-color': mapTokens.boundary.stroke,
            'line-width': [
              'case',
              [
                'any',
                ['boolean', ['feature-state', 'hover'], false],
                ['boolean', ['feature-state', 'selected'], false]
              ],
              mapTokens.boundary['stroke-width'].active,
              mapTokens.boundary['stroke-width'].default
            ]
          }
        })
        .addLayer({
          id: `${boundaryId}-label-layer`,
          type: 'symbol',
          source: `${boundaryId}-centerpoints`,
          paint: {
            'text-color': mapTokens.boundary.label.text,
            'text-halo-color': mapTokens.boundary.label.halo,
            'text-halo-width': mapTokens.boundary.label['halo-width']
          },
          layout: {
            'text-field': ['get', 'namecol'],
            // The basemap serves glyphs for its own fonts only
            'text-font': ['AUTHENTIC Sans Pro 90'],
            'text-size': ['interpolate', ['linear'], ['zoom'], 11, 12.5, 32, 60]
          }
        });

      const popup = new maplibregl.Popup({
        closeButton: false,
        closeOnClick: false
      });

      $mapStore.on('mousemove', `${boundaryId}-layer`, (e: maplibregl.MapLayerMouseEvent) => {
        $mapStore.getCanvas().style.cursor = 'pointer';

        if (e.features) {
          if (e.features.length > 0) {
            if ($hoveredDistrictId !== null) {
              $mapStore?.setFeatureState(
                { source: boundaryId, id: $hoveredDistrictId },
                { hover: false }
              );
            }
            $hoveredDistrictId = e.features[0].properties?.namecol;
            $mapStore.setFeatureState(
              { source: boundaryId, id: $hoveredDistrictId },
              { hover: true }
            );
          }

          popup
            .setLngLat(e.lngLat)
            .setHTML(
              `<div class="flex items-center -mb-1"><div class="text-2xl mr-2">${
                layers[boundaryId].icon
              }</div><div class="pr-1"><div class="text-xs text-gray-500">${
                layers[boundaryId].name
              }</div><div class="text-sm font-semibold">${layers[
                boundaryId
              ].formatContent(
                e.features[0].properties?.namecol
              )}</div></div></div>`
            )
            .setOffset(8)
            .addTo(map);
        }
      });

      $mapStore.on('mouseleave', `${boundaryId}-layer`, () => {
        $mapStore.getCanvas().style.cursor = '';

        if ($hoveredDistrictId !== null) {
          $mapStore.setFeatureState(
            { source: boundaryId, id: $hoveredDistrictId },
            { hover: false }
          );
        }

        hoveredDistrictId.set(undefined);

        popup.remove();
      });

      $mapStore.on('click', `${boundaryId}-layer`, (e: maplibregl.MapLayerMouseEvent) => {
        if (e.features) {
          zoomToBound($mapStore, turf.bbox(e.features[0]));
          onDistrictChange(e.features[0].properties?.namecol, true);
        }
      });
    }

    // Prepare for future boundary change
    prevLayerId = boundaryId;
  }

  function onDistrictChange(
    districtId: string | null,
    interactionFromClick: boolean = false
  ) {
    // Remove existing clicked states
    if (prevDistrictId && $selectedBoundaryMap) {
      $mapStore?.setFeatureState(
        { source: $selectedBoundaryMap, id: prevDistrictId },
        { selected: false }
      );
    }

    $selectedDistrict = districtId;

    // Fetch bbox from districtId and fly to it
    // A click has already flown in before this runs
    if ($mapStore && $selectedBoundaryMap && $selectedDistrict) {
      if (!interactionFromClick) {
        const feature = getDistrictFromSource(
          $mapStore,
          $selectedBoundaryMap,
          $selectedDistrict
        );
        if (feature) {
          zoomToBound($mapStore, turf.bbox(feature));
        }
      }

      $mapStore.setFeatureState(
        { source: $selectedBoundaryMap, id: $selectedDistrict },
        { selected: true }
      );
    }

    prevDistrictId = $selectedDistrict;
  }

  $: if ($mapStore) {
    $selectedBoundaryMap ? showMap($selectedBoundaryMap) : clearMap();
  }
  $: isSourceLoaded && onDistrictChange($selectedDistrict);
</script>

<div id="map" class="flex-1 h-full" use:initMap></div>
