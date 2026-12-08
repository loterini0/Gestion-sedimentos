-- Incremental, private reception. Does not seed or activate scientific results.
begin;
create table public.platform_deliveries (
  id uuid primary key default gen_random_uuid(),
  embalse text not null references public.platform_reservoirs(id),
  periodo date not null check(extract(day from periodo)=1),
  version text not null check(version ~ '^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$'),
  tipo_dato text not null check(tipo_dato in ('observado','simulado','demo')),
  estado text not null default 'borrador' check(estado in ('borrador','listo','activo','archivado','retirado')),
  revision integer not null default 1 check(revision>0),
  manifest jsonb not null check(jsonb_typeof(manifest)='object' and octet_length(manifest::text)<=2500000),
  check_report jsonb not null default '{}' check(jsonb_typeof(check_report)='object'),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(embalse,periodo,version)
);
create unique index platform_delivery_current_month on public.platform_deliveries(embalse,periodo) where estado='activo';
create index platform_delivery_catalog on public.platform_deliveries(embalse,estado,periodo desc);
create index platform_delivery_creator on public.platform_deliveries(created_by);
alter table public.platform_deliveries enable row level security;
revoke all on public.platform_deliveries from public,anon,authenticated;
grant select,insert,update on public.platform_deliveries to service_role;

create function public.platform_delivery_change(p_actor uuid,p_id uuid,p_operation text,p_revision integer default null,p_manifest jsonb default null,p_report jsonb default null)
returns public.platform_deliveries language plpgsql security invoker set search_path='' as $$
declare actor public.platform_profiles; d public.platform_deliveries; result public.platform_deliveries; rid text; rowdata jsonb; filedata jsonb;
begin
  perform pg_catalog.pg_advisory_xact_lock(744203613);
  select * into actor from public.platform_profiles where user_id=p_actor;
  if not found or not actor.active or actor.role<>'administrador' then raise exception 'DELIVERY_FORBIDDEN';end if;
  if p_operation='crear' then
    rid=p_manifest->'embalse'->>'id';
    if rid is null or not rid=any(actor.reservoirs) then raise exception 'DELIVERY_FORBIDDEN';end if;
    if p_manifest->>'schema_version'<>'1.0' or jsonb_typeof(p_manifest->'observaciones')<>'array'
       or jsonb_array_length(p_manifest->'observaciones') not between 1 and 5
       or jsonb_typeof(p_manifest->'archivos')<>'array' or jsonb_array_length(p_manifest->'archivos') not between 1 and 10 then raise exception 'DELIVERY_INVALID';end if;
    insert into public.platform_deliveries(id,embalse,periodo,version,tipo_dato,manifest,created_by)
    values(p_id,rid,(p_manifest->>'periodo')::date,p_manifest->>'version',p_manifest->>'tipo_dato',p_manifest,p_actor) returning * into result;
  else
    select * into d from public.platform_deliveries where id=p_id for update;
    if not found then raise exception 'DELIVERY_MISSING';end if;
    if not d.embalse=any(actor.reservoirs) then raise exception 'DELIVERY_FORBIDDEN';end if;
    if p_revision is null or d.revision<>p_revision then raise exception 'DELIVERY_CONFLICT';end if;
    if p_operation='verificar' then
      if d.estado<>'borrador' or p_report->>'files_checked'<>'true' then raise exception 'DELIVERY_STATE';end if;
      update public.platform_deliveries set estado='listo',check_report=p_report,revision=revision+1,updated_at=now() where id=p_id returning * into result;
    elsif p_operation='activar' then
      if d.estado not in ('listo','archivado','retirado') or d.check_report->>'files_checked'<>'true' then raise exception 'DELIVERY_STATE';end if;
      -- Persist normalized records and original layer metadata without overwriting history.
      for rowdata in select * from jsonb_array_elements(d.manifest->'observaciones') loop
        if rowdata->>'embalse'<>d.embalse or (rowdata->>'fecha')::date<>d.periodo or rowdata->>'version'<>d.version or rowdata->>'tipo_dato'<>d.tipo_dato then raise exception 'DELIVERY_INVALID';end if;
        insert into public.platform_observations(embalse,fecha,variable,valor,unidad,tipo_dato,fuente,calidad,cobertura_pct,version)
        values(d.embalse,d.periodo,rowdata->>'variable',(rowdata->>'valor')::double precision,rowdata->>'unidad',d.tipo_dato,rowdata->>'fuente',rowdata->>'calidad',(rowdata->>'cobertura_pct')::double precision,d.version)
        on conflict(embalse,fecha,variable,version) do nothing;
      end loop;
      for filedata in select * from jsonb_array_elements(d.manifest->'archivos') loop
        if filedata->>'uso'='original' and filedata->>'producto' in ('rgb','ndti','mascara_agua','poligono_agua') then
          insert into public.platform_layers(embalse,fecha,tipo,formato,ruta,epsg,tipo_dato,fuente,calidad,cobertura_pct,version,metadata)
          values(d.embalse,d.periodo,filedata->>'producto',case when filedata->>'producto'='poligono_agua' then 'GeoJSON' else 'COG' end,
            'entregas/'||d.embalse||'/'||d.id::text||'/'||(filedata->>'nombre'),(filedata->>'epsg')::integer,d.tipo_dato,d.manifest->>'fuente',filedata->>'calidad',
            (d.manifest->'observaciones'->0->>'cobertura_pct')::double precision,d.version,
            jsonb_build_object('delivery_id',d.id,'sha256',filedata->>'sha256','bytes',filedata->'bytes','technical_validation',d.check_report))
          on conflict(embalse,fecha,tipo,version) do nothing;
        end if;
      end loop;
      update public.platform_deliveries set estado='archivado',revision=revision+1,updated_at=now() where embalse=d.embalse and periodo=d.periodo and estado='activo' and id<>d.id;
      update public.platform_deliveries set estado='activo',revision=revision+1,updated_at=now() where id=p_id returning * into result;
    elsif p_operation='retirar' then
      if d.estado<>'activo' then raise exception 'DELIVERY_STATE';end if;
      update public.platform_deliveries set estado='retirado',revision=revision+1,updated_at=now() where id=p_id returning * into result;
    else raise exception 'DELIVERY_INVALID';end if;
  end if;
  insert into public.platform_audit(user_id,action,reservoir) values(p_actor,'delivery_'||p_operation||':'||result.id::text,result.embalse);
  return result;
end $$;
revoke all on function public.platform_delivery_change(uuid,uuid,text,integer,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.platform_delivery_change(uuid,uuid,text,integer,jsonb,jsonb) to service_role;
commit;
