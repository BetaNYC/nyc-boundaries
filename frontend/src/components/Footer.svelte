<script lang="ts">
  import cilLockup from '../assets/logos/cil-lockup.svg';
  import betanycWordmark from '../assets/logos/betanyc-wordmark.svg';
</script>

<footer>
  <img
    class="lockup"
    src={cilLockup}
    width="192.904"
    height="22"
    alt="Civic Innovation Lab"
  />
  <a class="wordmark" href="https://beta.nyc">
    <img src={betanycWordmark} width="105.066" height="35.444" alt="BetaNYC" />
  </a>
</footer>

<style>
  footer {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    padding: var(--cil-space-400);
  }

  /* Puts the lockup's baseline on the BetaNYC baseline */
  .lockup {
    margin-top: 5.279px;
  }

  /* Narrower than the wordmark, so its C overhangs onto the 16px gutter */
  .wordmark {
    display: block;
    width: 102.236px;
    border-radius: var(--cil-radius-sm);
  }

  .wordmark:focus-visible {
    outline: var(--cil-border-width-thick) solid var(--cil-color-border-focus);
    outline-offset: 2px;
  }

  .wordmark img {
    max-width: none;
  }
</style>
