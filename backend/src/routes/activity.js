const { supabase } = require('../db/supabase');
const express = require('express');
const { staffRequired, roleOnly } = require('../middleware/auth');

const router = express.Router();
router.use(staffRequired);

// GET /api/activity — registro de actividad administrativa (solo admin)
router.get('/', roleOnly('admin'), async (req, res) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 100, 1), 500);
    let q = supabase
      .from('activity_log')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (req.query.action) q = q.eq('action', req.query.action);
    if (req.query.q) q = q.or(`action.ilike.%${req.query.q}%,user_email.ilike.%${req.query.q}%`);
    const { data, error } = await q;
    if (error) throw error;
    res.json(data || []);
  } catch (err) {
    // Si la migración 0004 aún no está aplicada, la tabla no existe.
    if (/relation|does not exist|42P01|schema cache|PGRST20/i.test(err?.message || '') || /42P01|PGRST20/.test(err?.code || '')) {
      return res.json([]);
    }
    console.error('[activity GET]', err);
    res.status(500).json({ error: 'Error al consultar el registro de actividad' });
  }
});

// PUT /api/activity/:id — editar una entrada del registro (solo admin)
router.put('/:id', roleOnly('admin'), async (req, res) => {
  try {
    const { action, user_email, details } = req.body || {};
    const body = {};
    if (action !== undefined) {
      if (!action || typeof action !== 'string') {
        return res.status(400).json({ error: 'Acción inválida' });
      }
      body.action = action.slice(0, 120);
    }
    if (user_email !== undefined) body.user_email = user_email || null;
    if (details !== undefined) {
      if (details === null || details === '') {
        body.details = null;
      } else if (typeof details === 'string') {
        try { body.details = JSON.parse(details); }
        catch { body.details = { note: details }; }
      } else {
        body.details = details;
      }
    }
    if (!Object.keys(body).length) {
      return res.status(400).json({ error: 'No hay campos para actualizar' });
    }
    const { data, error } = await supabase
      .from('activity_log').update(body).eq('id', req.params.id).select().single();
    if (error) {
      if (error.code === 'PGRST116' || /0 rows/i.test(error.message || '')) {
        return res.status(404).json({ error: 'Registro no encontrado' });
      }
      throw error;
    }
    res.json(data);
  } catch (err) {
    console.error('[activity PUT]', err);
    res.status(500).json({ error: 'Error al actualizar el registro' });
  }
});

// DELETE /api/activity/:id — eliminar una entrada del registro (solo admin)
router.delete('/:id', roleOnly('admin'), async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('activity_log').delete().eq('id', req.params.id).select('id');
    if (error) throw error;
    if (!data || data.length === 0) {
      return res.status(404).json({ error: 'Registro no encontrado' });
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('[activity DELETE]', err);
    res.status(500).json({ error: 'Error al eliminar el registro' });
  }
});

module.exports = router;
