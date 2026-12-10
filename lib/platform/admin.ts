import { isEnabledReservoir } from './reservoir-policy.ts';
import type { Principal, Role } from './access.ts';
import { ApiError } from './api.ts';
export interface TeamProfile {user_id:string;email:string|null;role:Role;active:boolean;can_export:boolean;reservoirs:string[];activation_pending:boolean;activation_blocked:boolean;revision:number}
export interface Membership {role:Role;active:boolean;can_export:boolean;reservoirs:string[];revision:number;activation_blocked:boolean}
export interface TeamAdministration {
  list(actor:Principal,page:number):Promise<{items:TeamProfile[];has_more:boolean}>;
  create(actor:Principal,email:string,membership:Membership):Promise<{profile:TeamProfile;activation_link:string}>;
  update(actor:Principal,id:string,membership:Membership):Promise<TeamProfile>;
  link(actor:Principal,id:string):Promise<{activation_link:string}>;
  recovery?(actor:Principal,id:string):Promise<{activation_link:string}>;
}
export const uuid=(value:unknown):value is string=>typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
export function membershipInput(body:Record<string,unknown>,actor:Principal,registered:string[],creating=false):Membership{
  if(!['consulta','investigador','administrador'].includes(String(body.role))||typeof body.active!=='boolean'||typeof body.can_export!=='boolean'||!Array.isArray(body.reservoirs)||body.reservoirs.length<1||body.reservoirs.length>50||body.reservoirs.some(id=>typeof id!=='string'||!isEnabledReservoir(id)||!registered.includes(id)||!actor.reservoirs.includes(id))||new Set(body.reservoirs).size!==body.reservoirs.length||(!creating&&(!Number.isSafeInteger(body.revision)||Number(body.revision)<1)))throw new ApiError(400,'Revise rol, embalses y versión del registro.');
  if(typeof body.activation_blocked!=='boolean'||(creating&&body.activation_blocked))throw new ApiError(400,'Revise el estado de activación.');
  if(body.role==='administrador'&&body.confirm_admin!==true)throw new ApiError(400,'Confirme que desea conceder administración del equipo.');
  if(body.role==='consulta'&&body.can_export)throw new ApiError(400,'Las cuentas de consulta no exportan.');
  if(creating&&body.active)throw new ApiError(400,'Las nuevas cuentas se activan al definir su contraseña.');
  return {role:body.role as Role,active:body.active,can_export:body.can_export,reservoirs:body.reservoirs as string[],revision:creating?0:body.revision as number,activation_blocked:body.activation_blocked};
}
