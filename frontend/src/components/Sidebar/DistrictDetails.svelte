<script lang="ts">
  import { get } from 'svelte/store';
  import { layers, districtName } from '../../assets/boundaries';
  import {
    selectedBoundaryMap,
    selectedDistrict,
    mapStore,
    showSupabaseConnectionErrorPopup
  } from '../../stores';
  import { sortedDistricts, resetZoom } from '../../helpers/helpers';
  import OverlapList from './OverlapList.svelte';
  import Button from '../../lib/cil/Button.svelte';
  import WebpageLink from '../../lib/cil/WebpageLink.svelte';
  import type { Feature } from 'geojson';

  let districts: Feature[] | undefined = $state.raw();
  let isLoading = $state(true);

  let layer = $derived($selectedBoundaryMap ? layers[$selectedBoundaryMap] : undefined);
  let name = $derived(
    layer && $selectedDistrict ? districtName($selectedBoundaryMap!, $selectedDistrict) : ''
  );
  let webpage = $derived(
    layer?.formatUrl && $selectedDistrict ? layer.formatUrl($selectedDistrict) : undefined
  );

  // Waits 250ms so quick changes of district make one request
  $effect(() => {
    const boundId = $selectedBoundaryMap;
    const featureId = $selectedDistrict;
    if (!boundId || !featureId) return;
    isLoading = true;
    const timer = setTimeout(async () => {
      const result = await queryIntersectingDistricts(boundId, featureId);
      // An answer for a district the user has already left is dropped
      if (boundId !== get(selectedBoundaryMap) || featureId !== get(selectedDistrict)) return;
      districts = result;
      isLoading = false;
    }, 250);
    return () => clearTimeout(timer);
  });

  async function queryIntersectingDistricts(boundId: string, featureId: string) {
    const intersectsUrl = `https://bm-api.beta.nyc/district_int_new?boundid=${boundId}&featureid=${featureId}`;
    const options = {
      headers: {
        'Accept': 'application/geo+json'
      }
    };
    return await fetch(intersectsUrl, options)
      .then(res => res.json())
      .then(({ features }) => {
        return sortedDistricts(features);
      })
      .catch(error => {
        console.error('Error fetching intersecting districts:', error);
        if (error instanceof TypeError && (error.message.toLowerCase().includes('failed to fetch') || error.message.toLowerCase().includes('networkerror'))) {
          showSupabaseConnectionErrorPopup.set(true);
        }
        return [];
      });
  }

  function back() {
    resetZoom($mapStore);
    selectedDistrict.set(null);
  }
</script>

<!-- The webpage link sits over the first line, in the rows' link column -->
<div class="title-line">
  <Button back id="panel-title" data-panel-focus onclick={back}>
    <span class="name" class:beside-link={webpage}>{name}</span>
    <span class="type">{layer?.name_plural}</span>
  </Button>
  {#if webpage}
    <WebpageLink href={webpage} {name} />
  {/if}
</div>
<OverlapList
  {districts}
  {isLoading}
  loadingText="Finding the overlapping districts…"
  sortable
/>

<style>
  .title-line {
    position: relative;
    display: flex;
    flex: none;
  }

  /* On the right, inset by the rows' scrollbar to line up with their links */
  .title-line > :global(a) {
    position: absolute;
    top: 0;
    right: var(--scrollbar, 0px);
  }

  .name,
  .type {
    display: block;
  }

  /* Only the name's line makes room for the link */
  .beside-link {
    padding-right: calc(var(--cil-size-target-sm) + var(--cil-space-100) + var(--scrollbar, 0px));
  }

  /* The selected boundary type, 4px under the district's name */
  .type {
    margin-top: var(--cil-space-100);
    color: var(--cil-color-text-secondary);
  }
</style>
