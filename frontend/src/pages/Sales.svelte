<script>
  import { onMount } from 'svelte';
  import { api, fmtMoney, fmtDate } from '../lib/api';
  import { downloadCSV, csvFilename } from '../lib/csv';
  import { user } from '../lib/store';

  let isAdmin = false;
  $: isAdmin = $user?.role === 'admin';

  let sales = [];
  let error = '';
  let from = '';
  let to = '';
  let detail = null;

  // Edición de datos de la venta
  let editSale = null;
  let editForm = {};
  let editSaving = false;

  async function load() {
    error = '';
    try {
      const qs = new URLSearchParams();
      if (from) qs.set('from', from);
      if (to) qs.set('to', to);
      sales = await api('/sales' + (qs.toString() ? `?${qs}` : ''));
    } catch (e) { error = e.message; }
  }

  async function openDetail(id) {
    try { detail = await api(`/sales/${id}`); }
    catch (e) { error = e.message; }
  }

  async function cancel(id) {
    if (!confirm('¿Cancelar esta venta? El inventario será reintegrado.')) return;
    try { await api(`/sales/${id}/cancel`, { method: 'POST' }); detail = null; load(); }
    catch (e) { error = e.message; }
  }

  function startEdit(s) {
    editSale = s;
    editForm = {
      payment_method: s.payment_method || 'cash',
      amount_received: s.amount_received ?? '',
      notes: s.notes || ''
    };
  }

  async function saveEdit() {
    editSaving = true; error = '';
    try {
      const body = {
        payment_method: editForm.payment_method,
        notes: editForm.notes,
        amount_received: editForm.amount_received === '' ? null : Number(editForm.amount_received)
      };
      await api(`/sales/${editSale.id}`, { method: 'PUT', body });
      const updated = sales.find(x => x.id === editSale.id);
      editSale = null;
      if (updated) Object.assign(updated, body);
      if (detail?.id) detail = await api(`/sales/${detail.id}`);
      load();
    } catch (e) { error = e.message; }
    editSaving = false;
  }

  async function remove(s) {
    if (!confirm(`¿Eliminar permanentemente la venta #${s.id.slice(0, 8)}?\n\nSe reintegrará el inventario y el registro no se podrá recuperar.`)) return;
    try {
      await api(`/sales/${s.id}`, { method: 'DELETE' });
      if (detail?.id === s.id) detail = null;
      if (editSale?.id === s.id) editSale = null;
      load();
    } catch (e) { error = e.message; }
  }

  const PAY_LABELS = { cash: 'Efectivo', card: 'Tarjeta', transfer: 'Transferencia' };
  const STATUS_LABELS = { completed: 'Completada', cancelled: 'Cancelada', pending: 'Pendiente' };

  // Exporta las ventas del rango/filtros actualmente aplicados.
  function exportCSV() {
    if (!sales.length) return;
    downloadCSV(
      csvFilename('ventas'),
      ['Fecha', 'Venta', 'Cliente', 'Vendedor', 'Ítems', 'Subtotal', 'IVA', 'Total', 'Método de pago', 'Estado', 'Origen'],
      sales.map(s => [
        s.created_at || '',
        s.id?.slice(0, 8) || '',
        s.customers?.name || 'Mostrador',
        s.users?.name || '',
        (s.sale_items || []).reduce((a, i) => a + Number(i.quantity || 0), 0),
        Number(s.subtotal || 0),
        Number(s.tax || 0),
        Number(s.total || 0),
        PAY_LABELS[s.payment_method] || s.payment_method || '',
        STATUS_LABELS[s.status] || s.status || '',
        s.source === 'web' ? 'Tienda web' : 'POS'
      ])
    );
  }

  onMount(load);
</script>

