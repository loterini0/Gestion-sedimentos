-- Transactional verification: all fixture writes are rolled back.
begin;
do $$
declare t text;
begin
  foreach t in array array['platform_profiles','platform_quotas','platform_audit','platform_reservoirs','platform_observations','platform_layers'] loop
    if not (select relrowsecurity from pg_class where oid=('public.'||t)::regclass) then
      raise exception 'RLS missing: %',t;
    end if;
    if has_table_privilege('anon','public.'||t,'SELECT') or has_table_privilege('authenticated','public.'||t,'SELECT')
       or has_table_privilege('authenticated','public.'||t,'INSERT') or has_table_privilege('anon','public.'||t,'INSERT') then
      raise exception 'Unexpected client grant: %',t;
    end if;
  end loop;
  if (select public from storage.buckets where id='sedimentos-originales') is distinct from false then
    raise exception 'Bucket must exist and remain private';
  end if;
  if has_function_privilege('anon','public.platform_consume_quota(text,integer,integer)','EXECUTE')
     or has_function_privilege('authenticated','public.platform_consume_quota(text,integer,integer)','EXECUTE') then
    raise exception 'Quota function must be server-only';
  end if;
  insert into public.platform_observations(embalse,fecha,variable,valor,unidad,tipo_dato,fuente,calidad,cobertura_pct,version)
    values('amani','2026-01-01','ndti_mediana',0,'adimensional','demo','transactional-test','valido',100,'transactional-test');
  begin
    insert into public.platform_observations(embalse,fecha,variable,valor,unidad,tipo_dato,fuente,calidad,cobertura_pct,version)
      values('amani','2026-02-01','ndti_mediana',1.5018,'adimensional','demo','test','valido',100,'transactional-test');
    raise exception 'Out-of-range NDTI was accepted';
  exception when check_violation then null; end;
  begin
    insert into public.platform_observations(embalse,fecha,variable,valor,unidad,tipo_dato,fuente,calidad,cobertura_pct,version)
      values('amani','2026-02-01','ndti_mediana','NaN'::float8,'adimensional','demo','test','valido',100,'transactional-test');
    raise exception 'NaN was accepted';
  exception when check_violation then null; end;
  begin
    insert into public.platform_observations(embalse,fecha,variable,valor,unidad,tipo_dato,fuente,calidad,cobertura_pct,version)
      values('amani','2026-02-01','ndti_mediana',0.3,'mg/L','demo','test','valido',100,'transactional-test');
    raise exception 'False sediment units were accepted';
  exception when check_violation then null; end;
  begin
    insert into public.platform_observations(embalse,fecha,variable,valor,unidad,tipo_dato,fuente,calidad,cobertura_pct,version)
      values('amani','2026-02-01','ndti_mediana',0.3,'adimensional','demo','test','valido',101,'transactional-test');
    raise exception 'Invalid coverage was accepted';
  exception when check_violation then null; end;
  begin
    insert into public.platform_observations(embalse,fecha,variable,valor,unidad,tipo_dato,fuente,calidad,cobertura_pct,version)
      values('amani','2026-02-01','ndti_mediana',null,'adimensional','demo','test','valido',100,'transactional-test');
    raise exception 'Valid observation without a value was accepted';
  exception when check_violation then null; end;
  begin
    insert into public.platform_observations(embalse,fecha,variable,valor,unidad,tipo_dato,fuente,calidad,cobertura_pct,version)
      values('amani','2026-01-01','ndti_mediana',0,'adimensional','demo','test','valido',100,'transactional-test');
    raise exception 'Duplicate was accepted';
  exception when unique_violation then null; end;
  begin
    insert into public.platform_layers(embalse,fecha,tipo,formato,ruta,epsg,tipo_dato,fuente,calidad,cobertura_pct,version)
      values('amani','2026-01-01','poligono_agua','GeoJSON','test/water.geojson',3857,'demo','test','valido',100,'transactional-test');
    raise exception 'GeoJSON outside EPSG:4326 was accepted';
  exception when check_violation then null; end;
end $$;
set local role service_role;
do $$
begin
  if not public.platform_consume_quota('transactional-test',2,60) then raise exception 'First request denied'; end if;
  if not public.platform_consume_quota('transactional-test',2,60) then raise exception 'Second request denied'; end if;
  if public.platform_consume_quota('transactional-test',2,60) then raise exception 'Quota overflow accepted'; end if;
end $$;
rollback;
select 'passed' as transactional_checks,
       (select count(*) from public.platform_observations where version='transactional-test') as persisted_test_observations,
       (select count(*) from public.platform_quotas where key='transactional-test') as persisted_test_quotas;
