-- Apply once in the project's Supabase SQL editor, before configuring the API.
-- No users, passwords or privileged keys are created by this migration.
begin;
create table public.platform_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'consulta' check (role in ('consulta','investigador','administrador')),
  active boolean not null default false,
  can_export boolean not null default false,
  reservoirs text[] not null default '{}'
);
create table public.platform_quotas (
  key text primary key,
  started_at timestamptz not null,
  hits integer not null check (hits >= 0)
);
create table public.platform_audit (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  action text not null,
  reservoir text not null,
  created_at timestamptz not null default now()
);
alter table public.platform_profiles enable row level security;
alter table public.platform_quotas enable row level security;
alter table public.platform_audit enable row level security;
-- No client policy grants write access. Server uses service_role after verifying identity.
revoke all on public.platform_profiles, public.platform_quotas, public.platform_audit from anon, authenticated;
grant all on public.platform_profiles, public.platform_quotas, public.platform_audit to service_role;
grant usage, select on sequence public.platform_audit_id_seq to service_role;
create function public.platform_consume_quota(p_key text,p_limit integer,p_seconds integer)
returns boolean language plpgsql security definer set search_path=public as $$
declare accepted boolean;
begin
  if length(p_key)>320 or p_limit<1 or p_limit>10000 or p_seconds<1 or p_seconds>86400 then
    raise exception 'Invalid quota';
  end if;
  insert into public.platform_quotas(key,started_at,hits)
  values(p_key,clock_timestamp(),1)
  on conflict(key) do update set
    hits=case when platform_quotas.started_at <= clock_timestamp()-make_interval(secs=>p_seconds) then 1 else platform_quotas.hits+1 end,
    started_at=case when platform_quotas.started_at <= clock_timestamp()-make_interval(secs=>p_seconds) then clock_timestamp() else platform_quotas.started_at end
  returning hits<=p_limit into accepted;
  return accepted;
end $$;
revoke all on function public.platform_consume_quota(text,integer,integer) from public,anon,authenticated;
grant execute on function public.platform_consume_quota(text,integer,integer) to service_role;
-- Reserve a private bucket for future scientific originals. No client read policy.
insert into storage.buckets(id,name,public) values('sedimentos-originales','sedimentos-originales',false);
commit;