<h2 class="page-title">Ventas</h2>
{#if error}<div class="error-msg card">{error}</div>{/if}

<div class="toolbar">
  <label style="margin:0">Desde <input type="date" bind:value={from} style="width:auto;display:inline-block" /></label>
  <label style="margin:0">Hasta <input type="date" bind:value={to} style="width:auto;display:inline-block" /></label>
  <button class="secondary" on:click={load}>Filtrar</button>
  <button class="secondary" on:click={exportCSV} disabled={!sales.length} title="Descargar las ventas del rango aplicado en CSV">Exportar CSV</button>
</div>

{#if editSale}
  <div class="card">
    <h3>Editar venta #{editSale.id.slice(0, 8)}</h3>
    <p class="muted">Solo se pueden modificar los datos de pago y notas; los artículos y totales no cambian.</p>
    <div class="grid cols-2">
      <div>
        <label for="se-pay">Método de pago</label>
        <select id="se-pay" bind:value={editForm.payment_method}>
          <option value="cash">Efectivo</option>
          <option value="card">Tarjeta</option>
          <option value="transfer">Transferencia</option>
        </select>
      </div>
      <div>
        <label for="se-received">Monto recibido</label>
        <input id="se-received" type="number" step="0.01" min="0" bind:value={editForm.amount_received} placeholder="Vacío = sin cambio" />
      </div>
    </div>
    <label for="se-notes">Notas</label>
    <input id="se-notes" bind:value={editForm.notes} />
    <div class="flex">
      <button on:click={saveEdit} disabled={editSaving}>{editSaving ? 'Guardando…' : 'Guardar cambios'}</button>
      <button class="secondary" on:click={() => editSale = null}>Cancelar</button>
    </div>
  </div>
{/if}

<div class="grid cols-2">
  <div class="card" style="overflow-x:auto">
    <table>
      <thead><tr><th>Fecha</th><th>Cliente</th><th>Items</th><th>Total</th><th>Pago</th><th>Estado</th><th></th></tr></thead>
      <tbody>
        {#each sales as s}
          <tr>
            <td>{fmtDate(s.created_at)}</td>
            <td>{s.customers?.name || 'Mostrador'}</td>
            <td>{(s.sale_items || []).reduce((a, i) => a + i.quantity, 0)}</td>
            <td>{fmtMoney(s.total)}</td>
            <td><span class="badge">{s.payment_method}</span></td>
            <td><span class="badge {s.status === 'completed' ? 'ok' : 'err'}">{s.status}</span></td>
            <td style="white-space:nowrap">
              <button class="secondary" style="padding:4px 10px;font-size:12px" on:click={() => openDetail(s.id)}>Ver</button>
              <button class="secondary" style="padding:4px 10px;font-size:12px;margin-left:6px" on:click={() => startEdit(s)}>Editar</button>
              {#if isAdmin}
                <button class="danger" style="padding:4px 10px;font-size:12px;margin-left:6px" on:click={() => remove(s)}>✕</button>
              {/if}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  {#if detail}
    <div class="card">
      <div class="flex" style="justify-content:space-between">
        <h3>Venta #{detail.id.slice(0, 8)}</h3>
        <button class="secondary" on:click={() => detail = null}>Cerrar</button>
      </div>
      <p class="muted">{fmtDate(detail.created_at)} · {detail.users?.name} · {detail.customers?.name || 'Mostrador'}</p>
      <table>
        <thead><tr><th>Producto</th><th>Cant.</th><th>P.Unit</th><th>Total</th></tr></thead>
        <tbody>
          {#each detail.sale_items || [] as i}
            <tr><td>{i.products?.name}</td><td>{i.quantity}</td><td>{fmtMoney(i.unit_price)}</td><td>{fmtMoney(i.total)}</td></tr>
          {/each}
        </tbody>
      </table>
      <div class="checkout-total">
        <div class="flex" style="justify-content:space-between"><span class="muted">Subtotal</span><span>{fmtMoney(detail.subtotal)}</span></div>
        <div class="flex" style="justify-content:space-between"><span class="muted">IVA</span><span>{fmtMoney(detail.tax)}</span></div>
        <div class="flex" style="justify-content:space-between;font-size:20px"><strong>Total</strong><strong>{fmtMoney(detail.total)}</strong></div>
        {#if detail.amount_received}<p class="muted">Recibido: {fmtMoney(detail.amount_received)} · Cambio: {fmtMoney(detail.change_given)}</p>{/if}
      </div>
      <div class="flex">
        <button class="secondary" on:click={() => startEdit(detail)}>Editar datos</button>
        {#if detail.status === 'completed'}
          <button class="secondary" on:click={() => cancel(detail.id)}>Cancelar venta</button>
        {/if}
        {#if isAdmin}
          <button class="danger" on:click={() => remove(detail)}>Eliminar venta</button>
        {/if}
      </div>
    </div>
  {/if}
</div>
