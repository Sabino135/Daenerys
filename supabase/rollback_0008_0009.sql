-- ============================================================
-- DAENERYS · Reversión de migraciones 0008 y 0009
-- La rama feat/profesionalizacion-v2 fue eliminada; este script
-- devuelve la base de datos al estado de main.
-- Ejecutar en Supabase → SQL Editor. Es idempotente.
-- ============================================================

-- ===== 0009 · Proveedores y Promociones =====
-- Quita las columnas de descuento en pedidos y elimina las tablas nuevas.
alter table orders drop column if exists promotion_id;
alter table orders drop column if exists discount;
drop table if exists promotions;
drop table if exists suppliers;

-- ===== 0008 · Rol repartidor =====
-- 1) Los usuarios con rol 'repartidor' vuelven a 'cajero'
--    (equivalente funcional en la versión actual).
update public.users set role = 'cajero' where role = 'repartidor';

-- 2) Restaurar el CHECK original de roles (incluye 'inventario').
alter table public.users drop constraint if exists users_role_check;
alter table public.users add constraint users_role_check
  check (role in ('admin','cajero','inventario','cliente'));

-- NOTA 1: los usuarios que la migración convirtió de 'inventario' a
-- 'cajero' no se pueden distinguir; quedan como 'cajero' (mismo acceso).
--
-- NOTA 2: access_log se deja intacto a propósito. La columna 'path' y el
-- evento 'access_denied' son compatibles con la versión actual (simplemente
-- no se generan) y borrarlos eliminaría historial de auditoría.
