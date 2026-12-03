<script>
  import { onMount } from 'svelte';
  import { api, fmtDate } from '../lib/api';
  import { downloadCSV, csvFilename } from '../lib/csv';

  const EVENT_LABELS = {
    login: 'Inicio de sesión',
    logout: 'Cierre de sesión',
    session_end: 'Sesión finalizada',
    session_expired: 'Sesión expirada'
  };
  const ROLE_LABELS = {
    admin: 'Administrador', cajero: 'Cajero', inventario: 'Inventario',
    cliente: 'Cliente', mostrador: 'Mostrador', dueno: 'Dueño'
  };
  const TYPE_LABELS = { staff: 'Personal', customer: 'Cliente', unknown: 'Desconocido' };

  let rows = [];
  let loading = true;
  let error = '';

  let fQ = '';
  let fRole = '';
  let fType = '';
  let fEvent = '';
  let fFrom = '';
  let fTo = '';

  async function load() {
    loading = true; error = '';
    try {
      const qs = new URLSearchParams({ limit: '500' });
      if (fQ) qs.set('q', fQ);
      if (fRole) qs.set('role', fRole);
      if (fType) qs.set('account_type', fType);
      if (fEvent) qs.set('event', fEvent);
      if (fFrom) qs.set('from', fFrom);
      if (fTo) qs.set('to', fTo);
      rows = await api('/access?' + qs.toString());
    } catch (e) { error = e.message; rows = []; }
    loading = false;
  }

  function shortUA(ua) {
    if (!ua) return '—';
    const browser = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Navegador';
    const os = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : '';
    return [browser, os].filter(Boolean).join(' · ');
  }

  function exportCSV() {
    if (!rows.length) return;
    downloadCSV(
      csvFilename('registro-accesos'),
      ['Fecha', 'Usuario', 'Email', 'Tipo de cuenta', 'Rol', 'Evento', 'Dispositivo', 'IP'],
      rows.map(r => [
        r.created_at || '',
        r.user_name || '',
        r.user_email || '',
        TYPE_LABELS[r.account_type] || r.account_type || '',
        ROLE_LABELS[r.role] || r.role || '',
        EVENT_LABELS[r.event] || r.event || '',
        r.user_agent || '',
        r.ip || ''
      ])
    );
  }

  onMount(load);
</script>

<div class="toolbar" style="flex-wrap:wrap">
  <h2 class="page-title" style="margin:0;flex:1">Registro de accesos</h2>
  <button class="secondary" on:click={exportCSV} disabled={!rows.length}>Exportar CSV</button>
</div>
{#if error}<div class="error-msg card">{error}</div>{/if}

<div class="toolbar" style="flex-wrap:wrap">
  <input placeholder="Nombre o correo…" bind:value={fQ} on:keydown={(e) => e.key === 'Enter' && load()} style="width:200px" />
  <select bind:value={fRole} on:change={load} style="width:auto">
    <option value="">Todos los roles</option>
    <option value="admin">Administrador</option>
    <option value="cajero">Cajero</option>
    <option value="inventario">Inventario</option>
    <option value="cliente">Cliente</option>
  </select>
  <select bind:value={fType} on:change={load} style="width:auto">
    <option value="">Todos los tipos</option>
    <option value="staff">Personal</option>
    <option value="customer">Clientes</option>
  </select>
  <select bind:value={fEvent} on:change={load} style="width:auto">
    <option value="">Todos los eventos</option>
    {#each Object.entries(EVENT_LABELS) as [v, l]}<option value={v}>{l}</option>{/each}
  </select>
  <input type="date" bind:value={fFrom} on:change={load} style="width:auto" title="Desde" />
  <input type="date" bind:value={fTo} on:change={load} style="width:auto" title="Hasta" />
  <button class="secondary" on:click={load}>Filtrar</button>
</div>

<div class="card" style="overflow-x:auto">
  {#if loading}<p class="muted">Cargando…</p>
  {:else if rows.length === 0}<p class="muted">Sin registros de acceso con esos filtros.</p>
  {:else}
    <table>
      <thead><tr><th>Fecha</th><th>Usuario</th><th>Correo</th><th>Tipo</th><th>Rol</th><th>Evento</th><th>Dispositivo</th><th>IP</th></tr></thead>
      <tbody>
        {#each rows as r}
          <tr>
            <td style="white-space:nowrap">{fmtDate(r.created_at)}</td>
            <td><strong>{r.user_name || '—'}</strong></td>
            <td>{r.user_email || '—'}</td>
            <td><span class="badge {r.account_type === 'staff' ? 'ok' : ''}">{TYPE_LABELS[r.account_type] || r.account_type}</span></td>
            <td><span class="badge">{ROLE_LABELS[r.role] || r.role || '—'}</span></td>
            <td>
              <span class="badge {r.event === 'login' ? 'ok' : r.event === 'logout' ? '' : 'warn'}">
                {EVENT_LABELS[r.event] || r.event}
              </span>
            </td>
            <td class="muted" style="font-size:12px" title={r.user_agent || ''}>{shortUA(r.user_agent)}</td>
            <td class="muted" style="font-size:12px">{r.ip || '—'}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/if}
</div>
