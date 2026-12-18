<script lang="ts">
  import {
    selectedBoundaryMap,
    selectedDistrict,
    mapStore,
    hoveredDistrictId,
    showSupabaseConnectionErrorPopup
  } from '../stores';
  import type { Feature, FeatureCollection } from 'geojson';
  import mapboxgl from 'mapbox-gl';
  import 'mapbox-gl/dist/mapbox-gl.css';
  import { layers } from '../assets/boundaries';
  import * as turf from '@turf/turf';
  import {
    defaultZoom,
    findPolylabel,
    zoomToBound
  } from '../helpers/helpers';

  let map: mapboxgl.Map;
  let isSourceLoaded = false;
  let prevLayerId: string | null = null;
  let prevDistrictId: string | null = null;
  let prevSourceId: string | null = null;
  // Fetched boundary data by boundary type
  const sourceData: Record<string, FeatureCollection> = {};

  mapboxgl.accessToken =
    'pk.eyJ1IjoiYmV0YW55YyIsImEiOiJhdEk0RmZ3In0.z3ayA_ZWlFP7Co7h-T-6WQ';

  function initMap(container: any) {
    map = new mapboxgl.Map({
      container,
      style: 'mapbox://styles/betanyc/cmg9rchji006d01qwhyjpftbp',
      minZoom: 9,
      maxZoom: 16,
      maxBounds: [
        [-74.66184938203348, 40.25252938803669], // Southwestern NYC bounds + buffer
        [-72.97034397052578, 41.282818272331866] // Northeastern NYC bounds + buffer
      ],
      ...defaultZoom
    });

    map.addControl(
      new mapboxgl.NavigationControl({ showCompass: false }),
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

      sourceData[boundaryId] = data;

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
            // New objects keep sourceData's polygons intact
            features: data.features.map((feature: Feature) => ({
              ...feature,
              geometry: {
                type: 'Point',
                coordinates: findPolylabel(feature)
              }
            }))
          }
        });

      $mapStore.on('sourcedata', (source: mapboxgl.MapSourceDataEvent) => {
        if (source.sourceId === boundaryId && source.isSourceLoaded) {
          const features = map?.querySourceFeatures(boundaryId);
          isSourceLoaded = !!features?.length;
        }
      });

      // A district chosen while this data was loading has had no fly-to or selected state yet
      onDistrictChange($selectedDistrict);
    }

    if ($mapStore) {
      $mapStore
        .addLayer({
          id: `${boundaryId}-layer`,
          type: 'fill',
          source: boundaryId,
          paint: {
            'fill-color': '#2463eb',
            'fill-opacity': [
              'case',
              ['boolean', ['feature-state', 'selected'], false],
              0.2,
              0.05
            ]
          }
        })
        .addLayer({
          id: `${boundaryId}-stroke-layer`,
          type: 'line',
          source: boundaryId,
          paint: {
            'line-color': '#2463eb',
            'line-width': [
              'case',
              [
                'any',
                ['boolean', ['feature-state', 'hover'], false],
                ['boolean', ['feature-state', 'selected'], false]
              ],
              2,
              1
            ]
          }
        })
        .addLayer({
          id: `${boundaryId}-label-layer`,
          type: 'symbol',
          source: `${boundaryId}-centerpoints`,
          paint: {
            'text-color': '#2463eb',
            'text-halo-color': 'rgba(255,255,255,0.9)',
            'text-halo-width': 2
          },
          layout: {
            'text-field': ['get', 'namecol'],
            'text-size': ['interpolate', ['linear'], ['zoom'], 11, 12.5, 32, 60]
          }
        });

      const popup = new mapboxgl.Popup({
        closeButton: false,
        closeOnClick: false
      });

      $mapStore.on('mousemove', `${boundaryId}-layer`, (e: mapboxgl.MapMouseEvent & { features?: mapboxgl.MapboxGeoJSONFeature[] }) => {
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

      $mapStore.on('click', `${boundaryId}-layer`, (e: mapboxgl.MapMouseEvent & { features?: mapboxgl.MapboxGeoJSONFeature[] }) => {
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
    // Clears the previous district on the source it was selected in
    // The boundary type may have changed since
    if (prevDistrictId && prevSourceId && $mapStore?.getSource(prevSourceId)) {
      $mapStore.setFeatureState(
        { source: prevSourceId, id: prevDistrictId },
        { selected: false }
      );
    }

    $selectedDistrict = districtId;

    // Fetch bbox from districtId and fly to it
    // A click has already flown in before this runs
    if (
      $mapStore &&
      $selectedBoundaryMap &&
      $selectedDistrict &&
      sourceData[$selectedBoundaryMap]
    ) {
      if (!interactionFromClick) {
        const features = sourceData[$selectedBoundaryMap].features.filter(
          feature => feature.properties?.namecol === $selectedDistrict
        );
        if (features.length) {
          zoomToBound(
            $mapStore,
            turf.bbox({ type: 'FeatureCollection', features })
          );
        }
      }

      $mapStore.setFeatureState(
        { source: $selectedBoundaryMap, id: $selectedDistrict },
        { selected: true }
      );
    }

    prevDistrictId = $selectedDistrict;
    prevSourceId = $selectedBoundaryMap;
  }

  $: if ($mapStore) {
    $selectedBoundaryMap ? showMap($selectedBoundaryMap) : clearMap();
  }
  // Also runs on a boundary change
  // A district ID can repeat across boundary types
  $: {
    $selectedBoundaryMap;
    if (isSourceLoaded) onDistrictChange($selectedDistrict);
  }
</script>

<div id="map" class="flex-1 h-full" use:initMap />
