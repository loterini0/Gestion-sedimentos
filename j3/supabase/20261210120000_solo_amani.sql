-- Política del proyecto (10 dic 2026): solo el embalse Amaní puede asignarse a las cuentas.
-- Aplíquelo una vez en el editor SQL de Supabase, después de 001_access.sql.
-- 1) Retira de las cuentas existentes cualquier permiso sobre embalses distintos de Amaní.
-- 2) Impide que nuevas asignaciones incluyan otros embalses, aunque se escriba directamente en la tabla.
-- Para habilitar otro embalse, amplíe la lista aquí y en lib/platform/reservoir-policy.ts.
begin;
update public.platform_profiles
   set reservoirs = array(select r from unnest(reservoirs) as r where r = 'amani')
 where not (reservoirs <@ array['amani']::text[]);
alter table public.platform_profiles drop constraint if exists platform_profiles_solo_amani;
alter table public.platform_profiles
  add constraint platform_profiles_solo_amani check (reservoirs <@ array['amani']::text[]);
commit;
-- Comprobación: debe devolver 0 filas.
-- select user_id, reservoirs from public.platform_profiles where not (reservoirs <@ array['amani']::text[]);
