import { ApiError } from './api.ts';
import type { Principal } from './access.ts';
import { uuid, type TeamAdministration, type TeamProfile, type Membership } from './admin.ts';
import type { PlatformConfig } from './supabase.ts';
const RETURN_URL='https://gesti-n-sedimentos.jloteror.workers.dev/login';
const columns='user_id,email,role,active,can_export,reservoirs,activation_pending,activation_blocked,revision';
export function supabaseAdministration(config:PlatformConfig,transport:typeof fetch=fetch):TeamAdministration{
  const base=config.SUPABASE_URL?.replace(/\/$/,'');
  async function call<T>(path:string,method='GET',body?:unknown):Promise<T>{
    if(!base?.startsWith('https://')||!config.SUPABASE_SERVICE_ROLE_KEY)throw new ApiError(503,'Administración no configurada.');
    const response=await transport(base+path,{method,signal:AbortSignal.timeout(10000),headers:{apikey:config.SUPABASE_SERVICE_ROLE_KEY,Authorization:`Bearer ${config.SUPABASE_SERVICE_ROLE_KEY}`,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
    const data=await response.json().catch(()=>null);
    if(!response.ok){
      const error=data as {message?:string;msg?:string;code?:string}|null;
      const msg=String(error?.message??error?.msg??'');
      if(msg.includes('ADMIN_FORBIDDEN'))throw new ApiError(403,'Su cuenta ya no tiene permiso de administración.');
      if(msg.includes('ADMIN_CONFLICT'))throw new ApiError(409,'El registro cambió. Actualice la lista antes de guardar.');
      if(msg.includes('ADMIN_SELF'))throw new ApiError(409,'No puede modificar su propia cuenta desde este panel.');
      if(msg.includes('ADMIN_LAST'))throw new ApiError(409,'Debe conservar al menos un administrador activo.');
      if(msg.includes('ADMIN_PENDING'))throw new ApiError(409,'La persona debe definir primero su contraseña.');
      if(msg.includes('ADMIN_MISSING'))throw new ApiError(404,'La cuenta no pertenece al equipo.');
      if(msg.includes('ADMIN_EXISTS')||error?.code==='23505'||response.status===422)throw new ApiError(409,'Ya existe una cuenta con ese correo. Revise la lista del equipo.');
      if(msg.includes('ADMIN_INVALID'))throw new ApiError(400,'Los permisos solicitados no son válidos.');
      throw new ApiError(503,'No se pudo completar la administración. Actualice la lista e intente de nuevo.');
    }
    return data as T;
  }
  async function profile(id:string){
    const rows=await call<TeamProfile[]>(`/rest/v1/platform_profiles?user_id=eq.${id}&select=${columns}`);
    if(rows.length!==1)throw new ApiError(404,'La cuenta no pertenece al equipo.');return rows[0];
  }
  async function generated(email:string,type:'invite'|'recovery'){
    const data=await call<{id:string;email:string;action_link:string;verification_type:string}>(`/auth/v1/admin/generate_link?redirect_to=${encodeURIComponent(RETURN_URL)}`,'POST',{type,email});
    if(!uuid(data.id)||data.email?.toLowerCase()!==email||data.verification_type!==type)throw new ApiError(502,'El proveedor no devolvió una invitación válida.');
    let url:URL;try{url=new URL(data.action_link);}catch{throw new ApiError(502,'El enlace de activación no es válido.');}
    if(url.origin!==new URL(base!).origin||url.pathname!=='/auth/v1/verify'||url.searchParams.get('type')!==type||url.searchParams.get('redirect_to')!==RETURN_URL||url.username||url.password)throw new ApiError(502,'El enlace de activación no es válido.');
    return {id:data.id,link:url.href};
  }
  async function save(actor:Principal,id:string,email:string|null,value:Membership,creating:boolean){
    const data=await call<TeamProfile|TeamProfile[]>('/rest/v1/rpc/platform_admin_save_profile','POST',{p_actor:actor.id,p_target:id,p_email:email,p_role:value.role,p_active:value.active,p_export:value.can_export,p_reservoirs:value.reservoirs,p_revision:value.revision,p_create:creating,p_blocked:value.activation_blocked});
    const result=Array.isArray(data)?data[0]:data;if(!result||result.user_id!==id)throw new ApiError(503,'No se pudo confirmar el cambio. Actualice la lista.');return result;
  }
  return {
    list:async(actor,page)=>{
      const rows=await call<TeamProfile[]>(`/rest/v1/platform_profiles?select=${columns}&order=email.asc.nullslast,user_id.asc&limit=21&offset=${page*20}`);
      // Never return records whose grants the actor cannot administer.
      return {items:rows.slice(0,20).filter(p=>p.user_id===actor.id||p.reservoirs.every(r=>actor.reservoirs.includes(r))),has_more:rows.length>20};
    },
    create:async(actor,email,value)=>{
      const exists=await call<{user_id:string}[]>(`/rest/v1/platform_profiles?email=eq.${encodeURIComponent(email)}&select=user_id&limit=1`);
      if(exists.length)throw new ApiError(409,'Ya existe una cuenta con ese correo. Revise la lista del equipo.');
      let invitation:{id:string;link:string};
      try{invitation=await generated(email,'invite');}
      catch(error){
        // Recover a previously prepared Auth identity after a failed membership
        // write. This never resets a password or sends an email on its own.
        if(!(error instanceof ApiError)||error.status!==409)throw error;
        invitation=await generated(email,'recovery');
      }
      // Until this RPC succeeds no project membership exists; the app fails closed.
      const created=await save(actor,invitation.id,email,value,true);
      return {profile:created,activation_link:invitation.link};
    },
    update:async(actor,id,value)=>{
      const previous=await profile(id);
      if(!previous.reservoirs.every(r=>actor.reservoirs.includes(r)))throw new ApiError(403,'No tiene permiso sobre los embalses de esta cuenta.');
      return save(actor,id,previous.email,value,false);
    },
    recovery:async(actor,id)=>{
      const target=await profile(id);
      if(!target.active||target.activation_pending||target.activation_blocked||!target.email||!target.reservoirs.length||!target.reservoirs.every(r=>actor.reservoirs.includes(r)))throw new ApiError(409,'La recuperación administrada requiere una cuenta activa dentro de sus embalses.');
      const invitation=await generated(target.email,'recovery');
      if(invitation.id!==id)throw new ApiError(502,'El enlace no corresponde a la cuenta.');
      await call('/rest/v1/platform_audit','POST',{user_id:actor.id,action:'admin_recovery_link:'+id,reservoir:target.reservoirs.join(',')});
      return{activation_link:invitation.link};
    },
    link:async(actor,id)=>{
      const target=await profile(id);
      if(!target.activation_pending||target.activation_blocked||target.active||!target.email||!target.reservoirs.length||!target.reservoirs.every(r=>actor.reservoirs.includes(r)))throw new ApiError(409,'Solo puede generar enlaces para altas pendientes y habilitadas.');
      // A recovery link also works when an invite has already confirmed the email.
      const invitation=await generated(target.email,'recovery');
      if(invitation.id!==id)throw new ApiError(502,'La invitación no corresponde a la cuenta.');
      await call('/rest/v1/platform_audit','POST',{user_id:actor.id,action:'admin_activation_link:'+id,reservoir:target.reservoirs.join(',')});
      return {activation_link:invitation.link};
    },
  };
}
