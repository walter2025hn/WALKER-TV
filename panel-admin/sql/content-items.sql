-- WALKER TV: contenido adicional por lista
-- Ejecuta este SQL en Supabase > SQL Editor.

create table if not exists public.content_items (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.content_sources(id) on delete cascade,
  content_type text not null check (content_type in ('channel','movie','series','episode')),
  title text not null check (char_length(title) between 1 and 180),
  stream_url text not null,
  parent_title text,
  category text,
  poster_url text,
  description text,
  is_active boolean not null default true,
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists content_items_source_created_idx
  on public.content_items (source_id, created_at desc);

create index if not exists content_items_source_type_active_idx
  on public.content_items (source_id, content_type, is_active);

alter table public.content_items enable row level security;
revoke all on table public.content_items from anon;
grant select, insert, update, delete on table public.content_items to authenticated;

drop policy if exists "admins_manage_content_items" on public.content_items;
create policy "admins_manage_content_items"
on public.content_items
for all
to authenticated
using (
  exists (select 1 from public.admin_users au where au.user_id = (select auth.uid()))
)
with check (
  exists (select 1 from public.admin_users au where au.user_id = (select auth.uid()))
);


-- Campos para identificar y actualizar elementos importados desde M3U/Xtream.
alter table public.content_items
  add column if not exists external_id text,
  add column if not exists is_imported boolean not null default false;

create unique index if not exists content_items_source_external_uidx
  on public.content_items (source_id, external_id)
  where external_id is not null;
