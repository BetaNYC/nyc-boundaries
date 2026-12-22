<script lang="ts">
  import { layers, districtName } from '../../assets/boundaries';
  import {
    selectedBoundaryMap,
    selectedDistrict,
    mapStore
  } from '../../stores';
  import { resetZoom } from '../../helpers/helpers';
  import OverlapList from './OverlapList.svelte';
  import Button from '../../lib/cil/Button.svelte';
  import WebpageLink from '../../lib/cil/WebpageLink.svelte';

  let layer = $derived($selectedBoundaryMap ? layers[$selectedBoundaryMap] : undefined);
  let name = $derived(
    layer && $selectedDistrict ? districtName($selectedBoundaryMap!, $selectedDistrict) : ''
  );
  let webpage = $derived(
    layer?.formatUrl && $selectedDistrict ? layer.formatUrl($selectedDistrict) : undefined
  );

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
{#if $selectedBoundaryMap && $selectedDistrict}
  <!-- Waits so quick changes of district make one request -->
  <OverlapList
    url={`https://bm-api.beta.nyc/district_int_new?boundid=${encodeURIComponent($selectedBoundaryMap)}&featureid=${encodeURIComponent($selectedDistrict)}`}
    wait={250}
    loadingText="Finding the overlapping districts…"
    emptyText="No overlapping districts found."
    sortable
  />
{/if}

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
