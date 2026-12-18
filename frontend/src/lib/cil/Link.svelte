<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    href,
    external = false,
    children
  }: { href: string; external?: boolean; children: Snippet } = $props();
</script>

<a
  {href}
  class="link"
  target={external ? '_blank' : undefined}
  rel={external ? 'noopener noreferrer' : undefined}
>
  <span class="label"
    >{@render children()}{#if external}<span class="visually-hidden"
        >, opens in a new tab</span
      >{/if}</span
  >
  {#if external}
    <span class="icon" aria-hidden="true"></span>
  {/if}
</a>

<style>
  .link {
    display: inline-flex;
    align-items: center;
    gap: var(--cil-space-50);
    padding: var(--cil-space-50) var(--cil-space-50) var(--cil-space-100);
    border-radius: var(--cil-radius-sm);
    font-size: var(--cil-core-font-size-14);
    line-height: var(--cil-core-font-line-height-20);
    font-weight: var(--cil-font-weight-regular);
    color: var(--cil-color-text-link);
    text-decoration: underline 1px;
    text-underline-offset: 2px;
  }

  .link:hover {
    color: var(--cil-color-text-secondary);
  }

  .link:focus-visible {
    outline: var(--cil-border-width-thick) solid var(--cil-color-border-focus);
    outline-offset: 2px;
  }

  .label {
    text-box: trim-both cap alphabetic;
  }

  /* Mask with currentColor so the icon follows the link color on hover */
  .icon {
    width: 14px;
    height: 14px;
    background-color: currentColor;
    mask: url('../../assets/icons/open-in-new.svg') center / contain no-repeat;
  }

  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
