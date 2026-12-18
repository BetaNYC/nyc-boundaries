<script lang="ts">
  import {
    isSelectingCoordinates,
    selectedAddress,
    selectedBoundaryMap,
    selectedCoordinates,
    selectedDistrict
  } from '../../stores';
  import DefaultDetails from './DefaultDetails.svelte';
  import AddressDetails from './AddressDetails.svelte';
  import BoundaryDetails from './BoundaryDetails.svelte';
  import DistrictDetails from './DistrictDetails.svelte';
  import CoordinateDetails from './CoordinateDetails.svelte';
</script>

<nav
  id="sidebar"
  class="w-full h-1/2 md:h-full md:w-80 overflow-auto shadow-lg text-gray-900 flex flex-col"
>
  <div class="flex-1">
    {#if $selectedBoundaryMap && $selectedDistrict}
      <DistrictDetails />
    {:else if $selectedBoundaryMap && !$selectedDistrict}
      <BoundaryDetails />
    {:else if $selectedAddress}
      <AddressDetails />
    {:else if $isSelectingCoordinates || $selectedCoordinates}
      <CoordinateDetails />
    {:else}
      <DefaultDetails />
    {/if}
  </div>
</nav>
