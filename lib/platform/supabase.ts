import { ApiError, type ApiDependencies } from './api.ts';
import type { Principal } from './access.ts';
import { supabaseAdministration } from './supabase-admin.ts';
import { supabaseScience } from './supabase-science.ts';
import { allowed } from './access.ts';

export interface PlatformConfig { SUPABASE_URL?: string; SUPABASE_ANON_KEY?: string; SUPABASE_SERVICE_ROLE_KEY?: string }
export function supabaseAccess(config: PlatformConfig, transport: typeof fetch = fetch): Pick<ApiDependencies,'authenticate'|'login'|'consume'|'audit'|'configured'|'recover'|'resetPassword'|'administration'|'science'> {
  const base=config.SUPABASE_URL?.replace(/\/$/,'');
  const configured=!!(base?.startsWith('https://')&&config.SUPABASE_ANON_KEY&&config.SUPABASE_SERVICE_ROLE_KEY);
  async function call<T=unknown>(path:string, init:RequestInit={}, asUser?:string) {
    if (!configured) throw new ApiError(503,'Acceso no configurado.');
    const key=asUser?config.SUPABASE_ANON_KEY!:config.SUPABASE_SERVICE_ROLE_KEY!;
    const response=await transport(`${base}${path}`,{...init,signal:AbortSignal.timeout(10000),headers:{apikey:key,Authorization:`Bearer ${asUser??key}`,'Content-Type':'application/json',...init.headers}});
    if (!response.ok) throw new ApiError(path.includes('/auth/')?401:503,path.includes('/auth/')?'No se pudo verificar el acceso.':'Servicio de permisos no disponible.');
    const text=await response.text();
    if(!text)return null as T; // PostgREST return=minimal may be an empty 201.
    try{return JSON.parse(text) as T;}catch{throw new ApiError(502,'Respuesta del servicio no válida.');}
  }
  const authenticate=async(request:Request):Promise<Principal>=>{
    const bearer=request.headers.get('authorization');
    const cookie=request.headers.get('cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith('sedimentos_session='))?.slice('sedimentos_session='.length);
    const token=bearer?.startsWith('Bearer ')?bearer.slice(7):cookie;
    if (!token || token.length>8192 || !/^[a-zA-Z0-9._-]+$/.test(token)) throw new ApiError(401,'Inicie sesión para consultar los resultados.');
    const identity=await call<{id?:string;email?:string}>('/auth/v1/user',{},token);
    if (!identity?.id || !/^[0-9a-f-]{36}$/i.test(identity.id)) throw new ApiError(401,'Identidad inválida.');
    const rows=await call<{role:Principal['role'];active:boolean;can_export:boolean;reservoirs:unknown[]}[]>(`/rest/v1/platform_profiles?user_id=eq.${encodeURIComponent(identity.id)}&select=role,active,can_export,reservoirs`);
    const profile=Array.isArray(rows)&&rows.length===1?rows[0]:null;
    if (!profile?.active || !['consulta','investigador','administrador'].includes(profile.role) || !Array.isArray(profile.reservoirs)) throw new ApiError(403,'La cuenta no está autorizada por el proyecto.');
    return {id:identity.id,email:identity.email??'',role:profile.role,active:true,can_export:profile.can_export===true,reservoirs:profile.reservoirs.filter((v:unknown)=>typeof v==='string')};
  };
  return {
    configured,authenticate,administration:supabaseAdministration(config,transport),science:supabaseScience(config,transport),
    recover:async(email)=>{
      if(!configured)throw new ApiError(503,'El servicio de recuperación no está configurado.');
      const response=await transport(`${base}/auth/v1/recover?redirect_to=${encodeURIComponent('https://gesti-n-sedimentos.jloteror.workers.dev/login')}`,{method:'POST',signal:AbortSignal.timeout(10000),headers:{apikey:config.SUPABASE_ANON_KEY!,'Content-Type':'application/json'},body:JSON.stringify({email})});
      if(!response.ok){
        if(response.status===429)throw new ApiError(429,'Se alcanzó el límite de envío. Inténtelo más tarde.');
        throw new ApiError(503,'No se pudo enviar el enlace. El envío de correo del proyecto puede requerir configuración. Contacte a la administración.');
      }
    },
    resetPassword:async(token,password)=>{
      const identity=await call<{id?:string;email?:string}>('/auth/v1/user',{},token);
      if(!identity?.id||!/^[0-9a-f-]{36}$/i.test(identity.id))throw new ApiError(401,'Enlace no válido.');
      const records=await call<{role:Principal['role'];active:boolean;can_export:boolean;reservoirs:string[];activation_pending?:boolean;activation_blocked?:boolean;revision:number}[]>(`/rest/v1/platform_profiles?user_id=eq.${encodeURIComponent(identity.id)}&select=role,active,can_export,reservoirs,activation_pending,activation_blocked,revision`);
      const profile=records.length===1?records[0]:null;
      if(!profile||!Array.isArray(profile.reservoirs)||!profile.reservoirs.length||!['consulta','investigador','administrador'].includes(profile.role)||(!profile.active&&(!profile.activation_pending||profile.activation_blocked)))throw new ApiError(403,'La cuenta no está autorizada por el proyecto.');
      await call('/rest/v1/platform_audit',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({user_id:identity.id,action:'password_reset_attempt',reservoir:''})});
      await call('/auth/v1/user',{method:'PUT',body:JSON.stringify({password})},token);
      if(profile.activation_pending){
        const complete=await transport(`${base}/rest/v1/rpc/platform_complete_activation`,{method:'POST',signal:AbortSignal.timeout(10000),headers:{apikey:config.SUPABASE_SERVICE_ROLE_KEY!,Authorization:`Bearer ${config.SUPABASE_SERVICE_ROLE_KEY!}`,'Content-Type':'application/json'},body:JSON.stringify({p_user:identity.id,p_revision:profile.revision})});
        if(!complete.ok)throw new ApiError(409,'Los permisos de la cuenta cambiaron. Contacte a la administración antes de intentar de nuevo.');
      }
    },
    login:async(email,password)=>{
      const session=await call<{access_token?:string;expires_in?:number}>('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email,password})},config.SUPABASE_ANON_KEY);
      if (typeof session?.access_token!=='string'||typeof session?.expires_in!=='number') throw new ApiError(502,'Respuesta de acceso inválida.');
      // Verify project membership before handing the session to either client.
      await authenticate(new Request('https://local/api/v1/session',{headers:{Authorization:`Bearer ${session.access_token}`}}));
      return {access_token:session.access_token,expires_in:session.expires_in};
    },
    consume:async(key,limit,seconds)=>await call('/rest/v1/rpc/platform_consume_quota',{method:'POST',body:JSON.stringify({p_key:key,p_limit:limit,p_seconds:seconds})})===true,
    audit:async(userId,action,reservoir)=>{await call('/rest/v1/platform_audit',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({user_id:userId,action,reservoir})});},
  };
}
