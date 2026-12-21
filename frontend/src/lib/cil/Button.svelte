<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  // CIL Button, Text variant, sm
  // back adds the arrow_back icon and an ink label for the panel's back button
  let {
    back = false,
    children,
    ...rest
  }: { back?: boolean; children: Snippet } & HTMLButtonAttributes = $props();
</script>

<button class="button" class:back {...rest}>
  {#if back}
    <span class="icon" aria-hidden="true"></span>
  {/if}
  <span class="label">{@render children()}</span>
</button>

<style>
  /* A one-line label makes a 24px button */
  /* A longer label wraps */
  .button {
    display: flex;
    align-items: flex-start;
    gap: var(--cil-space-100);
    min-width: 0;
    min-height: var(--cil-size-target-sm);
    padding: 0 var(--cil-space-200);
    text-align: left;
    border-radius: var(--cil-radius-md);
    font-size: var(--cil-core-font-size-14);
    line-height: var(--cil-core-font-line-height-14);
    color: var(--cil-color-text-secondary);
  }

  .button:hover {
    background: var(--cil-color-interactive-hover);
  }

  .button:active {
    background: var(--cil-color-interactive-pressed);
  }

  .button:focus-visible {
    outline: var(--cil-border-width-thick) solid var(--cil-color-border-focus);
    outline-offset: 2px;
  }

  /* The back button's arrow sits on the panel's edge */
  .back {
    padding-left: 0;
    color: var(--cil-color-text-default);
  }

  .label {
    padding: 5px 0;
  }

  /* Centered on the label's first line */
  .icon {
    flex: none;
    width: 16px;
    height: 16px;
    margin-top: 4px;
    background-color: currentColor;
    mask: url('../../assets/icons/arrow-back.svg') center / contain no-repeat;
  }
</style>
