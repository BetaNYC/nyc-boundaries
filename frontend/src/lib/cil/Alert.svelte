<script lang="ts">
  import type { Snippet } from 'svelte';
  import Button from './Button.svelte';

  // CIL Alert
  // onretry adds the Try again button
  let {
    intent,
    heading,
    onretry,
    children
  }: {
    intent: 'warning' | 'danger';
    heading?: string;
    onretry?: () => void;
    children: Snippet;
  } = $props();
</script>

<div class="alert {intent}" role={intent === 'danger' ? 'alert' : 'status'}>
  <span class="icon" aria-hidden="true"></span>
  <div class="content">
    {#if heading}
      <p class="heading">{heading}</p>
    {/if}
    <p>{@render children()}</p>
    {#if onretry}
      <Button outline onclick={onretry}>Try again</Button>
    {/if}
  </div>
</div>

<style>
  .alert {
    display: flex;
    flex: none;
    align-items: flex-start;
    gap: var(--cil-space-200);
    /* Figma draws the border inside the padding */
    padding: calc(var(--cil-space-300) - var(--cil-border-width-thin));
    border: var(--cil-border-width-thin) solid var(--intent);
    border-radius: var(--cil-radius-sm);
    background: var(--intent-weak);
    font-size: var(--cil-core-font-size-14);
    line-height: var(--cil-core-font-line-height-20);
    color: var(--cil-color-text-default);
  }

  .warning {
    --intent: var(--cil-color-status-warning-default);
    --intent-weak: var(--cil-color-status-warning-weak);
    --icon: url('../../assets/icons/warning.svg');
  }

  .danger {
    --intent: var(--cil-color-status-danger-default);
    --intent-weak: var(--cil-color-status-danger-weak);
    --icon: url('../../assets/icons/error.svg');
  }

  /* 16px icon centered on the first line's 11px cap height */
  .icon {
    flex: none;
    width: 16px;
    height: 16px;
    margin: -2.5px 0;
    background-color: var(--intent);
    mask: var(--icon) center / contain no-repeat;
  }

  .content {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--cil-space-200);
    min-width: 0;
  }

  p {
    text-box: trim-both cap alphabetic;
  }

  /* Cancels a link's side padding inside a sentence */
  p :global(a) {
    margin: 0 calc(-1 * var(--cil-space-50));
  }

  .heading {
    font-weight: var(--cil-font-weight-bold);
    color: var(--intent);
  }
</style>
