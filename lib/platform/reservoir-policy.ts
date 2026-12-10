/**
 * Embalses habilitados en la plataforma. Amaní y Betania (publicados por HERMES) se ofrecen
 * en el explorador público, en el espacio del equipo y en la asignación de permisos.
 * Para habilitar otro embalse, añádalo aquí y en la restricción SQL equivalente
 * (j3/supabase/20261210180000_amani_betania.sql).
 */
export const ENABLED_RESERVOIRS=['amani','betania'] as const;
export type EnabledReservoir=typeof ENABLED_RESERVOIRS[number];
export const RESERVOIR_NAMES:Record<string,string>={amani:'Embalse Amaní (Central Miel I)',betania:'Embalse de Betania'};
export const RESERVOIR_SHORT_NAMES:Record<string,string>={amani:'Amaní',betania:'Betania'};
export const isEnabledReservoir=(id:unknown):id is EnabledReservoir=>typeof id==='string'&&(ENABLED_RESERVOIRS as readonly string[]).includes(id);
/** Conserva solo los embalses habilitados, sin alterar el orden recibido. */
export const onlyEnabled=<T extends {id:string}>(items:readonly T[]):T[]=>items.filter(item=>isEnabledReservoir(item.id));
