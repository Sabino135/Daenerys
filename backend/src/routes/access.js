const express = require('express');
const { supabase } = require('../db/supabase');
const { authRequired, staffRequired, roleOnly } = require('../middleware/auth');

const router = express.Router();

// Eventos de auditoría admitidos. Nunca se registran contraseñas ni
// datos de autenticación: solo el tipo de evento y metadatos técnicos.
const EVENTS = ['login', 'logout', 'session_end', 'session_expired'];

function clientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) return fwd.split(',')[0].trim().slice(0, 64);
  return (req.socket?.remoteAddress || '').slice(0, 64) || null;
}

function userAgent(req) {
  return String(req.headers['user-agent'] || '').slice(0, 500) || null;
}

// POST /api/access/events — registra un evento de acceso.
// Lo llama el frontend tras login/logout o cuando la sesión termina.
// Acepta cualquier usuario autenticado (clientes y personal).
router.post('/events', authRequired, async (req, res) => {
  try {
    const event = String(req.body?.event || '');
    if (!EVENTS.includes(event)) {
      return res.status(400).json({ error: 'Evento inválido' });
    }
    const role = req.user.role || 'cliente';
    const account_type = ['admin', 'cajero', 'inventario'].includes(role) ? 'staff' : 'customer';
    const { error } = await supabase.from('access_log').insert({
      user_id: req.user.id || null,
      user_email: req.user.email || null,
      user_name: req.user.name || null,
      account_type,
      role,
      event,
      user_agent: userAgent(req),
      ip: clientIp(req)
    });
    if (error) {
      // Tabla aún no creada (migración pendiente): no romper al usuario.
      console.warn('[access/events] insert:', error.message || error);
      return res.status(503).json({ error: 'Registro de accesos no disponible' });
    }
    res.status(201).json({ ok: true });
  } catch (err) {
    console.error('[access/events]', err);
    res.status(500).json({ error: 'Error al registrar el evento' });
  }
});

// GET /api/access — historial de accesos (solo administrador).
// Filtros: q (nombre/email), user_id, role, account_type, event, from, to, limit.
router.get('/', staffRequired, roleOnly('admin'), async (req, res) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 200, 1), 1000);
    let q = supabase
      .from('access_log')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (req.query.user_id) q = q.eq('user_id', req.query.user_id);
    if (req.query.role) q = q.eq('role', req.query.role);
    if (req.query.account_type) q = q.eq('account_type', req.query.account_type);
    if (req.query.event) {
      if (!EVENTS.includes(req.query.event)) {
        return res.status(400).json({ error: 'Evento inválido' });
      }
      q = q.eq('event', req.query.event);
    }
    if (req.query.from) q = q.gte('created_at', req.query.from);
    if (req.query.to) q = q.lte('created_at', req.query.to + 'T23:59:59.999Z');
    if (req.query.q) {
      const term = String(req.query.q).replace(/[%,()]/g, '');
      if (term) q = q.or(`user_email.ilike.%${term}%,user_name.ilike.%${term}%`);
    }
    const { data, error } = await q;
    if (error) throw error;
    res.json(data || []);
  } catch (err) {
    console.error('[access GET]', err);
    if (/relation|does not exist|42P01|schema cache|PGRST20/i.test(err?.message || '') || /42P01|PGRST20/.test(err?.code || '')) {
      return res.json([]);
    }
    res.status(500).json({ error: 'Error al consultar el registro de accesos' });
  }
});

// PUT /api/access/:id — corregir datos de un registro de acceso (solo admin)
router.put('/:id', staffRequired, roleOnly('admin'), async (req, res) => {
  try {
    const { user_name, user_email, event, ip } = req.body || {};
    const body = {};
    if (user_name !== undefined) body.user_name = user_name || null;
    if (user_email !== undefined) body.user_email = user_email || null;
    if (ip !== undefined) body.ip = ip || null;
    if (event !== undefined) {
      if (!EVENTS.includes(event)) {
        return res.status(400).json({ error: 'Evento inválido' });
      }
      body.event = event;
    }
    if (!Object.keys(body).length) {
      return res.status(400).json({ error: 'No hay campos para actualizar' });
    }
    const { data, error } = await supabase
      .from('access_log').update(body).eq('id', req.params.id).select().single();
    if (error) {
      if (error.code === 'PGRST116' || /0 rows/i.test(error.message || '')) {
        return res.status(404).json({ error: 'Registro no encontrado' });
      }
      throw error;
    }
    res.json(data);
  } catch (err) {
    console.error('[access PUT]', err);
    res.status(500).json({ error: 'Error al actualizar el registro' });
  }
});

// DELETE /api/access/:id — eliminar un registro de acceso (solo admin)
router.delete('/:id', staffRequired, roleOnly('admin'), async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('access_log').delete().eq('id', req.params.id).select('id');
    if (error) throw error;
    if (!data || data.length === 0) {
      return res.status(404).json({ error: 'Registro no encontrado' });
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('[access DELETE]', err);
    res.status(500).json({ error: 'Error al eliminar el registro' });
  }
});

module.exports = router;
