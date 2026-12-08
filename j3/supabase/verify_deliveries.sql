-- Test transaction only. No users or files are created; all synthetic rows roll back.
begin;
do $$
declare actor uuid; one uuid:=gen_random_uuid(); two uuid:=gen_random_uuid(); d public.platform_deliveries;
  m jsonb; v text:='rollback-'||gen_random_uuid()::text; rejected boolean;
begin
  select user_id into actor from public.platform_profiles where active and role='administrador' and 'amani'=any(reservoirs) limit 1;
  if actor is null then raise exception 'Se necesita un administrador autorizado de Amaní para el ensayo';end if;
  if exists(select 1 from public.platform_deliveries where embalse='amani' and periodo='1900-01-01') then raise exception 'El periodo reservado al ensayo ya tiene entregas; no se modifica';end if;
  m=jsonb_build_object('schema_version','1.0','embalse',jsonb_build_object('id','amani'),'periodo','1900-01-01','version',v,'tipo_dato','demo','fuente','Prueba transaccional con rollback',
    'observaciones',jsonb_build_array(jsonb_build_object('embalse','amani','fecha','1900-01-01','variable','area_agua','valor',1,'unidad','km²','tipo_dato','demo','fuente','Prueba con rollback','calidad','valido','cobertura_pct',90,'version',v)),
    'archivos',jsonb_build_array(jsonb_build_object('key','rgb_cog','nombre','rgb_cog.tif','producto','rgb','uso','original','epsg',4326,'calidad','valido','bytes',1,'sha256',repeat('0',64))));
  -- This tests the database state machine, not file validation. The API would
  -- reject this deliberately incomplete synthetic manifest before any upload.
  rejected=false;
  begin perform public.platform_delivery_change(gen_random_uuid(),one,'crear',null,m,null);
  exception when others then if sqlerrm='DELIVERY_FORBIDDEN' then rejected=true;else raise;end if;end;
  if not rejected then raise exception 'Fallo: se permitió un actor sin perfil';end if;
  d=public.platform_delivery_change(actor,one,'crear',null,m,null);
  if d.estado<>'borrador' then raise exception 'Fallo: estado inicial';end if;
  rejected=false;
  begin perform public.platform_delivery_change(actor,one,'activar',d.revision,null,null);
  exception when others then if sqlerrm='DELIVERY_STATE' then rejected=true;else raise;end if;end;
  if not rejected then raise exception 'Fallo: se habilitó sin comprobar';end if;
  d=public.platform_delivery_change(actor,one,'verificar',d.revision,null,'{"files_checked":true,"test_only":"rollback"}');
  rejected=false;
  begin perform public.platform_delivery_change(actor,one,'activar',1,null,null);
  exception when others then if sqlerrm='DELIVERY_CONFLICT' then rejected=true;else raise;end if;end;
  if not rejected then raise exception 'Fallo: revisión antigua aceptada';end if;
  d=public.platform_delivery_change(actor,one,'activar',d.revision,null,null);
  if d.estado<>'activo' or not exists(select 1 from public.platform_observations where embalse='amani' and fecha='1900-01-01' and version=v) then raise exception 'Fallo: persistencia de observaciones';end if;
  m=jsonb_set(m,'{version}',to_jsonb(v||'-2'));
  m=jsonb_set(m,'{observaciones,0,version}',to_jsonb(v||'-2'));
  d=public.platform_delivery_change(actor,two,'crear',null,m,null);
  d=public.platform_delivery_change(actor,two,'verificar',d.revision,null,'{"files_checked":true,"test_only":"rollback"}');
  d=public.platform_delivery_change(actor,two,'activar',d.revision,null,null);
  if (select estado from public.platform_deliveries where id=one)<>'archivado' or (select count(*) from public.platform_deliveries where embalse='amani' and periodo='1900-01-01' and estado='activo')<>1 then raise exception 'Fallo: sustitución atómica de versión';end if;
  if (select count(*) from public.platform_layers where embalse='amani' and fecha='1900-01-01' and version in (v,v||'-2'))<>2 then raise exception 'Fallo: historial de capas';end if;
  d=public.platform_delivery_change(actor,two,'retirar',d.revision,null,null);
  if exists(select 1 from public.platform_deliveries where embalse='amani' and periodo='1900-01-01' and estado='activo') then raise exception 'Fallo: retirar activó otra versión';end if;
end $$;
rollback;
select json_build_object(
  'synthetic_rows_remaining',(select count(*) from public.platform_deliveries where periodo='1900-01-01'),
  'rls',(select relrowsecurity from pg_class where oid='public.platform_deliveries'::regclass),
  'anon_can_execute',has_function_privilege('anon','public.platform_delivery_change(uuid,uuid,text,integer,jsonb,jsonb)','execute'),
  'authenticated_can_execute',has_function_privilege('authenticated','public.platform_delivery_change(uuid,uuid,text,integer,jsonb,jsonb)','execute'),
  'service_can_execute',has_function_privilege('service_role','public.platform_delivery_change(uuid,uuid,text,integer,jsonb,jsonb)','execute')
) as verification;
