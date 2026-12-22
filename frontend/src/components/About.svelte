<script lang="ts">
  import Button from '../lib/cil/Button.svelte';
  import Link from '../lib/cil/Link.svelte';

  let open = $state(false);
  let dialog: HTMLDialogElement;

  function toggle() {
    if (open) return close();
    open = true;
    // Moves focus to the close button
    dialog.show();
  }

  function close() {
    const hadFocus = dialog.contains(document.activeElement);
    open = false;
    dialog.close();
    if (hadFocus) document.getElementById('about-button')?.focus();
  }

  function onkeydown(e: KeyboardEvent) {
    // The search list handles its own Escape
    if (open && e.key === 'Escape' && !e.defaultPrevented) close();
  }
</script>

<svelte:window {onkeydown} />

<Button outline active={open} id="about-button" aria-expanded={open} aria-controls="about" onclick={toggle}>
  About
</Button>

<!-- CIL Modal as an anchored panel: the map stays usable -->
<dialog id="about" bind:this={dialog} aria-labelledby="about-title">
  <div class="header">
    <h2 id="about-title">About</h2>
    <button class="close" aria-label="Close" onclick={close}>
      <span class="icon" aria-hidden="true"></span>
    </button>
  </div>
  <div class="body">
    <p>
      NYC Boundaries Map is a tool for viewing and querying overlapping political and administrative boundaries
      in New York City.
    </p>
    <br>
    <p><strong>Contact:</strong> <Link href="mailto:lab@beta.nyc">lab@beta.nyc</Link></p>
    <br>
    <details>
      <summary><span class="icon" aria-hidden="true"></span>Context</summary>
      <p>
        Lorem ipsum dolor sit amet, consectetur adipiscing elit. 
        Integer posuere erat eget massa imperdiet, semper euismod felis sollicitudin. 
        ras venenatis lectus vitae lectus pulvinar pellentesque. Nullam fermentum feugiat ligula non ultricies. 
        Aenean in elementum ante, sit amet feugiat elit. Phasellus facilisis varius gravida. Proin vitae eleifend dolor.
      </p>
    </details>
  </div>
</dialog>

<style>
  /* Under the header, on the map's right edge */
  dialog {
    position: absolute;
    z-index: 70;
    top: 100%;
    right: var(--cil-space-400);
    left: auto;
    width: min(360px, 100% - 2 * var(--cil-space-400));
    max-height: calc(100dvh - 100% - var(--cil-space-400));
    margin: 0;
    overflow-y: auto;
    /* Figma draws the border inside the padding */
    padding: calc(var(--cil-space-600) - var(--cil-border-width-thin));
    border: var(--cil-border-width-thin) solid var(--cil-color-border-strong);
    border-radius: var(--cil-radius-md);
    background: var(--cil-color-surface-postit);
    color: var(--cil-color-text-default);
  }

  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: var(--cil-space-400);
  }

  h2 {
    font-size: var(--cil-core-font-size-18);
    line-height: var(--cil-core-font-line-height-24);
    font-weight: var(--cil-font-weight-bold);
    letter-spacing: var(--cil-core-font-letter-spacing-app-title);
    text-box: trim-both cap alphabetic;
  }

  .body {
    display: flex;
    flex-direction: column;
    gap: var(--cil-space-200);
    font-size: var(--cil-core-font-size-14);
    line-height: var(--cil-core-font-line-height-20);
  }

  p {
    text-box: trim-both cap alphabetic;
  }

  /* Cancels a link's side padding inside a sentence */
  p :global(a) {
    margin: 0 calc(-1 * var(--cil-space-50));
  }

  strong {
    font-weight: var(--cil-font-weight-bold);
  }

  .close,
  summary {
    display: flex;
    align-items: center;
    gap: var(--cil-space-100);
    width: fit-content;
    height: var(--cil-size-target-sm);
    padding: 0 var(--cil-space-200);
    border-radius: var(--cil-radius-md);
    color: var(--cil-color-text-secondary);
    cursor: pointer;
  }

  .close:hover,
  summary:hover {
    background: var(--cil-color-interactive-hover);
  }

  .close:active,
  summary:active {
    background: var(--cil-color-interactive-pressed);
  }

  .close:focus-visible,
  summary:focus-visible {
    outline: var(--cil-border-width-thick) solid var(--cil-color-border-focus);
    outline-offset: 2px;
  }

  details p {
    margin-top: var(--cil-space-200);
  }

  .icon {
    width: 16px;
    height: 16px;
    background-color: currentColor;
    mask: url('../assets/icons/close.svg') center / contain no-repeat;
  }

  summary .icon {
    mask-image: url('../assets/icons/add.svg');
  }

  details[open] .icon {
    mask-image: url('../assets/icons/remove.svg');
  }
</style>
