import { describe, expect, it } from 'vitest';
import type { Feature } from 'geojson';
import { groupOverlaps, clipboardText } from './overlaps';

const district = (id: string, namecol: string, intersection_pct: number): Feature => ({
  type: 'Feature',
  geometry: null as never,
  properties: { id, namecol, intersection_pct }
});

// School Districts come after City Council Districts in the legend
const districts = [
  district('sd', '22', 100),
  district('cc', '10', 30),
  district('cc', '2', 50),
  district('cc', '9', 20),
  district('fb', '41', 100)
];

const names = (groups: ReturnType<typeof groupOverlaps>) =>
  groups.map(g => [g.id, g.rows.map(r => r.name)]);

describe('groupOverlaps', () => {
  it('sorts names with numbers in numeric order', () => {
    expect(names(groupOverlaps(districts, 'fb', 'name', 'ascending'))).toEqual([
      ['cc', ['District 2', 'District 9', 'District 10']],
      ['sd', ['District 22']]
    ]);
  });

  it('sorts by share of area, largest first when descending', () => {
    expect(names(groupOverlaps(districts, 'fb', 'area', 'descending'))[0]).toEqual([
      'cc',
      ['District 2', 'District 10', 'District 9']
    ]);
  });

  it('leaves out the selected type and keeps every other type', () => {
    expect(groupOverlaps(districts, null, 'name', 'ascending').map(g => g.id)).toEqual(['cc', 'sd', 'fb']);
  });
});

describe('clipboardText', () => {
  it('writes the rows in the order the panel shows them', () => {
    const groups = groupOverlaps(districts, 'fb', 'area', 'descending');
    expect(clipboardText(groups).split('\n')).toEqual([
      'City Council District\t2\t50',
      'City Council District\t10\t30',
      'City Council District\t9\t20',
      'School District\t22\t100'
    ]);
  });
});
