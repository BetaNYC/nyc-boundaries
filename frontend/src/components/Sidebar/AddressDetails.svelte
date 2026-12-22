<script lang="ts">
  import { selectedAddress } from '../../stores';
  import OverlapList from './OverlapList.svelte';
</script>

<p class="place" id="panel-title" tabindex="-1" data-panel-focus>{$selectedAddress?.name}</p>
{#if $selectedAddress}
  <OverlapList
    url={`https://bm-api.beta.nyc/pt_int_new?p_lng=${$selectedAddress.coords[0]}&p_lat=${$selectedAddress.coords[1]}`}
    loadingText="Finding the boundaries at this address…"
    emptyText="No boundaries found at this address. Try another address, or pick a point on the map."
  />
{/if}
