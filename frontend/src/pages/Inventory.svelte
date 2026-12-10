<script>
  import { onMount } from 'svelte';
  import { api, fmtMoney, fmtDate } from '../lib/api';
  import { downloadCSV, csvFilename } from '../lib/csv';
  import CrudPage from '../lib/CrudPage.svelte';

  let tab = 'stock';
  let stock = [];
  let movements = [];
  let recipes = [];
  let products = [];
  let ingredients = [];
  let alerts = [];
  let error = '';

  // Ajuste manual
  let adjIng = '';
  let adjQty = '';
  let adjType = 'in';
  let adjReason = '';

  // Nueva / edición de receta
  let recProduct = '';
  let recIng = '';
  let recQty = '';
  let editingRecipe = null;

  // Edición / eliminación de movimientos
  let editingMove = null;
  let moveReason = '';

  const ingFields = [
    { name: 'name', label: 'Nombre', required: true },
    { name: 'unit', label: 'Unidad (pz, kg, lt…)', default: 'pz' },
    { name: 'stock', label: 'Stock inicial', type: 'number', default: 0 },
    { name: 'min_stock', label: 'Stock mínimo (alerta)', type: 'number' },
    { name: 'cost_per_unit', label: 'Costo por unidad', type: 'number', default: 0 },
    { name: 'active', label: 'Activo', type: 'checkbox' }
  ];
  const ingCols = [
    { key: 'name', label: 'Ingrediente' },
    { key: 'unit', label: 'Unidad' },
    { key: 'stock', label: 'Stock' },
    { key: 'min_stock', label: 'Mínimo' },
    { key: 'cost_per_unit', label: 'Costo/unit', money: true },
    { key: 'active', label: 'Estado', badge: true }
  ];

  async function load() {
    error = '';
    try {
      [stock, movements, recipes, products, ingredients, alerts] = await Promise.all([
        api('/inventory/stock'),
        api('/inventory/movements'),
        api('/inventory/recipes'),
        api('/products'),
        api('/ingredients'),
        api('/inventory/alerts')
      ]);
    } catch (e) { error = e.message; }
  }

  async function adjust() {
    try {
      await api('/inventory/adjust', {
        method: 'POST',
        body: { ingredient_id: adjIng, quantity: Number(adjQty), type: adjType, reason: adjReason || 'Ajuste manual' }
      });
      adjQty = ''; adjReason = '';
      load();
    } catch (e) { error = e.message; }
  }

  async function saveRecipe() {
    try {
      const body = { product_id: recProduct, ingredient_id: recIng, quantity: Number(recQty) };
      if (editingRecipe) {
        await api(`/inventory/recipes/${editingRecipe.id}`, { method: 'PUT', body });
      } else {
        await api('/inventory/recipes', { method: 'POST', body });
      }
      editingRecipe = null;
      recProduct = ''; recIng = ''; recQty = '';
      load();
    } catch (e) { error = e.message; }
  }

  function editRecipe(r) {
    editingRecipe = r;
    recProduct = r.product_id;
    recIng = r.ingredient_id;
    recQty = r.quantity;
  }

  function cancelRecipeEdit() {
    editingRecipe = null;
    recProduct = ''; recIng = ''; recQty = '';
  }

  function editMove(m) {
    editingMove = m;
    moveReason = m.reason || '';
  }

  async function saveMove() {
    try {
      await api(`/inventory/movements/${editingMove.id}`, { method: 'PUT', body: { reason: moveReason } });
      editingMove = null;
      load();
    } catch (e) { error = e.message; }
  }

  async function delMove(m) {
    // Los movimientos generados por una venta no se borran directo: la venta
    // seguiría descontando stock. Se indica el camino correcto.
    if (m.reference_id) {
      alert(`Este movimiento fue generado por una venta.\n\nPara eliminarlo (y revertir el stock), borra la venta en la sección "Ventas" — eso quita el movimiento automáticamente.`);
      return;
    }
    if (!confirm(`¿Eliminar este movimiento de "${m.ingredients?.name}" por ${m.quantity}?\n\nSe revertirá su efecto en el stock.`)) return;
    try { await api(`/inventory/movements/${m.id}`, { method: 'DELETE' }); if (editingMove?.id === m.id) editingMove = null; load(); }
    catch (e) { error = e.message; }
  }

  async function delRecipe(id) {
    if (!confirm('¿Eliminar esta receta?')) return;
    try { await api(`/inventory/recipes/${id}`, { method: 'DELETE' }); load(); }
    catch (e) { error = e.message; }
  }

  // Exporta CSV del tab activo (existencias, recetas o movimientos).
  function exportCSV() {
    if (tab === 'stock') {
      downloadCSV(
        csvFilename('inventario-existencias'),
        ['Ingrediente', 'Unidad', 'Stock', 'Stock mínimo', 'Costo unitario', 'Valor en existencia', 'Alerta'],
        stock.map(i => [
          i.name, i.unit, Number(i.stock || 0), i.min_stock ?? '',
          Number(i.cost_per_unit || 0),
          Math.round(Number(i.stock || 0) * Number(i.cost_per_unit || 0) * 100) / 100,
          i.min_stock != null && i.stock <= i.min_stock ? 'Sí' : 'No'
        ])
      );
    } else if (tab === 'recipes') {
      downloadCSV(
        csvFilename('recetas'),
        ['Producto', 'Ingrediente', 'Unidad', 'Cantidad por unidad'],
        recipes.map(r => [r.products?.name || '', r.ingredients?.name || '', r.ingredients?.unit || '', Number(r.quantity || 0)])
      );
    } else if (tab === 'movements') {
      downloadCSV(
        csvFilename('movimientos-inventario'),
        ['Fecha', 'Ingrediente', 'Cantidad', 'Tipo', 'Motivo'],
        movements.map(m => [m.created_at || '', m.ingredients?.name || '', Number(m.quantity || 0), m.type || '', m.reason || ''])
      );
    }
  }

  onMount(load);
