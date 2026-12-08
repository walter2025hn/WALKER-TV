-- WALKER TV: vincular cada activación a una lista de contenido.
-- Ejecutar después de activation-codes.sql, content-sources.sql y content-items.sql.

alter table public.activation_requests
  add column if not exists content_source_id uuid
  references public.content_sources(id) on delete set null;

create index if not exists activation_requests_content_source_idx
  on public.activation_requests(content_source_id);

create or replace function public.get_device_activation_status(p_device_id text)
returns table(status text, expires_at timestamptz, content_source_id uuid)
language sql
security definer
set search_path = public
as $$
  update public.activation_requests
     set last_seen_at = now()
   where device_id = p_device_id
  returning activation_requests.status,
            activation_requests.expires_at,
            activation_requests.content_source_id;
$$;

create or replace function public.get_device_catalog(p_device_id text)
returns table(
  content_type text,
  title text,
  parent_title text,
  category text,
  poster_url text,
  description text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_source_id uuid;
begin
  select ar.content_source_id
    into v_source_id
    from public.activation_requests ar
   where ar.device_id = p_device_id
     and ar.status = 'active'
     and (ar.expires_at is null or ar.expires_at > now());

  if v_source_id is null then
    return;
  end if;

  return query
    select ci.content_type, ci.title, ci.parent_title, ci.category,
           ci.poster_url, ci.description
      from public.content_items ci
     where ci.source_id = v_source_id
       and ci.is_active = true
     order by ci.content_type, coalesce(ci.parent_title, ci.title), ci.title;
end;
$$;

revoke all on function public.get_device_activation_status(text) from public;
revoke all on function public.get_device_catalog(text) from public;
grant execute on function public.get_device_activation_status(text) to anon, authenticated;
grant execute on function public.get_device_catalog(text) to anon, authenticated;
