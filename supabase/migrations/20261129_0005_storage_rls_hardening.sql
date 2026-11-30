-- ============================================================
-- MIGRACIÓN 0005 — Endurecimiento de políticas RLS en Supabase Storage
--
-- Antes: cualquier usuario autenticado (incluidos clientes) podía
-- escribir en product-images, y store-assets no existía.
-- Ahora: escritura solo para staff (admin/cajero/inventario);
-- store-assets solo admin; payment-proofs permite INSERT de
-- invitados (comprobantes de transferencia) pero UPDATE/DELETE
-- solo staff. Las tablas públicas siguen sin políticas porque el
-- backend usa service_role; el frontend nunca las consulta directo.
-- ============================================================

-- Helpers de rol (security definer para evitar recursión de RLS)
create or replace function public.jwt_is_admin()
returns boolean
language sql stable security definer set search_path = public as
$$ select exists (
     select 1 from public.users
     where id = auth.uid() and role = 'admin' and coalesce(active, true)
   ) $$;

create or replace function public.jwt_is_staff()
returns boolean
language sql stable security definer set search_path = public as
$$ select exists (
     select 1 from public.users
     where id = auth.uid()
       and role in ('admin', 'cajero', 'inventario')
       and coalesce(active, true)
   ) $$;

-- Asegurar buckets (idempotente)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('product-images', 'product-images', true, 5242880,
   array['image/png','image/jpeg','image/webp','image/gif','image/svg+xml']),
  ('payment-proofs', 'payment-proofs', true, 8388608,
   array['image/png','image/jpeg','image/webp','image/heic','application/pdf']),
  ('store-assets', 'store-assets', true, 5242880,
   array['image/png','image/jpeg','image/webp','image/gif','image/svg+xml'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Eliminar TODAS las políticas existentes sobre storage.objects que
-- mencionen estos buckets (incluye políticas permisivas con nombres
-- autogenerados por el dashboard que anularían las nuevas).
do $$
declare p record;
begin
  for p in
    select policyname from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and (coalesce(qual,'') || coalesce(with_check,'')) ~ 'product-images|payment-proofs|store-assets'
  loop
    execute format('drop policy if exists %I on storage.objects', p.policyname);
  end loop;
end $$;

-- Lectura pública de assets (los objetos ya son públicos por URL;
-- esto permite listarlos/descargarlos vía SDK autenticado también).
create policy "assets public read" on storage.objects
  for select to public
  using (bucket_id in ('product-images','store-assets','payment-proofs'));

-- product-images: solo staff escribe (admin edita productos;
-- inventario/cajero pueden adjuntar comprobantes de gastos, etc.)
create policy "product-images staff insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images' and public.jwt_is_staff());
create policy "product-images staff update" on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images' and public.jwt_is_staff())
  with check (bucket_id = 'product-images' and public.jwt_is_staff());
create policy "product-images staff delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-images' and public.jwt_is_staff());

-- store-assets (logo, portada, banners): solo administrador
create policy "store-assets admin insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'store-assets' and public.jwt_is_admin());
create policy "store-assets admin update" on storage.objects
  for update to authenticated
  using (bucket_id = 'store-assets' and public.jwt_is_admin())
  with check (bucket_id = 'store-assets' and public.jwt_is_admin());
create policy "store-assets admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'store-assets' and public.jwt_is_admin());

-- payment-proofs: clientes e invitados PUEDEN subir comprobantes,
-- pero solo el staff puede modificar o borrar comprobantes existentes.
create policy "payment-proofs anyone insert" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'payment-proofs');
create policy "payment-proofs staff update" on storage.objects
  for update to authenticated
  using (bucket_id = 'payment-proofs' and public.jwt_is_staff())
  with check (bucket_id = 'payment-proofs' and public.jwt_is_staff());
create policy "payment-proofs staff delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'payment-proofs' and public.jwt_is_staff());
