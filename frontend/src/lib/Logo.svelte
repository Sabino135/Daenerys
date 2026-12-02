<script>
  import { storeSettings } from './storefront';

  export let src = null;       // override manual (rara vez usado)
  export let alt = 'DAENERYS FAST FOOD & GRILL';
  export let width = null;
  export let height = null;
  export let className = '';

  // Logo oficial: siempre el de la tienda (store_settings.logo_url).
  // Si no hay logo personalizado, cae al SVG built-in.
  // El archivo gráfico nunca se modifica: se usa tal cual con object-fit: contain.
  $: officialLogo = $storeSettings?.logo_url || null;
  $: fallbackSrc = src || '/images/daenerys-logo-premium.svg';
  $: finalSrc = officialLogo || fallbackSrc;
  $: isSvgFallback = !officialLogo && finalSrc.endsWith('.svg');
</script>

{#if isSvgFallback}
  <!-- Fallback SVG inline (solo si no hay logo personalizado en la tienda) -->
  <svg
    class="logo {className}"
    viewBox="0 0 512 512"
    role="img"
    aria-label={alt}
    width={width}
    height={height}
    preserveAspectRatio="xMidYMid meet"
    style={width != null && height != null ? `width:${width}px;height:${height}px` : ''}
  >
    <defs>
      <radialGradient id="bg" cx="50%" cy="38%" r="75%">
        <stop offset="0%" stop-color="#171B26"/>
        <stop offset="100%" stop-color="#080A10"/>
      </radialGradient>
      <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#F2D18A"/>
        <stop offset="55%" stop-color="#D4A64A"/>
        <stop offset="100%" stop-color="#A87F33"/>
      </linearGradient>
    </defs>
    <rect x="8" y="8" width="496" height="496" rx="112" fill="url(#bg)"/>
    <rect x="8" y="8" width="496" height="496" rx="112" fill="none" stroke="#D4A64A" stroke-width="3" opacity=".55"/>
    <rect x="22" y="22" width="468" height="468" rx="98" fill="none" stroke="#D4A64A" stroke-width="1.5" opacity=".3"/>
    <g transform="translate(256,118)">
      <path d="M-52,34 L-52,-4 L-30,10 L-14,-20 L0,-34 L14,-20 L30,10 L52,-4 L52,34 Z"
            fill="url(#gold)" stroke="#080A10" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="0" cy="-42" r="8" fill="#D4A64A" stroke="#080A10" stroke-width="4"/>
      <circle cx="-52" cy="-10" r="7" fill="#F2D18A" stroke="#080A10" stroke-width="4"/>
      <circle cx="52" cy="-10" r="7" fill="#F2D18A" stroke="#080A10" stroke-width="4"/>
      <circle cx="0" cy="40" r="5" fill="#D4A64A" stroke="#080A10" stroke-width="3"/>
    </g>
    <text x="256" y="252" text-anchor="middle"
          font-family="Georgia, 'Times New Roman', serif" font-weight="700"
          font-size="84" letter-spacing="6" fill="url(#gold)">DAENERYS</text>
    <g transform="translate(256,282)">
      <line x1="-120" y1="0" x2="-30" y2="0" stroke="#D4A64A" stroke-width="2.5" stroke-linecap="round" opacity=".8"/>
      <line x1="30" y1="0" x2="120" y2="0" stroke="#D4A64A" stroke-width="2.5" stroke-linecap="round" opacity=".8"/>
      <path d="M0,-8 L2.4,-2.4 L8,0 L2.4,2.4 L0,8 L-2.4,2.4 L-8,0 L-2.4,-2.4 Z" fill="#F2D18A"/>
    </g>
    <text x="256" y="330" text-anchor="middle"
          font-family="Arial, Helvetica, sans-serif" font-weight="700"
          font-size="26" letter-spacing="9" fill="#D4A64A">FAST FOOD &amp; GRILL</text>
    <line x1="196" y1="368" x2="316" y2="368" stroke="#D4A64A" stroke-width="2" opacity=".6"/>
    <text x="256" y="398" text-anchor="middle"
          font-family="Georgia, serif" font-style="italic"
          font-size="22" fill="#F7F5F0" opacity=".85">El sabor que deja huella</text>
  </svg>
{:else}
  <!-- Logo oficial: PNG de Supabase Storage (o cualquier URL no-SVG) -->
  <img
    class="logo {className}"
    src={finalSrc}
    {alt}
    {width}
    {height}
    loading="lazy"
    decoding="async"
  />
{/if}

<style>
  .logo {
    display: block;
    object-fit: contain;
    max-width: 100%;
  }
  img.logo {
    height: auto;
  }
  svg.logo {
    height: auto;
  }
</style>
