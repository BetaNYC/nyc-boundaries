<script lang="ts">
  import { selectedAddress, showSupabaseConnectionErrorPopup } from '../../stores';
  import OverlapList from './OverlapList.svelte';
  import type { Feature } from 'geojson';

  let districtsIntersectingAddress: Feature[];
  let isLoading = false;

  async function queryAllDistrictsForCoordinates(lng: number, lat: number) {
    districtsIntersectingAddress = [];
    isLoading = true;
    const intersectsUrl = `https://bm-api.beta.nyc/pt_int_new?p_lng=${lng}&p_lat=${lat}`;
    const options = {
      headers: {
        'Accept': 'application/geo+json'
      }
    };
    await fetch(intersectsUrl, options)
      .then(res => res.json())
      .then(({ features }) => {
        isLoading = false;
        districtsIntersectingAddress = features;
      })
      .catch(error => {
        isLoading = false;
        console.error('Error fetching address details:', error);
        // Check for TypeError and specific network error messages
        if (error instanceof TypeError && (error.message.toLowerCase().includes('failed to fetch') || error.message.toLowerCase().includes('networkerror'))) {
          showSupabaseConnectionErrorPopup.set(true);
        }
        districtsIntersectingAddress = [];
      });
  }

  $: $selectedAddress &&
    queryAllDistrictsForCoordinates(
      $selectedAddress.coords[0],
      $selectedAddress.coords[1]
    );
</script>

<p class="place" id="panel-title" tabindex="-1" data-panel-focus>{$selectedAddress?.name}</p>
<OverlapList
  districts={districtsIntersectingAddress}
  {isLoading}
  loadingText="Finding the boundaries at this address…"
/>

