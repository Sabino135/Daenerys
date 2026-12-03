<script>
  import { onMount } from 'svelte';
  import { loginWithGoogle, loginWithEmail, resetPassword, registerWithEmail, navigate } from '../lib/store';
  import { storeSettings, loadStoreSettings } from '../lib/storefront';
  import Logo from '../lib/Logo.svelte';

  // 'staff' = acceso del personal (/login) · 'client' = acceso de clientes (/login-cliente)
  export let audience = 'staff';
  $: isClient = audience === 'client';

  let mode = 'login'; // 'login' | 'forgot' | 'register'
  let name = '';
  let email = '';
  let password = '';
  let showPassword = false;
  let error = '';
  let info = '';
  let loading = false;

  onMount(() => { loadStoreSettings().catch(() => {}); });

  async function submit(e) {
    e.preventDefault();
    loading = true; error = ''; info = '';
    try {
      if (mode === 'login') {
        await loginWithEmail(email, password, audience);
      } else if (mode === 'register') {
        const data = await registerWithEmail(name, email, password);
        if (!data.session) {
          info = 'Cuenta creada. Revisa tu correo para confirmar tu cuenta.';
          mode = 'login';
        }
      } else {
        await resetPassword(email);
        info = 'Te enviamos un correo con el enlace para restablecer tu contraseña.';
        mode = 'login';
      }
    } catch (err) { error = err.message; }
    loading = false;
  }

  async function google() {
    error = '';
    try { await loginWithGoogle(); }
    catch (err) { error = err.message; }
  }

  // Fondo del panel visual: banner promocional con overlay oscuro + gradientes dorados.
  // Si no hay banner, solo gradientes.
  $: brandBg = $storeSettings?.banner_url
    ? `background-image:linear-gradient(rgba(8,10,16,.72),rgba(8,10,16,.90)),url(${$storeSettings.banner_url}),radial-gradient(900px 500px at 80% -10%, rgba(212,166,74,.16), transparent 60%),radial-gradient(700px 480px at -10% 110%, rgba(212,166,74,.07), transparent 55%);background-size:cover,cover,auto,auto;background-position:center,center,center,center;background-repeat:no-repeat,no-repeat,no-repeat,no-repeat`
    : `background:radial-gradient(900px 500px at 80% -10%, rgba(212,166,74,.16), transparent 60%),radial-gradient(700px 480px at -10% 110%, rgba(212,166,74,.07), transparent 55%),linear-gradient(160deg,#0E1119 0%,#080A10 100%)`;
</script>

