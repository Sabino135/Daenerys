<script>
  export let src = '/images/daenerys-logo-premium.svg';
  export let alt = 'DAENERYS FAST FOOD & GRILL';
  export let width = null;
  export let height = null;
  export let className = '';

  // Los SVG con <text> no renderizan fuentes web cuando se cargan como <img>.
  // Los incrustamos en línea para que puedan usar Playfair Display / Inter.
  // Si src es una URL personalizada (logo subido por el admin), caemos a <img>.
  $: isHorizontal = src.includes('horizontal');
  $: isBuiltin = src.includes('daenerys-logo') && (src.endsWith('.svg') || src.includes('-premium'));

  // Ratios de aspecto de los viewBox:
  // - Cuadrado: 512x512 → 1:1
  // - Horizontal: 900x300 → 3:1
  $: aspect = isHorizontal ? 3 : 1;

  // Calcular width/height para el SVG. Si solo se da uno, calcular el otro
  // para mantener el aspect ratio. Si no se da ninguno, dejar undefined y
  // que el CSS del padre controle el tamaño.
  $: svgWidth = width != null ? width : (height != null ? Math.round(height * aspect) : null);
  $: svgHeight = height != null ? height : (width != null ? Math.round(width / aspect) : null);
</script>

{#if isBuiltin && isHorizontal}
  <!-- Logo horizontal en línea -->
  <svg
    class="logo logo-svg {className}"
    viewBox="0 0 900 300"
    role="img"
    aria-label={alt}
    width={svgWidth}
    height={svgHeight}
    preserveAspectRatio="xMidYMid meet"
  >
    <defs>
      <linearGradient id="goldH" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#F2D18A"/>
        <stop offset="55%" stop-color="#D4A64A"/>
        <stop offset="100%" stop-color="#A87F33"/>
      </linearGradient>
    </defs>
    <g transform="translate(120,132)">
      <path d="M-34,22 L-34,-2 L-20,7 L-9,-14 L0,-24 L9,-14 L20,7 L34,-2 L34,22 Z"
            fill="url(#goldH)" stroke="#080A10" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="0" cy="-30" r="6" fill="#D4A64A" stroke="#080A10" stroke-width="3"/>
      <circle cx="-34" cy="-8" r="5" fill="#F2D18A" stroke="#080A10" stroke-width="3"/>
      <circle cx="34" cy="-8" r="5" fill="#F2D18A" stroke="#080A10" stroke-width="3"/>
    </g>
    <text x="300" y="128" font-family="'Playfair Display', Georgia, serif" font-weight="700"
          font-size="76" letter-spacing="8" fill="url(#goldH)">DAENERYS</text>
    <text x="304" y="176" font-family="'Inter', Arial, sans-serif" font-weight="700"
          font-size="24" letter-spacing="7" fill="#D4A64A">FAST FOOD &amp; GRILL</text>
    <text x="304" y="212" font-family="'Playfair Display', Georgia, serif" font-style="italic"
          font-size="20" fill="#F7F5F0" opacity=".8">El sabor que deja huella</text>
    <g transform="translate(742,150)" opacity=".9">
      <line x1="0" y1="-34" x2="0" y2="34" stroke="#D4A64A" stroke-width="2.5"/>
      <path d="M-8,-22 L8,-22 L4,22 L-4,22 Z" fill="url(#goldH)"/>
    </g>
  </svg>
{:else if isBuiltin}
  <!-- Logo cuadrado en línea -->
  <svg
    class="logo logo-svg {className}"
    viewBox="0 0 512 512"
    role="img"
    aria-label={alt}
    width={svgWidth}
    height={svgHeight}
    preserveAspectRatio="xMidYMid meet"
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
          font-family="'Playfair Display', Georgia, serif" font-weight="700"
          font-size="84" letter-spacing="6" fill="url(#gold)">DAENERYS</text>
    <g transform="translate(256,282)">
      <line x1="-120" y1="0" x2="-30" y2="0" stroke="#D4A64A" stroke-width="2.5" stroke-linecap="round" opacity=".8"/>
      <line x1="30" y1="0" x2="120" y2="0" stroke="#D4A64A" stroke-width="2.5" stroke-linecap="round" opacity=".8"/>
      <path d="M0,-8 L2.4,-2.4 L8,0 L2.4,2.4 L0,8 L-2.4,2.4 L-8,0 L-2.4,-2.4 Z" fill="#F2D18A"/>
    </g>
    <text x="256" y="330" text-anchor="middle"
          font-family="'Inter', Arial, sans-serif" font-weight="700"
          font-size="26" letter-spacing="9" fill="#D4A64A">FAST FOOD &amp; GRILL</text>
    <line x1="196" y1="368" x2="316" y2="368" stroke="#D4A64A" stroke-width="2" opacity=".6"/>
    <text x="256" y="398" text-anchor="middle"
          font-family="'Playfair Display', Georgia, serif" font-style="italic"
          font-size="22" fill="#F7F5F0" opacity=".85">El sabor que deja huella</text>
  </svg>
{:else}
  <!-- Logo personalizado (subido por el admin): usar como <img> -->
  <img
    class="logo {className}"
    {src}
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
  /* Para img: height auto mantiene aspect ratio */
  img.logo {
    height: auto;
  }
  /* Para SVG: si width/height son null, el SVG usa 100% del contenedor
     con preserveAspectRatio. Si se especifican width/height, se respetan. */
  svg.logo {
    height: auto;
  }
  /* Cuando no hay width/height explícitos, que el SVG llene el ancho
     disponible manteniendo aspect ratio */
  svg.logo:not([width]):not([height]) {
    width: 100%;
  }
</style>
