import { afterEach, expect, test, vi } from 'vitest';
import { fetchFeatures } from './fetchFeatures';

const answer = (body: unknown, status: number) =>
  vi.stubGlobal('fetch', async () => new Response(JSON.stringify(body), { status }));

afterEach(() => vi.unstubAllGlobals());

test('returns the features', async () => {
  answer({ features: [{ id: 1 }] }, 200);
  expect(await fetchFeatures('/x')).toEqual([{ id: 1 }]);
});

test('404 means no boundaries, not a failure', async () => {
  answer({ error: 'No boundaries found' }, 404);
  expect(await fetchFeatures('/x')).toEqual([]);
});

test('a server error rejects', async () => {
  answer({ error: 'db' }, 500);
  await expect(fetchFeatures('/x')).rejects.toThrow('500');
});
