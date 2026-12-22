import { afterEach, expect, test, vi } from 'vitest';
import { matchAddress, searchAddresses } from './geosearch';

const feature = (housenumber: string) => ({
  geometry: { coordinates: [-73.9, 40.7] },
  properties: { housenumber, street: 'NASSAU AVENUE', borough: 'Brooklyn', postalcode: '11222' }
});

afterEach(() => vi.unstubAllGlobals());

test('matches a linked address by its whole name only', async () => {
  vi.stubGlobal('fetch', async () => Response.json({ features: [feature('181'), feature('114')] }));
  const found = await searchAddresses('nassau');

  expect(matchAddress(found, ' 114  Nassau Avenue, Brooklyn, 11222')?.street).toBe('114 NASSAU AVENUE');
  expect(matchAddress(found, '99999 NASSAU AVENUE, Brooklyn, 11222')).toBeUndefined();
});
