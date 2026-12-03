-- ============================================================
-- MIGRACIÓN 0007 — Auditoría de accesos (login/logout/sesiones)
-- IDEMPOTENTE: segura de ejecutar más de una vez.
-- No se registran contraseñas ni datos de autenticación.
-- ============================================================

create table if not exists public.access_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete set null,
  user_email text,
  user_name text,
  account_type text not null default 'unknown'
    check (account_type in ('staff','customer','unknown')),
  role text,
  event text not null
    check (event in ('login','logout','session_end','session_expired')),
  user_agent text,
  ip text,
  created_at timestamptz not null default now()
);
alter table public.access_log enable row level security;
create index if not exists idx_access_log_created on public.access_log(created_at desc);
create index if not exists idx_access_log_user on public.access_log(user_id, created_at desc);
create index if not exists idx_access_log_event on public.access_log(event);
