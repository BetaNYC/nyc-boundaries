<script lang="ts">
  import { get } from 'svelte/store';
  import { layers, districtName } from '../../assets/boundaries';
  import {
    selectedBoundaryMap,
    selectedDistrict,
    hoveredDistrictId,
    mapStore
  } from '../../stores';
  import { resetZoom, sortedDistricts } from '../../helpers/helpers';
  import { focusRing } from '../../helpers/focusRing';
  import Button from '../../lib/cil/Button.svelte';
  import ListRow from '../../lib/cil/ListRow.svelte';
  import type { Feature } from 'geojson';

  let filter = $state('');
  let districts: Feature[] = $state.raw([]);
  let isLoading = $state(true);

  let layerId = $derived($selectedBoundaryMap ?? '');
  let layer = $derived(layers[layerId]);
  let query = $derived(filter.trim().toLowerCase());
  let rows = $derived(
    districts
      .map(d => ({ id: d.properties?.namecol, name: districtName(layerId, d.properties?.namecol) }))
      .filter(row => row.name.toLowerCase().includes(query))
  );

  $effect(() => {
    const boundaryId = $selectedBoundaryMap;
    if (!boundaryId || !layers[boundaryId]) return;
    isLoading = true;
    filter = '';
    fetch(layers[boundaryId].apiUrl, { headers: { Accept: 'application/geo+json' } })
      .then(res => res.json())
      .then(({ features }) => {
        // An answer for a type the user has already left is dropped
        if (boundaryId !== get(selectedBoundaryMap)) return;
        districts = sortedDistricts(features);
        isLoading = false;
      });
  });

  function onDistrictMouseOver(districtId: string | undefined | null) {
    if ($hoveredDistrictId && $selectedBoundaryMap && typeof $hoveredDistrictId === 'string') {
      $mapStore.setFeatureState(
        { source: $selectedBoundaryMap, id: $hoveredDistrictId },
        { hover: false }
      );
    }
    if (typeof districtId === 'string' && districtId.length > 0) {
      $hoveredDistrictId = districtId;
      if ($selectedBoundaryMap) {
        $mapStore.setFeatureState(
          { source: $selectedBoundaryMap, id: $hoveredDistrictId },
          { hover: true }
        );
      }
    }
  }

  function onDistrictMouseOut(districtId: string | undefined | null) {
    if (typeof districtId === 'string' && districtId.length > 0 && $selectedBoundaryMap) {
      $mapStore.setFeatureState(
        { source: $selectedBoundaryMap, id: districtId },
        { hover: false }
      );
    }
    $hoveredDistrictId = undefined;
  }

  function back() {
    selectedBoundaryMap.set(null);
    resetZoom($mapStore);
  }
</script>

{#if layer}
  <div class="title-line">
    <Button back id="panel-title" data-panel-focus onclick={back}>{layer.name_plural}</Button>
  </div>
  <label class="filter" use:focusRing>
    <span class="search-icon" aria-hidden="true"></span>
    <input
      type="search"
      placeholder="Filter"
      aria-label="Filter {layer.name_plural}"
      autocomplete="off"
      bind:value={filter}
    />
  </label>
  {#if isLoading}
    <p class="message">Loading {layer.name_plural}…</p>
  {:else if !rows.length && query}
    <p class="message">No {layer.name_plural} match “{filter.trim()}”.</p>
  {:else}
    <ul class="scroll">
      {#each rows as row}
        <ListRow
          {layerId}
          name={row.name}
          href={layer.formatUrl?.(row.id)}
          onselect={() => selectedDistrict.set(row.id)}
          onhover={() => onDistrictMouseOver(row.id)}
          onleave={() => onDistrictMouseOut(row.id)}
        />
      {/each}
    </ul>
  {/if}
{/if}

<style>
  .title-line {
    display: flex;
    flex: none;
  }

  /* CIL Text Input, sm, with Border and a search icon */
  .filter {
    display: flex;
    flex: none;
    align-items: center;
    gap: var(--cil-space-100);
    height: var(--cil-size-target-sm);
    padding: 0 var(--cil-space-200);
    border: var(--cil-border-width-thin) solid var(--cil-color-border-control);
    border-radius: var(--cil-radius-md);
    background: var(--cil-color-surface-default);
  }

  .filter:global(.keyboard-focus) {
    outline: var(--cil-border-width-thick) solid var(--cil-color-border-focus);
    outline-offset: calc(-1 * var(--cil-border-width-thick));
  }

  .filter input {
    flex: 1;
    min-width: 0;
    border: 0;
    background: none;
    font-size: var(--cil-core-font-size-14);
    color: var(--cil-color-text-default);
    outline: none;
  }

  .filter input::placeholder {
    color: var(--cil-color-text-secondary);
  }

  .search-icon {
    flex: none;
    width: 14px;
    height: 14px;
    background-color: currentColor;
    mask: url('../../assets/icons/search.svg') center / contain no-repeat;
  }

  /* The rows scroll while the back button and filter stay */
  .scroll {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }
</style>
