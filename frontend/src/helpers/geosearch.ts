import { format_address } from '../assets/boundaries/format';
import type { Address } from '../stores';

export type Suggestion = Address & { street: string; place: string };

type GeoSearchFeature = {
  geometry: { coordinates: [number, number] };
  properties: { housenumber?: string; street: string; borough: string; postalcode?: string };
};

export async function searchAddresses(text: string): Promise<Suggestion[]> {
  const response = await fetch(
    `https://geosearch.planninglabs.nyc/v2/search?text=${encodeURIComponent(text)}`
  );
  const json: { features: GeoSearchFeature[] } = await response.json();
  return json.features.map(feature => {
    const p = feature.properties;
    return {
      name: format_address(p.street, p.borough, p.postalcode, p.housenumber),
      coords: feature.geometry.coordinates,
      street: [p.housenumber, p.street].filter(Boolean).join(' '),
      place: `${p.borough}, NY ${p.postalcode ?? ''}`.trim()
    };
  });
}

const normalize = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase();

// The suggestion with exactly this name, ignoring case and spacing
// GeoSearch answers an unknown house number with others on the street
export function matchAddress(suggestions: Suggestion[], name: string) {
  return suggestions.find(s => normalize(s.name) === normalize(name));
}