</script>

<h2 class="page-title">Inventario</h2>
{#if error}<div class="error-msg card">{error}</div>{/if}

{#if alerts.length > 0}
  <div class="card" style="border-color:#facc15">
    <strong>⚠ Stock bajo:</strong>
    {#each alerts as a, idx}{a.name} ({a.stock} {a.unit}){idx < alerts.length - 1 ? ', ' : ''}{/each}
  </div>
{/if}

<div class="tabs">
  <button class:active={tab === 'stock'} class="secondary" on:click={() => tab = 'stock'}>Existencias</button>
  <button class:active={tab === 'recipes'} class="secondary" on:click={() => tab = 'recipes'}>Recetas</button>
  <button class:active={tab === 'movements'} class="secondary" on:click={() => tab = 'movements'}>Movimientos</button>
  <button class:active={tab === 'adjust'} class="secondary" on:click={() => tab = 'adjust'}>Ajuste manual</button>
  <button class="secondary" style="margin-left:auto" on:click={exportCSV}
    disabled={(tab === 'stock' && !stock.length) || (tab === 'recipes' && !recipes.length) || (tab === 'movements' && !movements.length)}
    title="Descargar el listado del tab actual en CSV">Exportar CSV</button>
</div>

{#if tab === 'stock'}
  <div class="card" style="overflow-x:auto">
    <table>
      <thead><tr><th>Ingrediente</th><th>Unidad</th><th>Stock</th><th>Mínimo</th><th>Costo/unit</th><th>Valor</th></tr></thead>
      <tbody>
        {#each stock as i}
          <tr>
            <td>{i.name}</td><td>{i.unit}</td>
            <td><span class="badge {i.min_stock != null && i.stock <= i.min_stock ? 'warn' : 'ok'}">{i.stock}</span></td>
            <td>{i.min_stock ?? '—'}</td>
            <td>{fmtMoney(i.cost_per_unit)}</td>
            <td>{fmtMoney(i.stock * i.cost_per_unit)}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  <CrudPage endpoint="/ingredients" title="Ingredientes" columns={ingCols} fields={ingFields} afterSave={load} />

{:else if tab === 'recipes'}
  <div class="grid cols-2">
    <div class="card">
      <h3>{editingRecipe ? 'Editar receta' : 'Nueva receta'}</h3>
      <label>Producto</label>
      <select bind:value={recProduct}>
        <option value="">— Seleccionar —</option>
        {#each products.filter(p => p.active) as p}<option value={p.id}>{p.name}</option>{/each}
      </select>
      <label>Ingrediente</label>
      <select bind:value={recIng}>
        <option value="">— Seleccionar —</option>
        {#each ingredients.filter(i => i.active) as i}<option value={i.id}>{i.name} ({i.unit})</option>{/each}
      </select>
      <label>Cantidad por unidad</label>
      <input type="number" step="0.001" min="0" bind:value={recQty} />
      <div class="flex">
        <button on:click={saveRecipe} disabled={!recProduct || !recIng || !recQty}>
          {editingRecipe ? 'Guardar cambios' : 'Agregar'}
        </button>
        {#if editingRecipe}
          <button class="secondary" on:click={cancelRecipeEdit}>Cancelar</button>
        {/if}
      </div>
    </div>
    <div class="card" style="overflow-x:auto">
      <h3>Recetas registradas</h3>
      <table>
        <thead><tr><th>Producto</th><th>Ingrediente</th><th>Cantidad</th><th></th></tr></thead>
        <tbody>
          {#each recipes as r}
            <tr>
              <td>{r.products?.name}</td>
              <td>{r.ingredients?.name} ({r.ingredients?.unit})</td>
              <td>{r.quantity}</td>
              <td style="white-space:nowrap">
                <button class="secondary" style="padding:3px 8px;font-size:12px" on:click={() => editRecipe(r)}>Editar</button>
                <button class="danger" style="padding:3px 8px;font-size:12px;margin-left:6px" on:click={() => delRecipe(r.id)}>✕</button>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </div>

{:else if tab === 'movements'}
  {#if editingMove}
    <div class="card">
      <h3>Editar movimiento</h3>
      <p class="muted">{editingMove.ingredients?.name} · {editingMove.quantity > 0 ? '+' : ''}{editingMove.quantity} · {fmtDate(editingMove.created_at)}</p>
      <label for="mv-reason">Motivo</label>
      <input id="mv-reason" bind:value={moveReason} />
      <div class="flex">
        <button on:click={saveMove}>Guardar cambios</button>
        <button class="secondary" on:click={() => editingMove = null}>Cancelar</button>
      </div>
    </div>
  {/if}
  <div class="card" style="overflow-x:auto">
    <table>
      <thead><tr><th>Fecha</th><th>Ingrediente</th><th>Cantidad</th><th>Tipo</th><th>Motivo</th><th></th></tr></thead>
      <tbody>
        {#each movements as m}
          <tr>
            <td>{fmtDate(m.created_at)}</td>
            <td>{m.ingredients?.name}</td>
            <td style="color:{m.quantity >= 0 ? 'var(--ok)' : 'var(--danger)'}">{m.quantity > 0 ? '+' : ''}{m.quantity}</td>
            <td><span class="badge">{m.type}</span></td>
            <td>{m.reason || '—'}</td>
            <td style="white-space:nowrap">
              <button class="secondary" style="padding:3px 8px;font-size:12px" on:click={() => editMove(m)}>Editar</button>
              <button class="danger" style="padding:3px 8px;font-size:12px;margin-left:6px" on:click={() => delMove(m)} title={m.reference_id ? 'Movimiento de una venta' : 'Eliminar movimiento'}>✕</button>
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

{:else}
  <div class="card">
    <h3>Ajuste manual de inventario</h3>
    <div class="grid cols-2">
      <div>
        <label>Ingrediente</label>
        <select bind:value={adjIng}>
          <option value="">— Seleccionar —</option>
          {#each stock as i}<option value={i.id}>{i.name} (stock: {i.stock} {i.unit})</option>{/each}
        </select>
        <label>Cantidad</label>
        <input type="number" step="0.001" bind:value={adjQty} />
        <label>Tipo</label>
        <select bind:value={adjType}>
          <option value="in">Entrada (compra/ingreso)</option>
          <option value="out">Salida (merma/consumo)</option>
        </select>
      </div>
      <div>
        <label>Motivo</label>
        <input bind:value={adjReason} placeholder="Ej. Compra a proveedor" />
        <button style="margin-top:20px" on:click={adjust} disabled={!adjIng || !adjQty}>Aplicar ajuste</button>
      </div>
    </div>
  </div>
{/if}
