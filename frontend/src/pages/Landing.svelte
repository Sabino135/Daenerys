<script>
  import { user, navigate } from '../lib/store';
  import { storeSettings, loadStoreSettings } from '../lib/storefront';
  import Logo from '../lib/Logo.svelte';
  import { onMount } from 'svelte';

  onMount(() => { loadStoreSettings().catch(() => {}); });

  $: isStaff = !!$user && $user.role !== 'cliente';
  $: primary = !$user
    ? { label: 'ENTRAR A DAENERYS', path: '/login' }
    : isStaff
      ? { label: 'IR AL PANEL', path: '/dashboard' }
      : { label: 'IR A LA TIENDA', path: '/tienda' };
  // Fondo de la portada: imagen configurada en store_settings (cover_image_url)
  // con velo oscuro para mantener la legibilidad del texto.
  $: landingStyle = $storeSettings?.cover_image_url
    ? `background-image:linear-gradient(rgba(8,10,16,.55),rgba(8,10,16,.88)),url(${$storeSettings.cover_image_url}),radial-gradient(1000px 520px at 50% -10%, rgba(212,166,74,.14), transparent 60%);background-size:cover,cover,auto;background-position:center,center,center`
    : '';
</script>

<svelte:head>
  <title>DAENERYS — El sabor que deja huella</title>
  <meta name="description" content="DAENERYS FAST FOOD & GRILL — Hamburguesas y burritos. Entra a la tienda en línea o al panel de administración." />
</svelte:head>

<div class="landing" style={landingStyle}>
  <div class="landing-hero">
    <div class="landing-brand">
      {#if $storeSettings?.logo_url}
        <img class="landing-logo" src={$storeSettings.logo_url} alt={$storeSettings.store_name || 'Daenerys'} />
      {:else}
        <Logo src="/images/daenerys-logo-premium.svg" alt="DAENERYS" width="72" height="72" />
      {/if}
      <div class="landing-name">{$storeSettings?.store_name || 'DAENERYS'}</div>
      <div class="landing-sub">FAST FOOD &amp; GRILL</div>
    </div>

    <p class="landing-tagline">
      {$storeSettings?.store_tagline || 'El sabor que deja huella.'}
    </p>
    <p class="landing-desc">
      Hamburguesas y burritos preparados para conquistar tu paladar.
      Pide en línea, rastrea tu orden o entra a la plataforma de gestión.
    </p>

    <div class="landing-actions">
      <button class="landing-enter" on:click={() => navigate(primary.path)}>
        {primary.label}
      </button>
      {#if !$user}
        <button class="landing-guest" on:click={() => navigate('/tienda')}>
          Continuar como invitado
        </button>
      {/if}
      {#if isStaff}
        <button class="landing-guest" on:click={() => navigate('/tienda')}>
          Ver tienda en línea
        </button>
      {/if}
    </div>

    <p class="landing-note muted">
      ¿Eres parte del equipo? <button type="button" class="link-btn" on:click={() => navigate('/login')}>Acceso personal</button>
    </p>
  </div>
</div>

<style>
  .landing {
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 32px 20px;
    background:
      radial-gradient(1000px 520px at 50% -10%, rgba(212, 166, 74, .14), transparent 60%),
      radial-gradient(800px 500px at 85% 110%, rgba(212, 166, 74, .06), transparent 55%),
      var(--bg);
    position: relative;
    overflow: hidden;
  }
  .landing::before {
    content: '';
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(rgba(212, 166, 74, .04) 1px, transparent 1px),
      linear-gradient(90deg, rgba(212, 166, 74, .04) 1px, transparent 1px);
    background-size: 56px 56px;
    mask-image: radial-gradient(ellipse at center, black 30%, transparent 75%);
    pointer-events: none;
  }
  .landing-hero {
    position: relative;
    max-width: 640px;
    width: 100%;
    text-align: center;
    animation: rise .7s ease both;
  }
  @keyframes rise {
    from { opacity: 0; transform: translateY(18px); }
    to { opacity: 1; transform: translateY(0); }
  }
  .landing-brand { display: flex; flex-direction: column; align-items: center; gap: 10px; }
  .landing-logo {
    width: 96px;
    height: 96px;
    border-radius: 22px;
    background: #fff;
    padding: 10px;
    box-shadow: 0 18px 50px rgba(212, 166, 74, .25);
  }
  .landing-name {
    font-family: 'Playfair Display', Georgia, serif;
    font-weight: 700;
    font-size: clamp(30px, 6vw, 44px);
    letter-spacing: .22em;
    color: var(--accent2);
    margin-top: 10px;
  }
  .landing-sub {
    font-size: 11px;
    letter-spacing: .42em;
    text-transform: uppercase;
    color: var(--muted);
    margin-top: -4px;
  }
  .landing-tagline {
    font-family: 'Playfair Display', Georgia, serif;
    font-size: clamp(22px, 4vw, 32px);
    color: var(--text);
    margin: 34px 0 10px;
    font-weight: 600;
  }
  .landing-desc {
    color: var(--muted);
    font-size: 15px;
    line-height: 1.7;
    max-width: 480px;
    margin: 0 auto 34px;
  }
  .landing-actions {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
  }
  .landing-enter {
    background: linear-gradient(135deg, var(--accent2), var(--accent) 55%, #B98F3E);
    color: var(--accent-ink);
    border: none;
    border-radius: 14px;
    padding: 16px 44px;
    font-size: 15px;
    font-weight: 800;
    letter-spacing: .14em;
    cursor: pointer;
    box-shadow: 0 14px 40px rgba(212, 166, 74, .28);
    transition: transform .18s ease, box-shadow .18s ease, filter .18s ease;
    min-width: 280px;
  }
  .landing-enter:hover {
    filter: brightness(1.06);
    transform: translateY(-2px);
    box-shadow: 0 18px 50px rgba(212, 166, 74, .4);
  }
  .landing-guest {
    background: transparent;
    border: 1px solid var(--border);
    color: var(--text);
    border-radius: 14px;
    padding: 13px 30px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: border-color .15s ease, background .15s ease;
    min-width: 280px;
  }
  .landing-guest:hover { border-color: var(--accent); background: rgba(212, 166, 74, .08); }
  .landing-note { margin-top: 30px; font-size: 12px; }
  .link-btn { color: var(--accent2); }

  @media (max-width: 560px) {
    .landing { padding: 24px 16px; }
    .landing-enter, .landing-guest { min-width: 0; width: 100%; }
  }
</style>
