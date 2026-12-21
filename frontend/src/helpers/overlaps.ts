import type { Feature } from 'geojson';
import { layers, districtName } from '../assets/boundaries';
import type { SortKey, SortDirection } from '../lib/cil/SortHeader.svelte';

export type OverlapGroup = { id: string; rows: { feature: Feature; name: string }[] };

const collator = new Intl.Collator(undefined, { numeric: true });
const share = (d: Feature) => Number(d.properties?.intersection_pct ?? 0);

// One group per boundary type, in the legend's order, without the excluded type
// Rows sort by the name the list shows, numbers in numeric order, or by share of area
export function groupOverlaps(
  districts: Feature[],
  exclude: string | null,
  key: SortKey,
  direction: SortDirection
): OverlapGroup[] {
  return Object.keys(layers)
    .filter(id => id !== exclude)
    .map(id => {
      const rows = districts
        .filter(d => d.properties?.id === id)
        .map(d => ({ feature: d, name: districtName(id, d.properties?.namecol) }));
      rows.sort((a, b) => {
        const order =
          key === 'name' ? collator.compare(a.name, b.name) : share(a.feature) - share(b.feature);
        return direction === 'ascending' ? order : -order;
      });
      return { id, rows };
    })
    .filter(group => group.rows.length);
}

// One tab-separated line per row, in the groups' order: type, district name, share of area
export function clipboardText(groups: OverlapGroup[]) {
  return groups
    .flatMap(group =>
      group.rows.map(({ feature }) =>
        [layers[group.id].name, feature.properties?.namecol, feature.properties?.intersection_pct].join('\t')
      )
    )
    .join('\n');
}
