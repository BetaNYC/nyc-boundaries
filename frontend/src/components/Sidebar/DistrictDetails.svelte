<script lang="ts">
  import { get } from 'svelte/store';
  import { layers } from '../../assets/boundaries';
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
  let title = $derived(getDistrictTitle($selectedBoundaryMap, $selectedDistrict));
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

  function getDistrictTitle(boundaryId: string | null, districtId: string | null) {
    if (boundaryId && districtId && layers[boundaryId]) {
      if (boundaryId === 'nta') {
        return districtId;
      } else if (boundaryId === 'bid') {
        return `${layers[boundaryId].formatContent(districtId)} BID`;
      } else {
        return `${layers[boundaryId].name} ${layers[boundaryId].formatContent(districtId)}`;
      }
    }
    return 'Unknown District';
  }

  function back() {
    resetZoom($mapStore);
    selectedDistrict.set(null);
  }
</script>

<!-- The webpage link sits in the rows' link column -->
<div class="title-line">
  <Button back id="panel-title" data-panel-focus onclick={back}>{title}</Button>
  {#if webpage}
    <WebpageLink href={webpage} name={title} />
  {/if}
</div>
<OverlapList
  {districts}
  {isLoading}
  loadingText="Finding the overlapping districts…"
  sortable
/>

<style>
  /* Right padding as wide as the rows' scrollbar keeps the webpage link in their link column */
  .title-line {
    display: flex;
    flex: none;
    padding-right: var(--scrollbar, 0px);
    align-items: center;
    justify-content: space-between;
    gap: var(--cil-space-100);
  }
</style>
