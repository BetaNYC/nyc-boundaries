import type { Feature } from 'geojson';

// Rejects when the request fails or the API answers with an error
export async function fetchFeatures(url: string, signal?: AbortSignal): Promise<Feature[]> {
  const response = await fetch(url, { headers: { Accept: 'application/geo+json' }, signal });
  // The API answers 404 when it finds no boundaries
  if (response.status === 404) return [];
  if (!response.ok) throw new Error(`${response.status} from ${url}`);
  return (await response.json()).features;
}
