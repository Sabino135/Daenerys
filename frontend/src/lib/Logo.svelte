<script>
  export let src = '/images/daenerys-logo-premium.svg';
  export let alt = 'DAENERYS FAST FOOD & GRILL';
  export let width = null;
  export let height = null;
</script>

<img
  class="logo"
  {src}
  {alt}
  {width}
  {height}
  loading="lazy"
  decoding="async"
/>

<style>
  .logo {
    display: block;
    object-fit: contain;
    max-width: 100%;
    height: auto;
  }
</style>
