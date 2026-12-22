import type { LngLat } from 'maplibre-gl';
import type * as maplibregl from 'maplibre-gl';
import { writable } from 'svelte/store';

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
export const showSupabaseConnectionErrorPopup = writable<boolean>(false);

export type ContextMenuState = {
  isOpen: boolean;
  position: { x: number; y: number };
  coordinates: { lng: number; lat: number };
} | null;

export const contextMenuState = writable<ContextMenuState>(null);
