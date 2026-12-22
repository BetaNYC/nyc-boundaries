<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { attachContextMenuToMarker } from '../helpers/helpers';
  import { matchAddress, searchAddresses, type Suggestion } from '../helpers/geosearch';
  import { focusRing } from '../helpers/focusRing';
  import { createMarker } from '../helpers/marker';
  import {
    mapStore,
    addressMarker,
    pendingAddress,
    selectedAddress,
    selectedBoundaryMap,
    selectedDistrict,
    selectedCoordinates,
    isSelectingCoordinates,
    retries,
    searchProblem
  } from '../stores';

  let query = $state('');
  let suggestions: Suggestion[] = $state.raw([]);
  let open = $state(false);
  let active = $state(-1);
  let status = $state('');
  let tipHidden = $state(false);
  let latest = 0;
  let input: HTMLInputElement;

  // The address and its marker stay as a reference while boundaries are selected
  // The pin becomes a clear button until the address is cleared
  let action = $derived($selectedAddress ? 'Clear address' : 'Pick coordinates');

  $effect(() => {
    const name = $selectedAddress?.name;
    untrack(() => {
      query = name ?? $pendingAddress ?? '';
      open = false;
    });
  });

  // Any new selection drops the search in progress, its alert and an unmatched link
  let mounted = false;
  $effect(() => {
    [$selectedAddress, $selectedBoundaryMap, $selectedDistrict, $selectedCoordinates, $isSelectingCoordinates];
    if (!mounted) {
      mounted = true;
      return;
    }
    clearTimeout(timer);
    latest++;
    suggestions = [];
    open = false;
    status = '';
    searchProblem.set(null);
    pendingAddress.set(null);
    // Replaces text typed over the address but not chosen
    if ($selectedAddress) query = $selectedAddress.name;
  });

  // Looks up the address in the page's link
  onMount(() => {
    if ($pendingAddress) search($pendingAddress);
  });

  // Try again on a failed search
  $effect(() => {
    $retries;
    untrack(() => {
      if ($searchProblem !== 'failed') return;
      searchProblem.set(null);
      input.focus();
      search(query);
    });
  });

  // The marker follows the address via search and browser history
  $effect(() => {
    const address = $selectedAddress;
    const map = $mapStore;
    if (!address || !map) return;
    const marker = createMarker().setLngLat(address.coords).addTo(map);
    $addressMarker = marker;
    const cleanupContextMenu = attachContextMenuToMarker(marker, () => ({
      lng: address.coords[0],
      lat: address.coords[1]
    }));
    return () => {
      cleanupContextMenu();
      marker.remove();
    };
  });

  // Zooms to the address only in its own view
  let addressInView = $derived($selectedBoundaryMap ? null : $selectedAddress);
  $effect(() => {
    if (addressInView) $mapStore?.flyTo({ center: addressInView.coords, zoom: 13 });
  });

  async function search(text: string) {
    // A delayed search for text the field no longer holds is dropped
    if (text !== query) return;
    const request = ++latest;
    if (!text.trim()) {
      suggestions = [];
      open = false;
      status = '';
      searchProblem.set(null);
      return;
    }
    try {
      const found = await searchAddresses(text);
      // A slower answer to an older query must not replace newer suggestions
      // Nor may an answer for text the field no longer holds
      if (request !== latest || text !== query) return;
      const match = $pendingAddress && matchAddress(found, $pendingAddress);
      if (match) {
        selectedAddress.set({ name: match.name, coords: match.coords });
        pendingAddress.set(null);
        return;
      }
      if (dropUnmatchedLink()) return;
      suggestions = found;
      status = suggestions.length
        ? `${suggestions.length} addresses found`
        : 'No addresses found';
      searchProblem.set(suggestions.length ? null : 'none');
    } catch {
      if (request !== latest || text !== query) return;
      if (dropUnmatchedLink()) return;
      suggestions = [];
      // The alert announces itself
      status = '';
      searchProblem.set('failed');
    }
    active = -1;
    open = suggestions.length > 0;
  }

  // A link's boundary type matters more than its unmatched address
  function dropUnmatchedLink() {
    if (!$pendingAddress || !$selectedBoundaryMap) return false;
    pendingAddress.set(null);
    query = '';
    return true;
  }

  let timer: ReturnType<typeof setTimeout>;

  function searchSoon(text: string) {
    clearTimeout(timer);
    timer = setTimeout(() => search(text), 200);
  }

  function choose(suggestion: Suggestion) {
    // Searches started before the choice can't reopen the list
    clearTimeout(timer);
    latest++;
    query = suggestion.name;
    open = false;
    status = '';
    suggestions = [];

    selectedAddress.set({ name: suggestion.name, coords: suggestion.coords });
    selectedCoordinates.set(null);
    selectedBoundaryMap.set(null);
    selectedDistrict.set(null);
  }

  function onkeydown(e: KeyboardEvent) {
    const count = suggestions.length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!count) return;
      e.preventDefault();
      open = true;
      const step = e.key === 'ArrowDown' ? 1 : -1;
      active = (active + step + count) % count;
    } else if (e.key === 'Enter' && open && active >= 0) {
      e.preventDefault();
      choose(suggestions[active]);
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      open = false;
    }
  }

  function clearAddress() {
    selectedAddress.set(null);
    input.focus();
  }

  function onCoordinateButtonClick() {
    selectedCoordinates.set(null);
    selectedAddress.set(null);
    selectedDistrict.set(null);
    selectedBoundaryMap.set(null);
    isSelectingCoordinates.set(!$isSelectingCoordinates);
  }
