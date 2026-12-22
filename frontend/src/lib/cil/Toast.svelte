<script lang="ts">
  import { toast } from '../../stores';

  // CIL Toast: a success message that goes away by itself after 4 seconds
  let held = $state(false);

  $effect(() => {
    if (!$toast || held) return;
    const timer = setTimeout(() => toast.set(null), 4000);
    return () => clearTimeout(timer);
  });
</script>

<!-- Always in the page: screen readers announce each new message -->
<div class="region" role="status">
  {#if $toast}
    <!-- Hovering only holds the toast open: it isn't a control -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      class="toast"
      onmouseenter={() => (held = true)}
      onmouseleave={() => (held = false)}
      onfocusin={() => (held = true)}
      onfocusout={() => (held = false)}
    >
      <span class="icon" aria-hidden="true"></span>
      {$toast.message}
    </div>
  {/if}
</div>

<style>
  /* Centered 16px above the search bar */
  .region {
    position: absolute;
    z-index: 60;
    bottom: calc(44px + var(--cil-space-400));
    left: 50%;
    transform: translateX(-50%);
  }

  .toast {
    display: flex;
    align-items: center;
    gap: var(--cil-space-200);
    /* Figma draws the border inside the padding */
    /* 1px lower than even padding: the font's capitals sit high in their line */
    padding: var(--cil-space-200) calc(var(--cil-space-300) - var(--cil-border-width-thin)) 6px;
    border: var(--cil-border-width-thin) solid var(--cil-color-border-strong);
    border-radius: var(--cil-radius-sm);
    background: var(--cil-color-surface-default);
    font-size: var(--cil-core-font-size-14);
    line-height: var(--cil-core-font-line-height-14);
    color: var(--cil-color-text-default);
    white-space: nowrap;
  }

  .icon {
    flex: none;
    width: 16px;
    height: 16px;
    /* Cancels the text's 1px shift */
    margin: -1px 0 1px;
    background-color: currentColor;
    mask: url('../../assets/icons/check-circle.svg') center / contain no-repeat;
  }
</style>
