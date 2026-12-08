-- WALKER TV: activación por código de dispositivo
-- Ejecuta este archivo en Supabase > SQL Editor.

create extension if not exists pgcrypto;

create table if not exists public.activation_requests (
  id uuid primary key default gen_random_uuid(),
  device_id text not null unique check (char_length(device_id) between 20 and 120),
  device_name text not null default 'Dispositivo WALKER TV',
  activation_code text not null unique check (char_length(activation_code) = 10),
  status text not null default 'pending' check (status in ('pending','active','blocked')),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  activated_at timestamptz,
  expires_at timestamptz
);

create index if not exists activation_requests_status_created_idx
  on public.activation_requests(status, created_at desc);

alter table public.activation_requests enable row level security;
revoke all on public.activation_requests from anon;
revoke all on public.activation_requests from authenticated;
grant select, update on public.activation_requests to authenticated;

drop policy if exists "admins_read_activation_requests" on public.activation_requests;
create policy "admins_read_activation_requests"
on public.activation_requests for select to authenticated
using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

drop policy if exists "admins_update_activation_requests" on public.activation_requests;
create policy "admins_update_activation_requests"
on public.activation_requests for update to authenticated
using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())))
with check (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

create or replace function public.request_device_activation(p_device_id text, p_device_name text)
returns table(activation_code text, status text)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_code text;
begin
  if p_device_id is null or char_length(p_device_id) < 20 or char_length(p_device_id) > 120 then
    raise exception 'Identificador de dispositivo no válido';
  end if;

  insert into public.activation_requests(device_id, device_name, activation_code)
  values (
    p_device_id,
    left(coalesce(nullif(trim(p_device_name), ''), 'Dispositivo WALKER TV'), 100),
    upper(substr(encode(gen_random_bytes(8), 'hex'), 1, 10))
  )
  on conflict (device_id) do update
    set device_name = excluded.device_name,
        last_seen_at = now()
  returning public.activation_requests.activation_code, public.activation_requests.status
  into v_code, status;

  activation_code := v_code;
  return next;
end;
$$;

create or replace function public.get_device_activation_status(p_device_id text)
returns table(status text, expires_at timestamptz)
language sql
security definer
set search_path = public
as $$
  update public.activation_requests
     set last_seen_at = now()
   where device_id = p_device_id
  returning activation_requests.status, activation_requests.expires_at;
$$;

revoke all on function public.request_device_activation(text, text) from public;
revoke all on function public.get_device_activation_status(text) from public;
grant execute on function public.request_device_activation(text, text) to anon, authenticated;
grant execute on function public.get_device_activation_status(text) to anon, authenticated;
