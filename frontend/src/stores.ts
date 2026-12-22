import type { Feature } from 'geojson';
import type { LngLat } from 'maplibre-gl';
import type * as maplibregl from 'maplibre-gl';
import { derived, writable } from 'svelte/store';
import { layers } from './assets/boundaries';
import { fetchFeatures } from './helpers/fetchFeatures';

export type Address = {
  name: string;
  coords: [number, number];
};

const params = new URLSearchParams(window.location.search);

export function getLngLatObjectFromUrl(
  lng: string | null,
  lat: string | null
): LngLat | null {
  if (!lng || !lat) {
    return null;
  }
  return { lng: parseFloat(lng), lat: parseFloat(lat) } as LngLat;
}

export const selectedBoundaryMap = writable<string | null>(params.get('map'));
export const selectedDistrict = writable<string | null>(params.get('dist'));
export const hoveredDistrictId = writable<string | number | undefined>();
export const selectedAddress = writable<Address | null>();
export const addressMarker = writable<maplibregl.Marker>();
export const selectedCoordinates = writable<LngLat | null>(
  getLngLatObjectFromUrl(params.get('lng'), params.get('lat'))
);
export const coordinatesMarker = writable<maplibregl.Marker>();
export const isSelectingCoordinates = writable<boolean>(false);
export const isLegendOpen = writable<boolean>(true);
// An object: setting the same message again still notifies
export const toast = writable<{ message: string } | null>(null);
// The district under the pointer, for the map's tooltip
export const mapHover = writable<{ x: number; y: number; name: string; type: string } | null>(null);
export const mapStore = writable<maplibregl.Map>();
// Adding one runs the requests on screen again
export const retries = writable(0);
// Why the search has no addresses to show
export const searchProblem = writable<'none' | 'failed' | null>(null);

// The selected boundary type's districts, shared by the map and the panel
// Loading until it has features or has failed
export type BoundaryLoad = { id: string; features?: Feature[]; failed?: boolean };

const loadedBoundaries: Record<string, BoundaryLoad> = {};

export const boundaryLoad = derived<[typeof selectedBoundaryMap, typeof retries], BoundaryLoad | null>(
  [selectedBoundaryMap, retries],
  ([id], set) => {
    if (!id || !layers[id]) return set(null);
    if (loadedBoundaries[id]) return set(loadedBoundaries[id]);
    set({ id });
    // An answer for a type the user has already left is kept but not shown
    let current = true;
    fetchFeatures(layers[id].apiUrl)
      .then(features => {
        // Every boundary type has districts
        if (!features.length) throw new Error(`No districts for ${id}`);
        loadedBoundaries[id] = { id, features };
        if (current) set(loadedBoundaries[id]);
      })
      .catch(error => {
        console.error('Error fetching boundaries:', error);
        if (current) set({ id, failed: true });
      });
    return () => {
      current = false;
    };
  },
  null
);

export type ContextMenuState = {
  isOpen: boolean;
  position: { x: number; y: number };
  coordinates: { lng: number; lat: number };
} | null;

export const contextMenuState = writable<ContextMenuState>(null);
