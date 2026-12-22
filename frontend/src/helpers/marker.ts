import * as maplibregl from 'maplibre-gl';
import mapTokens from '../styles/map-tokens.js';

// CIL Marker: a 24×32 pin in the boundary stroke color with an off-white dot
// Inline SVG lets the pin take its color from the map tokens
export function createMarker() {
  const element = document.createElement('div');
  // Decorative: the panel and search field show the same place
  element.setAttribute('aria-hidden', 'true');
  element.innerHTML = `<svg width="24" height="32" viewBox="0 0 24 32" xmlns="http://www.w3.org/2000/svg" style="display: block">
    <path d="M12 0C5.37 0 0 5.2 0 11.62C0 20.33 12 32 12 32C12 32 24 20.33 24 11.62C24 5.2 18.63 0 12 0Z" style= "fill: var(--cil-core-color-brand-beta-blue)"/>
    <path d="M12 16C14.4853 16 16.5 13.9853 16.5 11.5C16.5 9.01472 14.4853 7 12 7C9.51472 7 7.5 9.01472 7.5 11.5C7.5 13.9853 9.51472 16 12 16Z" style="fill: var(--cil-color-surface-default)"/>
  </svg>`;
  // The pin's bottom tip sits on the location
  return new maplibregl.Marker({ element, anchor: 'bottom' });
}
