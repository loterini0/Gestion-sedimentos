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
create index platform_audit_user_id_idx on public.platform_audit(user_id);
alter table public.platform_profiles enable row level security;
alter table public.platform_quotas enable row level security;
alter table public.platform_audit enable row level security;
-- No client policy grants write access. Server uses service_role after verifying identity.
revoke all on public.platform_profiles, public.platform_quotas, public.platform_audit from anon, authenticated;
grant all on public.platform_profiles, public.platform_quotas, public.platform_audit to service_role;
grant usage, select on sequence public.platform_audit_id_seq to service_role;
create function public.platform_consume_quota(p_key text,p_limit integer,p_seconds integer)
returns boolean language plpgsql security invoker set search_path=public as $$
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

-- Scientific products remain empty until the processing team supplies them.
-- These tables are reached only by the trusted API, after its permission checks.
create table public.platform_reservoirs (
  id text primary key check (id ~ '^[a-z0-9_-]{1,64}$'),
  nombre text not null check (length(btrim(nombre)) between 1 and 250),
  region text not null,
  pais text not null,
  created_at timestamptz not null default now()
);
create table public.platform_observations (
  embalse text not null references public.platform_reservoirs(id),
  fecha date not null check (fecha between date '0001-01-01' and date '9999-12-31'),
  variable text not null check (variable in ('area_agua','cobertura_valida','ndti_mediana','razon_b04_b03','b04_mediana')),
  valor double precision,
  unidad text not null,
  tipo_dato text not null check (tipo_dato in ('observado','simulado','demo')),
  fuente text not null check (length(btrim(fuente)) between 1 and 250),
  calidad text not null check (calidad in ('valido','parcial','no_valido')),
  cobertura_pct double precision not null check (cobertura_pct between 0 and 100),
  version text not null check (length(btrim(version)) between 1 and 250),
  created_at timestamptz not null default now(),
  primary key (embalse,fecha,variable,version),
  check (calidad <> 'valido' or valor is not null),
  check (valor is null or (valor > '-Infinity'::float8 and valor < 'Infinity'::float8)),
  check ((variable = 'area_agua' and unidad = 'km²') or
         (variable = 'cobertura_valida' and unidad = '%') or
         (variable in ('ndti_mediana','razon_b04_b03','b04_mediana') and unidad = 'adimensional')),
  check (valor is null or case
    when variable = 'ndti_mediana' then valor between -1 and 1
    when variable = 'cobertura_valida' then valor between 0 and 100
    else valor >= 0 end)
);
create index platform_observations_series_idx on public.platform_observations(embalse,variable,fecha);
create table public.platform_layers (
  embalse text not null references public.platform_reservoirs(id),
  fecha date not null check (fecha between date '0001-01-01' and date '9999-12-31'),
  tipo text not null check (tipo in ('rgb','ndti','mascara_agua','poligono_agua')),
  formato text not null check (formato in ('COG','GeoJSON')),
  bucket text not null default 'sedimentos-originales' check (bucket = 'sedimentos-originales'),
  ruta text not null check (ruta ~ '^[a-z0-9][a-z0-9/_.-]*$' and position('..' in ruta) = 0),
  epsg integer not null check (epsg > 0),
  tipo_dato text not null check (tipo_dato in ('observado','simulado','demo')),
  fuente text not null check (length(btrim(fuente)) between 1 and 250),
  calidad text not null check (calidad in ('valido','parcial','no_valido')),
  cobertura_pct double precision not null check (cobertura_pct between 0 and 100),
  version text not null check (length(btrim(version)) between 1 and 250),
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now(),
  primary key (embalse,fecha,tipo,version),
  check ((tipo = 'poligono_agua' and formato = 'GeoJSON' and epsg = 4326) or
         (tipo <> 'poligono_agua' and formato = 'COG'))
);
alter table public.platform_reservoirs enable row level security;
alter table public.platform_observations enable row level security;
alter table public.platform_layers enable row level security;
revoke all on public.platform_reservoirs, public.platform_observations, public.platform_layers from anon, authenticated;
grant select, insert, update, delete on public.platform_reservoirs, public.platform_observations, public.platform_layers to service_role;
insert into public.platform_reservoirs(id,nombre,region,pais) values ('amani','Amaní','Caldas','Colombia');
commit;
