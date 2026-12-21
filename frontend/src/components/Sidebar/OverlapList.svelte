<script lang="ts">
  import {
    mapStore,
    selectedBoundaryMap,
    selectedDistrict,
    selectedCoordinates,
    toast
  } from '../../stores';
  import { layers } from '../../assets/boundaries';
  import { groupOverlaps, clipboardText } from '../../helpers/overlaps';
  import mapTokens from '../../styles/map-tokens.js';
  import type { Feature } from 'geojson';
  import Button from '../../lib/cil/Button.svelte';
  import ListGroup from '../../lib/cil/ListGroup.svelte';
  import ListRow from '../../lib/cil/ListRow.svelte';
  import SortHeader, { type SortKey, type SortDirection } from '../../lib/cil/SortHeader.svelte';
  import { scrollbarWidth } from '../../helpers/scrollbarWidth';

  let {
    districts,
    isLoading,
    loadingText,
    sortable = false
  }: {
    districts: Feature[] | undefined;
    isLoading: boolean;
    loadingText: string;
    sortable?: boolean;
  } = $props();

  let key: SortKey = $state('name');
  let direction: SortDirection = $state('ascending');
  let announcement = $state('');

  // Copy reads the same groups: the clipboard matches the panel
  let groups = $derived(groupOverlaps(districts ?? [], $selectedBoundaryMap, key, direction));

  function sort(k: SortKey) {
    if (k === key) direction = direction === 'ascending' ? 'descending' : 'ascending';
    else {
      key = k;
      direction = 'ascending';
    }
    announcement = `Sorted by ${k}, ${direction}`;
  }

  function copy() {
    navigator.clipboard
      .writeText(clipboardText(groups))
      .then(() => toast.set({ message: 'Overlaps copied to clipboard' }));
  }

  function percent(feature: Feature) {
    const pct = feature.properties?.intersection_pct;
    return pct === undefined || pct === null ? undefined : `${Number(pct).toFixed(1)}%`;
  }

  function showIntersectingDistrict(feature: Feature) {
    if (!$mapStore.getSource('intersecting-layer')) {
      $mapStore.addSource('intersecting-layer', {
        type: 'geojson',
        data: feature
      });
      $mapStore.addLayer({
        id: 'intersecting-layer',
        type: 'fill',
        source: 'intersecting-layer',
        paint: {
          'fill-color': mapTokens.overlap.fill
        }
      });
      $mapStore.addLayer({
        id: 'intersecting-stroke-layer',
        type: 'line',
        source: 'intersecting-layer',
        paint: {
          'line-color': mapTokens.overlap.stroke,
          'line-width': mapTokens.boundary['stroke-width'].active
        }
      });
    }
  }

  function hideIntersectingDistrict() {
    if ($mapStore.getSource('intersecting-layer')) {
      $mapStore
        .removeLayer('intersecting-layer')
        .removeLayer('intersecting-stroke-layer')
        .removeSource('intersecting-layer');
    }
  }
</script>

{#if isLoading || !districts}
  <p class="message">{loadingText}</p>
{:else if districts.length === 0}
  <p class="message">
    Couldn't load any districts. {$selectedCoordinates
      ? 'Make sure you select coordinates within NYC.'
      : ''}
  </p>
{:else}
  <div class="title-row">
    <h2 class="title">Overlaps</h2>
    <Button onclick={copy}>Copy to clipboard</Button>
  </div>
  <div class="divider" aria-hidden="true"></div>
  {#if sortable}
    <SortHeader {key} {direction} onsort={sort} />
    <div class="divider" aria-hidden="true"></div>
  {/if}
  <div class="scroll" use:scrollbarWidth>
    {#each groups as group, i (group.id)}
      <ListGroup
        heading={group.rows.length > 1 ? layers[group.id].name_plural : layers[group.id].name}
        divider={i < groups.length - 1}
      >
        {#each group.rows as row}
          <ListRow
            layerId={group.id}
            name={row.name}
            value={sortable ? percent(row.feature) : undefined}
            href={layers[group.id].formatUrl?.(row.feature.properties?.namecol)}
            onselect={() => {
              hideIntersectingDistrict();
              $selectedBoundaryMap = group.id;
              $selectedDistrict = row.feature.properties?.namecol;
            }}
            onhover={() => showIntersectingDistrict(row.feature)}
            onleave={hideIntersectingDistrict}
          />
        {/each}
      </ListGroup>
    {/each}
  </div>
  <div class="visually-hidden" role="status">{announcement}</div>
{/if}

<style>
  .title-row {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: space-between;
  }

  .title {
    font-size: var(--cil-core-font-size-14);
    line-height: var(--cil-core-font-line-height-14);
    font-weight: var(--cil-font-weight-bold);
    color: var(--cil-color-text-default);
  }

  .divider {
    flex: none;
    height: var(--cil-border-width-thin);
    background: var(--cil-color-border-divider);
  }

  /* The rows scroll while the title, Copy and the sort header stay */
  .scroll {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: var(--cil-space-100);
    min-height: 0;
    overflow-y: auto;
  }
</style>
