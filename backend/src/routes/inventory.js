const { supabase } = require('../db/supabase');
const express = require('express');
const { staffRequired, roleOnly } = require('../middleware/auth');

const router = express.Router();
router.use(staffRequired);
const invWrite = roleOnly('admin', 'inventario');

// GET /api/inventory/stock — existencias actuales por ingrediente
router.get('/stock', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('ingredients')
      .select('id, name, unit, stock, min_stock, cost_per_unit, active')
      .eq('active', true)
      .order('name');
    if (error) throw error;
    res.json(data);
  } catch (err) {
    console.error('[inventory/stock]', err);
    res.status(500).json({ error: 'Error al consultar existencias' });
  }
});

// POST /api/inventory/adjust — ajuste manual de inventario
router.post('/adjust', invWrite, async (req, res) => {
  try {
    const { ingredient_id, quantity, reason = 'Ajuste manual', type = 'in' } = req.body || {};
    const qty = Number(quantity);
    if (!ingredient_id || !Number.isFinite(qty) || qty <= 0 || !['in', 'out'].includes(type)) {
      return res.status(400).json({ error: 'ingredient_id, quantity > 0 y type in/out son requeridos' });
    }
    const delta = type === 'out' ? -qty : qty;

    const { data: ing } = await supabase
      .from('ingredients')
      .select('stock')
      .eq('id', ingredient_id)
      .single();
    if (!ing) return res.status(404).json({ error: 'Ingrediente no encontrado' });
    const newStock = ing.stock + delta;
    if (newStock < 0) return res.status(400).json({ error: 'Stock insuficiente' });

    const { error: updErr } = await supabase
      .from('ingredients')
      .update({ stock: newStock })
      .eq('id', ingredient_id);
    if (updErr) throw updErr;

    await supabase.from('inventory_movements').insert({
      ingredient_id,
      quantity: delta,
      type: delta >= 0 ? 'purchase' : 'adjustment',
      reason,
      user_id: req.user.id
    });

    res.json({ ok: true, stock: newStock });
  } catch (err) {
    console.error('[inventory/adjust]', err);
    res.status(500).json({ error: 'Error al ajustar inventario' });
  }
});

// GET /api/inventory/movements — historial de movimientos
router.get('/movements', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('inventory_movements')
      .select('*, ingredients(name, unit)')
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Error al consultar movimientos' });
  }
});

// PUT /api/inventory/movements/:id — editar el motivo de un movimiento
router.put('/movements/:id', invWrite, async (req, res) => {
  try {
    const { reason } = req.body || {};
    const { data, error } = await supabase
      .from('inventory_movements')
      .update({ reason: reason ?? null })
      .eq('id', req.params.id)
      .select('*, ingredients(name, unit)')
      .single();
    if (error) {
      if (error.code === 'PGRST116' || /0 rows/i.test(error.message || '')) {
        return res.status(404).json({ error: 'Movimiento no encontrado' });
      }
      throw error;
    }
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Error al actualizar movimiento' });
  }
});

// DELETE /api/inventory/movements/:id — elimina un movimiento manual y
// revierte su efecto en el stock del ingrediente. Los movimientos
// generados por ventas (reference_id) no se pueden borrar: para eso
// está la cancelación/eliminación de la venta.
router.delete('/movements/:id', invWrite, async (req, res) => {
  try {
    const { data: m } = await supabase
      .from('inventory_movements').select('*').eq('id', req.params.id).maybeSingle();
    if (!m) return res.status(404).json({ error: 'Movimiento no encontrado' });
    if (m.reference_id) {
      return res.status(400).json({ error: 'Este movimiento pertenece a una venta; cancela o elimina la venta en su lugar' });
    }

    const { data: ing } = await supabase
      .from('ingredients').select('stock').eq('id', m.ingredient_id).maybeSingle();
    if (!ing) return res.status(404).json({ error: 'Ingrediente no encontrado' });

    // quantity ya viene con signo: revertir = restar ese valor al stock
    const newStock = Number(ing.stock) - Number(m.quantity);
    if (newStock < 0) {
      return res.status(400).json({ error: 'No se puede eliminar: el stock del ingrediente quedaría en negativo' });
    }
    const { error: uErr } = await supabase
      .from('ingredients').update({ stock: newStock }).eq('id', m.ingredient_id);
    if (uErr) throw uErr;

    const { error } = await supabase.from('inventory_movements').delete().eq('id', m.id);
    if (error) throw error;
    res.json({ ok: true, stock: newStock });
  } catch (err) {
    console.error('[inventory/movements DELETE]', err);
    res.status(500).json({ error: 'Error al eliminar movimiento' });
  }
});

// Recetas: ingredientes requeridos por producto
router.get('/recipes', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('recipes')
      .select('*, products(name, price), ingredients(name, unit, stock)')
      .order('created_at', { ascending: false });
    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Error al consultar recetas' });
  }
});

router.post('/recipes', invWrite, async (req, res) => {
  try {
    const { product_id, ingredient_id, quantity } = req.body || {};
    if (!product_id || !ingredient_id || !quantity) {
      return res.status(400).json({ error: 'product_id, ingredient_id y quantity son requeridos' });
    }
    const { data, error } = await supabase
      .from('recipes')
      .insert({ product_id, ingredient_id, quantity })
      .select('*, products(name), ingredients(name, unit)')
      .single();
    if (error) throw error;
    res.status(201).json(data);
  } catch (err) {
    res.status(400).json({ error: err.message || 'Error al crear receta' });
  }
});

// PUT /api/inventory/recipes/:id — editar una receta existente
router.put('/recipes/:id', invWrite, async (req, res) => {
  try {
    const { product_id, ingredient_id, quantity } = req.body || {};
    const qty = Number(quantity);
    if (!product_id || !ingredient_id || !Number.isFinite(qty) || qty <= 0) {
      return res.status(400).json({ error: 'product_id, ingredient_id y quantity > 0 son requeridos' });
    }
    const { data, error } = await supabase
      .from('recipes')
      .update({ product_id, ingredient_id, quantity: qty })
      .eq('id', req.params.id)
      .select('*, products(name), ingredients(name, unit)')
      .single();
    if (error) {
      if (error.code === 'PGRST116' || /0 rows/i.test(error.message || '')) {
        return res.status(404).json({ error: 'Receta no encontrada' });
      }
      if (error.code === '23505') {
        return res.status(400).json({ error: 'Ya existe una receta para ese producto e ingrediente' });
      }
      throw error;
    }
    res.json(data);
  } catch (err) {
    res.status(400).json({ error: err.message || 'Error al actualizar receta' });
  }
});

router.delete('/recipes/:id', invWrite, async (req, res) => {
  try {
    const { error } = await supabase.from('recipes').delete().eq('id', req.params.id);
    if (error) throw error;
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Error al eliminar receta' });
  }
});

// Alertas de stock bajo
router.get('/alerts', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('ingredients')
      .select('id, name, unit, stock, min_stock')
      .eq('active', true);
    if (error) throw error;
    const low = data.filter(i => i.min_stock != null && i.stock <= i.min_stock);
    res.json(low);
  } catch (err) {
    res.status(500).json({ error: 'Error al consultar alertas' });
  }
});

module.exports = router;
