<script lang="ts">
  import Link from '../lib/cil/Link.svelte';
</script>

<header>
  <h1>NYC Boundaries Map</h1>
  <Link href="https://github.com/BetaNYC/nyc-boundaries" external>Github</Link>
</header>

<style>
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    /* A sm target plus 12px above and below */
    height: calc(var(--cil-size-target-sm) + 2 * var(--cil-space-300));
    /* Keeps its height when a short window overflows the page */
    flex-shrink: 0;
    padding: 0 var(--cil-space-400);
  }

  h1 {
    font-size: var(--cil-core-font-size-18);
    line-height: var(--cil-core-font-line-height-18);
    font-weight: var(--cil-font-weight-bold);
    letter-spacing: var(--cil-core-font-letter-spacing-app-title);
    text-box: trim-both cap alphabetic;
  }
</style>
