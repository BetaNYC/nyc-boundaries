<script lang="ts">
  import type { Snippet } from 'svelte';

  // CIL List Group: a heading, its rows, and a divider unless it's the last group
  let {
    heading,
    divider = true,
    children
  }: { heading: string; divider?: boolean; children: Snippet } = $props();
</script>

<section class="group">
  <h3 class="heading">{heading}</h3>
  <ul class="rows">
    {@render children()}
  </ul>
  {#if divider}
    <div class="divider" aria-hidden="true"></div>
  {/if}
</section>

<style>
  .heading {
    display: flex;
    align-items: center;
    height: var(--cil-size-target-sm);
    overflow: hidden;
    font-size: var(--cil-core-font-size-14);
    line-height: var(--cil-core-font-line-height-14);
    font-weight: var(--cil-font-weight-regular);
    color: var(--cil-color-text-default);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .divider {
    height: var(--cil-border-width-thin);
    margin-top: var(--cil-space-50);
    background: var(--cil-color-border-divider);
  }
</style>