</script>

<div class="search">
  <div class="field" use:focusRing>
    <span class="icon search-icon" aria-hidden="true"></span>
    <input
      type="text"
      role="combobox"
      aria-label="Search by address"
      aria-autocomplete="list"
      aria-expanded={open}
      aria-controls="search-options"
      aria-activedescendant={open && active >= 0 ? `search-option-${active}` : undefined}
      placeholder="Search by address"
      autocomplete="off"
      bind:this={input}
      bind:value={query}
      oninput={() => {
        pendingAddress.set(null);
        // Emptying the field clears the address
        if (!query && $selectedAddress) selectedAddress.set(null);
        searchSoon(query);
      }}
      {onkeydown}
      onblur={() => (open = false)}
    />
    <button
      class="pin"
      aria-label={action}
      aria-pressed={$selectedAddress ? undefined : $isSelectingCoordinates}
      onclick={$selectedAddress ? clearAddress : onCoordinateButtonClick}
      onkeydown={e => e.key === 'Escape' && (tipHidden = true)}
      onblur={() => (tipHidden = false)}
      onmouseleave={() => (tipHidden = false)}
    >
      <span class="icon pin-icon" class:clear={$selectedAddress} aria-hidden="true"></span>
      <span class="tooltip" class:hidden={tipHidden} aria-hidden="true">
        {action}
      </span>
    </button>
  </div>
  <!-- Keeps focus in the field when an option is clicked -->
  <ul
    id="search-options"
    role="listbox"
    aria-label="Addresses"
    hidden={!open}
    onpointerdown={e => e.preventDefault()}
  >
    {#each suggestions as suggestion, i}
      <!-- The field handles the keys for its options -->
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <li
        id="search-option-{i}"
        role="option"
        aria-selected={i === active}
        class:active={i === active}
        onclick={() => choose(suggestion)}
      >
        <span class="street">{suggestion.street}</span>
        <span class="place">{suggestion.place}</span>
      </li>
    {/each}
  </ul>
  <div class="visually-hidden" role="status">{status}</div>
</div>

<style>
  .search {
    position: relative;
    width: 520px;
    min-width: 0;
  }

  .field {
    display: flex;
    align-items: center;
    gap: var(--cil-space-100);
    height: var(--cil-size-target-sm);
    padding: 0 3px 0 var(--cil-space-200);
    border-radius: var(--cil-radius-md);
    background: var(--cil-color-surface-default);
  }

  /* Only keyboard focus shows the ring */
  .field:global(.keyboard-focus) {
    outline: var(--cil-border-width-thick) solid var(--cil-color-border-focus);
    outline-offset: calc(-1 * var(--cil-border-width-thick));
  }

  input {
    flex: 1;
    min-width: 0;
    height: 100%;
    /* Moves the text down 1px: the font's capitals sit high in their line */
    padding-top: 2px;
    border: 0;
    background: none;
    font-size: var(--cil-core-font-size-14);
    color: var(--cil-color-text-default);
    outline: none;
  }

  input::placeholder {
    color: var(--cil-color-text-secondary);
  }

  .icon {
    flex: none;
    width: 14px;
    height: 14px;
    background-color: currentColor;
  }

  .search-icon {
    mask: url('../assets/icons/search.svg') center / contain no-repeat;
  }

  .pin-icon {
    mask: url('../assets/icons/push-pin.svg') center / contain no-repeat;
  }

  .pin-icon.clear {
    mask-image: url('../assets/icons/close.svg');
  }

  .pin {
    position: relative;
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: var(--cil-size-target-sm);
    height: var(--cil-size-target-sm);
    border-radius: var(--cil-radius-sm);
    color: var(--cil-color-text-default);
  }

  .pin:hover {
    background: var(--cil-color-interactive-hover);
  }

  /* The library has no on state for the pin */
  .pin[aria-pressed='true'] {
    background: var(--cil-color-interactive-pressed);
  }

  .pin:focus-visible {
    outline: var(--cil-border-width-thick) solid var(--cil-color-border-focus);
    outline-offset: 2px;
  }

  /* tooltip above the pin at the map's bottom edge */
  .tooltip {
    display: none;
    position: absolute;
    bottom: calc(100% + var(--cil-space-100));
    right: 0;
    padding: var(--cil-space-200);
    border: var(--cil-border-width-thin) solid var(--cil-color-border-strong);
    border-radius: var(--cil-radius-sm);
    background: var(--cil-color-surface-default);
    font-size: var(--cil-core-font-size-12);
    line-height: var(--cil-core-font-line-height-16);
    color: var(--cil-color-text-default);
    white-space: nowrap;
    text-box: trim-both cap alphabetic;
  }

  .pin:hover .tooltip,
  .pin:focus-visible .tooltip {
    display: block;
  }

  .pin .tooltip.hidden {
    display: none;
  }

  /* Opens upward from the field at the map's bottom edge */
  ul {
    position: absolute;
    bottom: calc(100% + var(--cil-space-100));
    left: 0;
    right: 0;
    max-height: 50vh;
    overflow-y: auto;
    padding: var(--cil-space-100);
    border: var(--cil-border-width-thin) solid var(--cil-color-border-control);
    border-radius: var(--cil-radius-md);
    background: var(--cil-color-surface-default);
  }

  li {
    display: flex;
    flex-direction: column;
    gap: var(--cil-space-100);
    padding: var(--cil-space-100) var(--cil-space-200);
    border-radius: var(--cil-radius-sm);
    cursor: pointer;
  }

  li:hover,
  li.active {
    background: var(--cil-color-interactive-hover);
  }

  .street {
    font-size: var(--cil-core-font-size-14);
    line-height: var(--cil-core-font-line-height-14);
    color: var(--cil-color-text-default);
    text-box: trim-both cap alphabetic;
  }

  .place {
    font-size: var(--cil-core-font-size-12);
    line-height: var(--cil-core-font-line-height-12);
    color: var(--cil-color-text-secondary);
    text-box: trim-both cap alphabetic;
  }
</style>
