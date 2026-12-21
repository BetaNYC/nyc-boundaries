<script lang="ts">
  // An icon-only link to a district's webpage, in a 24px target
  let { href, name }: { href: string; name: string } = $props();
</script>

<a
  class="link"
  {href}
  target="_blank"
  rel="noopener noreferrer"
  aria-label="{name} webpage, opens in a new tab"
  title="{name} webpage"
>
  <span class="icon" aria-hidden="true"></span>
</a>

<style>
  .link {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: var(--cil-size-target-sm);
    height: var(--cil-size-target-sm);
    border-radius: var(--cil-radius-md);
    color: var(--cil-color-text-secondary);
  }

  .link:hover {
    color: var(--cil-color-text-default);
  }

  /* Inset ring: the panel's scroll area clips outer ones */
  .link:focus-visible {
    outline: var(--cil-border-width-thick) solid var(--cil-color-border-focus);
    outline-offset: calc(-1 * var(--cil-border-width-thick));
  }

  .icon {
    width: 16px;
    height: 16px;
    background-color: currentColor;
    mask: url('../../assets/icons/open-in-new.svg') center / contain no-repeat;
  }
</style>
