-- Política del proyecto (10 dic 2026, reemplaza 20261210120000_solo_amani.sql):
-- Amaní y Betania (publicados por HERMES) pueden asignarse a las cuentas.
-- Aplíquelo una vez en el editor SQL de Supabase. Es idempotente.
-- Para habilitar otro embalse, amplíe la lista aquí y en lib/platform/reservoir-policy.ts.
begin;
insert into public.platform_reservoirs(id,nombre,region,pais)
values ('betania','Betania','Huila','Colombia')
on conflict (id) do nothing;
alter table public.platform_profiles drop constraint if exists platform_profiles_solo_amani;
alter table public.platform_profiles drop constraint if exists platform_profiles_embalses_habilitados;
alter table public.platform_profiles
  add constraint platform_profiles_embalses_habilitados
  check (reservoirs <@ array['amani','betania']::text[]);
-- Los administradores activos reciben Betania para poder asignarla al equipo.
update public.platform_profiles
   set reservoirs=array_append(reservoirs,'betania'), revision=revision+1
 where role='administrador' and active and not ('betania'=any(reservoirs));
commit;
-- Comprobación: select user_id, role, reservoirs from public.platform_profiles;
