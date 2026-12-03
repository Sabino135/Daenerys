import { supabase } from './supabase';

const API_URL = import.meta.env.VITE_API_URL || '/api';

// Último access token válido conocido: permite registrar el cierre de
// sesión aunque la sesión ya se haya cerrado en el cliente.
let lastAccessToken = null;

async function currentToken() {
  const { data } = await supabase.auth.getSession();
  const t = data.session?.access_token;
  if (t) lastAccessToken = t;
  return t || lastAccessToken;
}

export async function api(path, { method = 'GET', body } = {}) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (token) lastAccessToken = token;
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  const data2 = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Solo cerrar sesión si enviamos un token y el backend lo rechazó.
    // Un 401 sin token no debe disparar signOut ni redirecciones en bucle.
    if (res.status === 401 && token) {
      // Registrar el fin de sesión por expiración antes de cerrarla
      // (fire-and-forget: si el token ya expiró, el evento se pierde,
      // pero no debe afectar la experiencia del usuario).
      fetch(`${API_URL}/access/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ event: 'session_expired' })
      }).catch(() => {});
      try { await supabase.auth.signOut(); } catch { /* sesión ya inválida */ }
      const h = window.location.hash || '';
      const publicStore = h.startsWith('#/tienda') || h.startsWith('#/pedido') || h === '' || h === '#/';
      if (!h.startsWith('#/login') && !publicStore) {
        window.location.hash = '#/login';
      }
    }
    const err = new Error(data2.error || `Error ${res.status}`);
    err.status = res.status;
    err.data = data2;
    throw err;
  }
  return data2;
}

// Registra un evento de auditoría de acceso (login/logout/cierre de sesión).
// Nunca lanza: la auditoría no debe interrumpir la operación principal.
// Usa el token vigente o el último conocido (para eventos post-signOut).
export async function logAccessEvent(event) {
  try {
    const token = await currentToken();
    if (!token) return;
    await fetch(`${API_URL}/access/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ event })
    });
  } catch { /* auditoría best-effort */ }
}

export const fmtMoney = n => n == null ? '—' : '$' + Number(n).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fmtDate = d => d ? new Date(d).toLocaleString('es-MX') : '—';
