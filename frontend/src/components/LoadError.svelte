<script lang="ts">
  import { retries } from '../stores';
  import Alert from '../lib/cil/Alert.svelte';
  import Link from '../lib/cil/Link.svelte';

  let { what = 'Boundaries' }: { what?: string } = $props();

  function retry() {
    // The button goes away while the request runs
    document.getElementById('panel-title')?.focus();
    retries.update(n => n + 1);
  }
</script>

<Alert intent="danger" heading="{what} didn’t load" onretry={retry}>
  Check your connection and try again. If it keeps happening, email
  <Link href="mailto:lab@beta.nyc">lab@beta.nyc</Link>.
</Alert>