<div class="login-screen">
  <!-- Panel visual -->
  <aside class="brand-panel" style={brandBg}>
    <div class="brand-pattern"></div>
    <div class="brand-glow"></div>

    <div class="brand-top">
      <Logo alt={$storeSettings?.store_name || 'DAENERYS'} width="52" height="52" />
      <div class="brand-name-wrap">
        <span class="brand-name">{$storeSettings?.store_name || 'DAENERYS FAST FOOD & GRILL'}</span>
        <span class="brand-name-sub">Fast Food &amp; Grill</span>
      </div>
    </div>

    <div class="brand-bottom">
      <p class="tagline">{$storeSettings?.store_tagline || 'El sabor que deja huella.'}</p>
      {#if isClient}
        <p class="brand-sub">Accede a tu cuenta, realiza tus pedidos y disfruta de una experiencia sencilla y segura.</p>
        <div class="brand-divider"></div>
        <p class="brand-kicker">Tienda en línea · Pedidos a domicilio o para recoger</p>
      {:else}
        <p class="brand-sub">Hamburguesas y burritos preparados para conquistar tu paladar. Descubre la experiencia Daenerys.</p>
        <div class="brand-divider"></div>
        <p class="brand-kicker">Plataforma de gestión y administración</p>
      {/if}
    </div>

    <p class="tagline-mobile">{$storeSettings?.store_tagline || 'El sabor que deja huella.'}</p>
  </aside>

  <!-- Panel del formulario -->
  <main class="form-panel">
    <div class="form-card">
      <div class="login-brand">
        <Logo alt={$storeSettings?.store_name || 'DAENERYS FAST FOOD & GRILL'} width="130" />
        <div class="login-org">{$storeSettings?.store_name || 'DAENERYS FAST FOOD & GRILL'}</div>
        <div class="login-tagline">{isClient ? 'Tienda en línea' : 'Plataforma de gestión y administración'}</div>
      </div>

      {#if mode === 'login'}
        {#if isClient}
          <h1>Bienvenido a DAENERYS.</h1>
          <p class="muted">Accede a tu cuenta, realiza tus pedidos y disfruta de una experiencia sencilla y segura.</p>
        {:else}
          <h1>Gestiona tu negocio</h1>
          <p class="muted">con una plataforma diseñada para crecer.</p>
        {/if}
      {:else if mode === 'register'}
        <h1>Crear cuenta</h1>
        <p class="muted">{isClient ? 'Crea tu cuenta para pedir en línea y seguir tus pedidos.' : 'Crea tu cuenta. El personal del negocio es dado de alta por un administrador.'}</p>
      {:else}
        <h1>Recuperar contraseña</h1>
        <p class="muted">Ingresa tu correo y te enviaremos un enlace para restablecerla.</p>
      {/if}

      {#if error}<div class="error-msg">{error}</div>{/if}
      {#if info}<div class="info-msg">{info}</div>{/if}

      {#if mode === 'login'}
        <button class="google-btn" on:click={google} disabled={loading} type="button">
          <svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>
          Continuar con Google
        </button>

        <div class="divider"><span>o con tu correo</span></div>
      {/if}

      <form on:submit={submit}>
        {#if mode === 'register'}
          <label for="name">Nombre</label>
          <div class="input-wrap">
            <svg class="input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            <input id="name" type="text" bind:value={name} placeholder="Tu nombre" required autocomplete="name" />
          </div>
        {/if}
        <label for="email">Correo electrónico</label>
        <div class="input-wrap">
          <svg class="input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
          <input id="email" type="email" bind:value={email} placeholder="tu@correo.com" required autocomplete="email" />
        </div>

        {#if mode !== 'forgot'}
          <label for="pass">Contraseña</label>
          <div class="input-wrap">
            <svg class="input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
            <input id="pass" type={showPassword ? 'text' : 'password'} value={password} on:input={(e) => password = e.target.value} placeholder="••••••••" required minlength="6" autocomplete={mode === 'login' ? 'current-password' : 'new-password'} />
            <button type="button" class="eye-btn" on:click={() => showPassword = !showPassword} aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
              {#if showPassword}
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>
              {:else}
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
              {/if}
            </button>
          </div>
        {/if}

        {#if mode === 'login'}
          <div class="forgot-row">
            <button type="button" class="link-btn" on:click={() => { mode = 'forgot'; error = ''; info = ''; }}>¿Olvidaste tu contraseña?</button>
          </div>
        {:else}
          <div class="forgot-row">
            <button type="button" class="link-btn" on:click={() => { mode = 'login'; error = ''; info = ''; }}>← Volver a iniciar sesión</button>
          </div>
        {/if}

        <button class="submit-btn" type="submit" disabled={loading}>
          {loading ? 'Procesando…' : mode === 'login' ? 'Iniciar sesión' : mode === 'register' ? 'Crear cuenta' : 'Enviar enlace'}
        </button>
      </form>

      {#if mode === 'login'}
        <p class="note register-note">¿No tienes cuenta? <button type="button" class="link-btn" on:click={() => { mode = 'register'; error = ''; info = ''; }}>Regístrate</button></p>
        <button type="button" class="submit-btn guest-btn" on:click={() => navigate('/tienda')}>
          Continuar como invitado
        </button>
      {/if}

      <p class="note">{$storeSettings?.store_name || 'DAENERYS FAST FOOD & GRILL'} · {isClient ? 'Tienda en línea' : 'Plataforma de gestión y administración'}</p>
      {#if isClient}
        <p class="note"><button type="button" class="link-btn" on:click={() => navigate('/login')}>¿Eres parte del equipo? Acceso personal →</button></p>
      {:else}
        <p class="note"><button type="button" class="link-btn" on:click={() => navigate('/login-cliente')}>¿Eres cliente? Entra a DAENERYS →</button></p>
      {/if}
      <p class="note"><button type="button" class="link-btn" on:click={() => navigate('/')}>← Volver a la portada</button></p>
    </div>
  </main>
</div>

<style>
  .login-screen {
    display: grid;
    grid-template-columns: 1.15fr 1fr;
    min-height: 100vh;
    background: #080A10;
  }

  /* Panel visual */
  .brand-panel {
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 48px 56px;
    overflow: hidden;
  }
  .brand-pattern {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(rgba(212, 166, 74, .04) 1px, transparent 1px),
      linear-gradient(90deg, rgba(212, 166, 74, .04) 1px, transparent 1px);
    background-size: 56px 56px;
    mask-image: radial-gradient(ellipse at 30% 50%, black 20%, transparent 75%);
    pointer-events: none;
  }
  .brand-glow {
    position: absolute;
    bottom: -120px;
    right: -80px;
    width: 380px;
    height: 380px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(212, 166, 74, .12), transparent 70%);
    pointer-events: none;
  }
  .brand-top {
    display: flex;
    align-items: center;
    gap: 16px;
    position: relative;
    z-index: 1;
  }
  .brand-name-wrap { display: flex; flex-direction: column; }
  .brand-name {
    font-family: 'Playfair Display', Georgia, 'Times New Roman', serif;
    font-weight: 700;
    letter-spacing: .18em;
    font-size: 15px;
    color: #F2D18A;
    text-transform: uppercase;
  }
  .brand-name-sub {
    font-size: 10.5px;
    letter-spacing: .3em;
    text-transform: uppercase;
    color: rgba(247, 245, 240, .55);
    margin-top: 2px;
  }
  .tagline-mobile { display: none; }
  .brand-bottom {
    max-width: 520px;
    position: relative;
    z-index: 1;
  }
  .tagline {
    color: #F7F5F0;
    font-family: 'Playfair Display', Georgia, 'Times New Roman', serif;
    font-size: clamp(36px, 4.2vw, 56px);
    font-weight: 700;
    line-height: 1.08;
    margin: 0 0 16px;
    letter-spacing: -.01em;
  }
  .brand-sub {
    color: rgba(247, 245, 240, .78);
    font-size: 15.5px;
    line-height: 1.65;
    margin: 0;
    max-width: 480px;
  }
  .brand-divider {
    width: 64px;
    height: 2px;
    background: linear-gradient(90deg, #D4A64A, transparent);
    margin: 26px 0 14px;
  }
  .brand-kicker {
    color: #D4A64A;
    font-size: 11.5px;
    font-weight: 700;
    letter-spacing: .22em;
    text-transform: uppercase;
    margin: 0;
  }

  /* Panel del formulario */
  .form-panel {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 48px 32px;
    background:
      radial-gradient(1100px 560px at 85% -12%, rgba(212, 166, 74, .10), transparent 60%),
      radial-gradient(800px 480px at -12% 112%, rgba(212, 166, 74, .05), transparent 55%),
      #080A10;
  }
  .form-card {
    width: 100%;
    max-width: 420px;
    background: #0E1119;
    border: 1px solid #232838;
    border-radius: 20px;
    padding: 36px 32px 28px;
    box-shadow: 0 30px 80px rgba(0, 0, 0, .5), 0 0 0 1px rgba(212, 166, 74, .06);
    animation: rise .5s ease both;
  }
  @keyframes rise {
    from { opacity: 0; transform: translateY(16px); }
    to { opacity: 1; transform: translateY(0); }
  }
  .login-brand { text-align: center; margin-bottom: 26px; }
  .form-card .login-brand :global(.logo) {
    width: auto;
    height: auto;
    max-width: 170px;
    max-height: 72px;
    margin: 0 auto 14px;
    border-radius: 18px;
    box-shadow: 0 14px 40px rgba(212, 166, 74, .22);
  }
  .login-org {
    color: #F2D18A;
    font-size: 13px;
    font-weight: 800;
    letter-spacing: .2em;
    text-transform: uppercase;
  }
  .login-tagline {
    color: #98A0B0;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: .16em;
    text-transform: uppercase;
    margin-top: 5px;
  }
  .form-card h1 {
    color: #F7F5F0;
    font-family: 'Playfair Display', Georgia, 'Times New Roman', serif;
    font-size: 27px;
    font-weight: 700;
    margin: 0 0 6px;
    letter-spacing: -.01em;
    text-align: center;
  }
  .muted { color: #98A0B0; font-size: 14px; margin: 0 0 24px; text-align: center; }

  .error-msg {
    background: rgba(229, 72, 77, .12);
    border: 1px solid rgba(229, 72, 77, .4);
    color: #fca5a5;
    font-size: 13px;
    padding: 10px 14px;
    border-radius: 10px;
    margin-bottom: 16px;
  }
  .info-msg {
    background: rgba(52, 211, 153, .1);
    border: 1px solid rgba(52, 211, 153, .35);
    color: #6ee7b7;
    font-size: 13px;
    padding: 10px 14px;
    border-radius: 10px;
    margin-bottom: 16px;
  }

  .google-btn {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    background: #fff;
    color: #1a1a1a;
    border: 1px solid #e5e7eb;
    border-radius: 12px;
    padding: 12px 16px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: background .15s ease, transform .15s ease, box-shadow .15s ease;
  }
  .google-btn:hover {
    background: #f7f5f0;
    box-shadow: 0 6px 20px rgba(212, 166, 74, .18);
  }
  .google-btn:active { transform: scale(.99); }

  .divider {
    display: flex;
    align-items: center;
    gap: 12px;
    margin: 20px 0;
    color: #6b7280;
    font-size: 11.5px;
    text-transform: uppercase;
    letter-spacing: .1em;
  }
  .divider::before, .divider::after {
    content: '';
    flex: 1;
    height: 1px;
    background: #232838;
  }

  label {
    font-size: 13px;
    color: #c3c9d6;
    display: block;
    margin-bottom: 6px;
    font-weight: 500;
  }
  .input-wrap { position: relative; margin-bottom: 16px; }
  .input-icon {
    position: absolute;
    left: 14px;
    top: 50%;
    transform: translateY(-50%);
    color: #7c8494;
    pointer-events: none;
  }
  .input-wrap input {
    width: 100%;
    padding: 13px 44px 13px 44px;
    border-radius: 12px;
    border: 1px solid #2A3040;
    background: #0B0E15;
    color: #F7F5F0;
    font-size: 14px;
    margin-bottom: 0;
    transition: border-color .15s ease, box-shadow .15s ease;
  }
  .input-wrap input::placeholder { color: #565e70; }
  .input-wrap input:focus {
    outline: none;
    border-color: #D4A64A;
    box-shadow: 0 0 0 3px rgba(212, 166, 74, .18);
  }
  .eye-btn {
    position: absolute;
    right: 8px;
    top: 50%;
    transform: translateY(-50%);
    background: transparent;
    border: none;
    color: #7c8494;
    padding: 6px;
    border-radius: 8px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
  }
  .eye-btn:hover { color: #F7F5F0; background: rgba(255,255,255,.05); }

  .forgot-row { text-align: right; margin: -6px 0 18px; }
  .link-btn {
    background: none;
    border: none;
    color: #F2D18A;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    padding: 0;
  }
  .link-btn:hover { text-decoration: underline; }

  .submit-btn {
    width: 100%;
    background: linear-gradient(135deg, #F2D18A, #D4A64A 55%, #B98F3E);
    color: #14100A;
    border: none;
    border-radius: 12px;
    padding: 14px 16px;
    font-size: 15px;
    font-weight: 800;
    letter-spacing: .02em;
    cursor: pointer;
    transition: filter .15s ease, transform .15s ease, box-shadow .15s ease;
    margin-top: 4px;
    box-shadow: 0 10px 30px rgba(212, 166, 74, .22);
  }
  .submit-btn:hover {
    filter: brightness(1.06);
    box-shadow: 0 12px 36px rgba(212, 166, 74, .32);
  }
  .submit-btn:active { transform: scale(.99); }
  .submit-btn:disabled { opacity: .55; cursor: not-allowed; }

  .guest-btn {
    background: transparent;
    border: 1px solid #2A3040;
    color: #F7F5F0;
    box-shadow: none;
    margin-top: 10px;
  }
  .guest-btn:hover {
    border-color: #D4A64A;
    background: rgba(212, 166, 74, .08);
    box-shadow: none;
    filter: none;
  }

  .register-note { margin-top: 18px; }
  .register-note .link-btn { font-size: 13px; font-weight: 700; }

  .note {
    margin-top: 24px;
    color: #565e70;
    font-size: 12px;
    text-align: center;
    line-height: 1.5;
  }

  /* Móvil: una sola columna, banner como encabezado compacto */
  @media (max-width: 900px) {
    .login-screen { grid-template-columns: 1fr; }
    .brand-panel {
      min-height: 260px;
      padding: 28px 24px;
      justify-content: flex-end;
    }
    .brand-top { margin-bottom: 20px; }
    .brand-bottom { max-width: 100%; }
    .tagline {
      font-size: 26px;
    }
    .brand-sub { font-size: 13.5px; }
    .brand-kicker { font-size: 10.5px; }
    .tagline-mobile { display: none; }
    .form-panel { padding: 32px 20px 48px; }
    .form-card { padding: 28px 22px 24px; border-radius: 16px; }
  }
</style>
