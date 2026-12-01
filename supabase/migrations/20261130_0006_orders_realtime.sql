-- ============================================================
-- DAENERYS — Realtime para pedidos web en el panel admin
-- Permite que el panel reciba INSERT/UPDATE de `orders` vía
-- Supabase Realtime (postgres_changes) usando la sesión del
-- propio staff (Supabase Auth). El backend sigue usando
-- service_role y no se ve afectado.
--
-- Ejecutar en Supabase → SQL Editor. Idempotente.
-- ============================================================

-- Lectura de pedidos solo para staff autenticado (admin/cajero/inventario).
-- Los clientes (role='cliente') y anónimos NO pueden leer la tabla.
drop policy if exists "orders staff select" on orders;
create policy "orders staff select" on orders
  for select to authenticated
  using (public.jwt_is_staff());

-- Ítems de pedido: misma regla, a través del pedido padre.
drop policy if exists "order_items staff select" on order_items;
create policy "order_items staff select" on order_items
  for select to authenticated
  using (exists (
    select 1 from public.orders o
    where o.id = order_items.order_id
      and public.jwt_is_staff()
  ));

-- Publicar la tabla en Realtime (una sola vez).
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'orders'
  ) then
    alter publication supabase_realtime add table public.orders;
  end if;
end $$;
