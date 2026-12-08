-- WALKER TV: fuentes de contenido Xtream Codes y M3U
-- Ejecuta este archivo una sola vez en Supabase > SQL Editor.

create table if not exists public.content_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  source_type text not null check (source_type in ('xtream', 'm3u')),
  server_url text,
  username text,
  password text,
  m3u_url text,
  is_active boolean not null default true,
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_sources_fields_check check (
    (source_type = 'xtream' and server_url is not null and username is not null and password is not null and m3u_url is null)
    or
    (source_type = 'm3u' and m3u_url is not null and server_url is null and username is null and password is null)
  )
);

alter table public.content_sources enable row level security;
revoke all on table public.content_sources from anon;
grant select, insert, update, delete on table public.content_sources to authenticated;

drop policy if exists "admins_manage_content_sources" on public.content_sources;
create policy "admins_manage_content_sources"
on public.content_sources
for all
to authenticated
using (
  exists (select 1 from public.admin_users au where au.user_id = (select auth.uid()))
)
with check (
  exists (select 1 from public.admin_users au where au.user_id = (select auth.uid()))
);

create index if not exists content_sources_active_idx
on public.content_sources (is_active, created_at desc);

