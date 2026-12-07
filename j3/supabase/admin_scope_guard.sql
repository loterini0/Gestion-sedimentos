-- Recheck previous reservoir grants inside the serialized membership transaction.
begin;
create or replace function public.platform_admin_save_profile(p_actor uuid,p_target uuid,p_email text,p_role text,p_active boolean,p_export boolean,p_reservoirs text[],p_revision integer,p_create boolean,p_blocked boolean)
returns public.platform_profiles language plpgsql security invoker set search_path='' as $$
declare actor public.platform_profiles; previous public.platform_profiles; saved public.platform_profiles;
begin
  -- Serialize membership changes, including competing administrators.
  perform pg_catalog.pg_advisory_xact_lock(744203612);
  select * into actor from public.platform_profiles where user_id=p_actor;
  if not found or not actor.active or actor.role<>'administrador' then raise exception 'ADMIN_FORBIDDEN';end if;
  if p_actor=p_target then raise exception 'ADMIN_SELF';end if;
  if p_create is null or p_role is null or p_role not in ('consulta','investigador','administrador') or p_active is null or p_export is null or p_blocked is null or p_reservoirs is null
     or cardinality(p_reservoirs)<1 or cardinality(p_reservoirs)>50 or not p_reservoirs <@ actor.reservoirs
     or cardinality(p_reservoirs)<>(select count(distinct value) from unnest(p_reservoirs) as picked(value)) or (p_role='consulta' and p_export)
     or exists(select 1 from unnest(p_reservoirs) as picked(value) where not exists(select 1 from public.platform_reservoirs r where r.id=picked.value))
     then raise exception 'ADMIN_INVALID';end if;
  select * into previous from public.platform_profiles where user_id=p_target;
  if p_create then
    if found then raise exception 'ADMIN_EXISTS';end if;
    if p_active or p_blocked or p_email is null or length(p_email)>254 or p_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'ADMIN_INVALID';end if;
    insert into public.platform_profiles(user_id,email,role,active,can_export,reservoirs,activation_pending)
    values(p_target,lower(p_email),p_role,false,p_export,p_reservoirs,true) returning * into saved;
  else
    if not found then raise exception 'ADMIN_MISSING';end if;
    if not previous.reservoirs <@ actor.reservoirs then raise exception 'ADMIN_FORBIDDEN';end if;
    if p_revision is null or p_revision<1 then raise exception 'ADMIN_INVALID';end if;
    if previous.revision<>p_revision then raise exception 'ADMIN_CONFLICT';end if;
    if previous.activation_pending and p_active then raise exception 'ADMIN_PENDING';end if;
    if previous.active and previous.role='administrador' and (not p_active or p_role<>'administrador')
       and (select count(*) from public.platform_profiles where active and role='administrador')<=1 then raise exception 'ADMIN_LAST';end if;
    update public.platform_profiles set role=p_role,active=p_active,can_export=p_export,reservoirs=p_reservoirs,activation_blocked=p_blocked,revision=revision+1 where user_id=p_target returning * into saved;
  end if;
  insert into public.platform_audit(user_id,action,reservoir) values(p_actor,
    'admin_'||case when p_create then 'create_pending' else 'update_profile' end||':'||p_target::text||':'||saved.role||':'||case when saved.active then 'active' else 'inactive' end,
    array_to_string(saved.reservoirs,','));
  return saved;
end $$;
commit;
