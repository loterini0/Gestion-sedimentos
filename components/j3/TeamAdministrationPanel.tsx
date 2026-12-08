'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { TeamProfile } from '../../lib/platform/admin';
import type { Role } from '../../lib/platform/access';
type Catalog={id:string;name:string}[];
interface TeamList {items:TeamProfile[];has_more:boolean;actor_id:string;reservoirs:Catalog}
interface Draft {email:string;role:Role;active:boolean;can_export:boolean;reservoirs:string[];activation_blocked:boolean;confirm_admin:boolean}
const empty=():Draft=>({email:'',role:'consulta',active:false,can_export:false,reservoirs:[],activation_blocked:false,confirm_admin:false});
async function request<T>(path:string,method='GET',body?:unknown):Promise<T>{
  const response=await fetch('/api/v1/admin/usuarios'+path,{method,credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(20000),headers:{'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
  const data=await response.json() as T&{error?:string};
  if(!response.ok)throw Error(data.error??'No se pudo completar la operación.');return data;
}
export default function TeamAdministrationPanel(){
  const [data,setData]=useState<TeamList|null>(null),[page,setPage]=useState(0),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false);
  const [error,setError]=useState(''),[message,setMessage]=useState(''),[link,setLink]=useState(''),[linkEmail,setLinkEmail]=useState('');
  const [recovering,setRecovering]=useState<TeamProfile|null>(null),[recoveryConfirmed,setRecoveryConfirmed]=useState(false),[recoveryLink,setRecoveryLink]=useState(false);
  const [editing,setEditing]=useState<TeamProfile|null>(null),[opened,setOpened]=useState(false),[draft,setDraft]=useState<Draft>(empty);
  const title=useRef<HTMLHeadingElement>(null),alert=useRef<HTMLParagraphElement>(null),activation=useRef<HTMLTextAreaElement>(null),listTitle=useRef<HTMLHeadingElement>(null),recoveryTitle=useRef<HTMLHeadingElement>(null);
  const load=useCallback(async()=>{setLoading(true);try{setData(await request<TeamList>('?pagina='+page));}catch(e){setError(e instanceof Error?e.message:'Servicio no disponible.');}finally{setLoading(false);}},[page]);
  useEffect(()=>{void load();},[load]);
  useEffect(()=>{if(error)alert.current?.focus();},[error]);
  useEffect(()=>{if(link)activation.current?.focus();},[link]);
  useEffect(()=>{if(recovering)requestAnimationFrame(()=>{recoveryTitle.current?.focus();recoveryTitle.current?.scrollIntoView({block:'nearest'});});},[recovering]);
  function open(profile:TeamProfile|null){
    setError('');setMessage('');setLink('');setRecoveryLink(false);setRecovering(null);setEditing(profile);setDraft(profile?{email:profile.email??'',role:profile.role,active:profile.active,can_export:profile.can_export,reservoirs:profile.reservoirs,activation_blocked:profile.activation_blocked,confirm_admin:false}:empty());setOpened(true);
    requestAnimationFrame(()=>{title.current?.focus();title.current?.scrollIntoView({block:'nearest'});});
  }
  function grants(id:string,checked:boolean){setDraft(d=>({...d,reservoirs:checked?[...d.reservoirs,id]:d.reservoirs.filter(v=>v!==id)}));}
  async function save(event:React.FormEvent){
    event.preventDefault();if(busy)return;setError('');setMessage('');
    if(!draft.reservoirs.length){setError('Seleccione al menos un embalse.');return;}
    setBusy(true);
    try{
      const payload={...draft,active:editing&&!editing.activation_pending?draft.active:false,can_export:draft.role==='investigador'&&draft.can_export,revision:editing?.revision??0};
      if(editing){await request('/'+editing.user_id,'PATCH',payload);setMessage('Permisos actualizados. Se aplican en la siguiente consulta, también en Android.');}
      else{const result=await request<{activation_link:string}>('','POST',payload);setLink(result.activation_link);setLinkEmail(draft.email);setMessage('Cuenta creada. Copie el enlace y compártalo únicamente con su titular.');}
      setOpened(false);setEditing(null);await load();if(editing)listTitle.current?.focus();
    }catch(e){setError(e instanceof Error?e.message:'No se pudo guardar. Actualice la lista.');}
    finally{setBusy(false);}
  }
  async function newLink(profile:TeamProfile){
    if(busy)return;setError('');setMessage('');setLink('');setRecovering(null);setOpened(false);setRecoveryLink(false);setBusy(true);
    try{const result=await request<{activation_link:string}>('/'+profile.user_id+'/enlace','POST',{});setLink(result.activation_link);setLinkEmail(profile.email??'');setMessage('Nuevo enlace preparado. Compártalo únicamente con el titular de la cuenta.');}
    catch(e){setError(e instanceof Error?e.message:'No se pudo generar el enlace.');}finally{setBusy(false);}
  }
  async function prepareRecovery(){
    if(!recovering||!recoveryConfirmed||busy)return;setBusy(true);setError('');setLink('');
    try{const result=await request<{activation_link:string}>('/'+recovering.user_id+'/recuperacion','POST',{confirmar:true});setRecoveryLink(true);setLink(result.activation_link);setLinkEmail(recovering.email??'');setRecovering(null);setRecoveryConfirmed(false);setMessage('Enlace de recuperación preparado. Compártalo únicamente con el titular. La contraseña aún no ha cambiado.');}
    catch(e){setError(e instanceof Error?e.message:'No se pudo preparar la recuperación.');}finally{setBusy(false);}
  }
  async function copy(){try{await navigator.clipboard.writeText(link);setMessage('Enlace copiado. No lo publique ni lo envíe a otras personas.');}catch{setMessage('Seleccione el enlace y cópielo manualmente.');}}
  return <section className="p-admin" aria-labelledby="team-admin-title">
    <div className="p-admin-heading"><div><h2 id="team-admin-title">Administración del equipo</h2><p>Alta de cuentas y permisos. Sin registro público y sin contraseñas compartidas.</p></div><button type="button" className="p-primary" onClick={()=>open(null)} disabled={busy||loading}>Crear usuario</button></div>
    <ol className="p-admin-steps"><li><strong>1. Crear cuenta</strong><span>Correo, rol y embalses.</span></li><li><strong>2. Compartir enlace</strong><span>Solo con la persona autorizada.</span></li><li><strong>3. Definir contraseña</strong><span>La persona activa su cuenta y entra en web o Android.</span></li></ol>
    {error&&<p ref={alert} role="alert" tabIndex={-1} className="p-error">{error}</p>}
    <p className="p-admin-message" role="status" aria-live="polite">{message}</p>
    {link&&<section className="p-admin-link" aria-label="Enlace de activación"><h3>Enlace {recoveryLink?'de recuperación ':''}para {linkEmail}</h3><p>Es personal, de un solo uso y puede vencer. No se envió ningún correo automático. Si caduca, prepare otro enlace desde la lista de usuarios.</p><label htmlFor="activation-link">Enlace para copiar</label><textarea ref={activation} id="activation-link" readOnly value={link} rows={3} autoComplete="off" spellCheck={false}/><div><button type="button" onClick={copy}>{recoveryLink?'Copiar enlace de recuperación':'Copiar enlace de activación'}</button><button type="button" onClick={()=>setLink('')}>Ocultar enlace</button></div></section>}
    {recovering&&<section className="p-admin-form" aria-label="Confirmar recuperación de acceso"><h3 ref={recoveryTitle} tabIndex={-1}>Recuperar acceso de {recovering.email}</h3><p>La persona elegirá una contraseña nueva. Este enlace da control sobre su acceso: compártalo solo con su titular. No se enviará un correo automático.</p><label className="p-admin-check"><input type="checkbox" disabled={busy} checked={recoveryConfirmed} onChange={e=>setRecoveryConfirmed(e.target.checked)}/>Confirmo que debo preparar la recuperación para esta persona</label><button type="button" disabled={!recoveryConfirmed||busy} onClick={()=>void prepareRecovery()}>Preparar enlace de recuperación</button><button type="button" disabled={busy} onClick={()=>setRecovering(null)}>Cancelar recuperación</button></section>}
    {opened&&<form className="p-admin-form" onSubmit={save}>
      <h3 ref={title} tabIndex={-1}>{editing?'Editar permisos':'Nueva cuenta del equipo'}</h3>
      <div className="p-admin-fields"><label>Correo del usuario<input type="email" autoComplete="off" inputMode="email" required maxLength={254} disabled={!!editing||busy} value={draft.email} onChange={e=>setDraft({...draft,email:e.target.value})}/></label><label>Rol<select aria-label="Rol" value={draft.role} disabled={busy} onChange={e=>setDraft({...draft,role:e.target.value as Role,can_export:false,confirm_admin:false})}><option value="consulta">Consulta</option><option value="investigador">Investigador</option><option value="administrador">Administrador</option></select></label></div>
      <p className="p-admin-help">Consulta visualiza. Investigador puede exportar si usted lo permite. Administrador gestiona usuarios y tiene permiso de exportación.</p>
      <fieldset disabled={busy}><legend>Embalses autorizados</legend><div className="p-admin-checks">{data?.reservoirs.map(r=><label key={r.id}><input type="checkbox" checked={draft.reservoirs.includes(r.id)} onChange={e=>grants(r.id,e.target.checked)}/>{r.name}</label>)}</div></fieldset>
      {draft.role==='investigador'&&<label className="p-admin-check"><input type="checkbox" checked={draft.can_export} disabled={busy} onChange={e=>setDraft({...draft,can_export:e.target.checked})}/>Permitir descarga CSV con cuota diaria</label>}
      {draft.role==='administrador'&&<label className="p-admin-check"><input type="checkbox" required checked={draft.confirm_admin} disabled={busy} onChange={e=>setDraft({...draft,confirm_admin:e.target.checked})}/>Confirmo que esta persona podrá administrar las cuentas del equipo</label>}
      {editing&&(editing.activation_pending?<label className="p-admin-check"><input type="checkbox" checked={!draft.activation_blocked} disabled={busy} onChange={e=>setDraft({...draft,activation_blocked:!e.target.checked})}/>Permitir que esta persona active su cuenta con el enlace</label>:<label className="p-admin-check"><input type="checkbox" checked={draft.active} disabled={busy} onChange={e=>setDraft({...draft,active:e.target.checked})}/>Cuenta activa</label>)}
      {!editing&&<p className="p-admin-help">La cuenta quedará pendiente hasta que la persona defina su contraseña. No necesita escribir ni conocer esa contraseña.</p>}
      <div className="p-admin-form-actions"><button type="submit" className="p-primary" disabled={busy}>{busy?'Guardando…':editing?'Guardar permisos':'Crear cuenta y obtener enlace'}</button><button type="button" disabled={busy} onClick={()=>setOpened(false)}>Cancelar</button></div>
    </form>}
    <div className="p-admin-list-heading"><h3 ref={listTitle} tabIndex={-1}>Usuarios del proyecto</h3><button type="button" onClick={()=>{setError('');void load();}} disabled={loading||busy}>Actualizar lista</button></div>
    {loading?<p role="status">Cargando usuarios…</p>:<>
      <div className="p-table-wrap" tabIndex={0} role="region" aria-label="Usuarios y permisos del equipo"><table><caption className="p-sr-only">Cuentas del proyecto, estado, rol, embalses y acciones autorizadas.</caption><thead><tr><th scope="col">Correo</th><th scope="col">Estado</th><th scope="col">Rol</th><th scope="col">Embalses</th><th scope="col">Acciones</th></tr></thead><tbody>{data?.items.map(p=><tr key={p.user_id}><td>{p.email??'Correo no disponible'}{p.user_id===data.actor_id&&<small className="p-admin-help">Su cuenta · protegida</small>}</td><td><span className={'p-quality p-quality-'+(p.active?'valido':p.activation_pending&&!p.activation_blocked?'parcial':'no_valido')}>{p.active?'Activa':p.activation_pending?p.activation_blocked?'Activación bloqueada':'Pendiente de activación':'Inactiva'}</span></td><td>{p.role}<small className="p-admin-help">{p.role==='administrador'||p.role==='investigador'&&p.can_export?'CSV autorizado':'Solo consulta'}</small></td><td>{p.reservoirs.map(id=>data.reservoirs.find(r=>r.id===id)?.name??id).join(', ')}</td><td><div className="p-admin-row-actions"><button type="button" disabled={busy||p.user_id===data.actor_id} onClick={()=>open(p)} aria-label={'Editar permisos de '+p.email}>Editar permisos</button>{p.active&&!p.activation_pending&&p.user_id!==data.actor_id&&<button type="button" disabled={busy} onClick={()=>{setRecovering(p);setRecoveryConfirmed(false);setOpened(false);setLink('');setError('');}} aria-label={'Recuperar acceso de '+p.email}>Recuperar acceso</button>}{p.activation_pending&&!p.activation_blocked&&<button type="button" disabled={busy} onClick={()=>newLink(p)} aria-label={'Generar nuevo enlace para '+p.email}>Nuevo enlace</button>}</div></td></tr>)}</tbody></table></div>
      {!data?.items.length&&<p>No hay cuentas en esta página.</p>}
      <div className="p-admin-pagination"><button type="button" disabled={page===0||busy} onClick={()=>{setLink('');setPage(p=>p-1);}}>Anterior</button><span>Página <code>{page+1}</code></span><button type="button" disabled={!data?.has_more||busy} onClick={()=>{setLink('');setPage(p=>p+1);}}>Siguiente</button></div>
    </>}
    <p className="p-admin-help">Desactivar una cuenta bloquea sus siguientes consultas, aunque conserve una sesión abierta. Los cambios quedan registrados. Su propia cuenta no se modifica aquí para evitar perder el acceso.</p>
  </section>;
}
