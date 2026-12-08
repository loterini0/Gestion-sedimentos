'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {parseDelivery,type Delivery,type DeliveryManifest,type DeliverySummary,packageGaps} from '../../lib/platform/delivery-contract';
const root='/api/v1/admin/entregas';
async function api<T>(path:string,body?:unknown):Promise<T>{
 const r=await fetch(root+path,{method:body===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(120000),...(body===undefined?{}:{body:JSON.stringify(body)})});
 const d=await r.json() as T&{error?:string};if(!r.ok)throw Error(d.error??'No se pudo completar la recepción.');return d;
}
const stateLabel={borrador:'Carga pendiente',listo:'Comprobada · sin habilitar',activo:'Disponible para el equipo',archivado:'Versión anterior',retirado:'Retirada'};
export default function DeliveryAdministrationPanel(){
 const [items,setItems]=useState<DeliverySummary[]>([]),[page,setPage]=useState(0),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState(''),[files,setFiles]=useState<File[]>([]),[prepared,setPrepared]=useState<DeliveryManifest|null>(null),[selected,setSelected]=useState<Delivery|null>(null),[confirmation,setConfirmation]=useState(false);
 const alert=useRef<HTMLParagraphElement>(null),detailTitle=useRef<HTMLHeadingElement>(null);
 const load=useCallback(async()=>{try{setItems((await api<{items:DeliverySummary[]}>('?pagina='+page)).items);}catch(e){setError(e instanceof Error?e.message:'No se pudo cargar la lista.');}},[page]);
 useEffect(()=>{void load();},[load]);useEffect(()=>{if(error)alert.current?.focus();},[error]);
 async function choose(list:FileList|null){
  setError('');setMessage('');setPrepared(null);setFiles([]);if(!list?.length)return;
  try{const all=Array.from(list),manifest=all.find(f=>f.name==='paquete.json');if(!manifest||manifest.size>2_000_000)throw Error('Seleccione paquete.json (hasta 2 MB) y sus archivos, generados con el preparador.');
   const value=parseDelivery(JSON.parse(await manifest.text()));
   if(new Set(all.map(f=>f.name)).size!==all.length||all.length!==value.archivos.length+1)throw Error('Seleccione una sola carpeta preparada, con paquete.json y todos sus archivos.');
   for(const f of value.archivos)if(!all.some(file=>file.name===f.nombre&&file.size===f.bytes))throw Error('Falta el archivo o no coincide el tamaño: '+f.nombre);
   setFiles(all);setPrepared(value);setSelected(null);setConfirmation(false);
  }catch(e){setError(e instanceof Error?e.message:'Paquete no válido.');}
 }
 async function upload(){
  if(!prepared||busy)return;setBusy(true);setError('');
  try{
   for(const descriptor of prepared.archivos){setMessage('Comprobando '+descriptor.nombre+'…');const file=files.find(f=>f.name===descriptor.nombre)!;
    const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');if(digest!==descriptor.sha256)throw Error('El archivo cambió: '+descriptor.nombre+'. Prepare otra vez el paquete.');}
   let d:Delivery;
   try{d=(await api<{delivery:Delivery}>('',prepared)).delivery;}
   catch(e){
    // Resume only an identical immutable draft; a version can never be silently replaced.
    const candidates=(await api<{items:DeliverySummary[]}>('')).items;
    const existing=candidates.find(v=>v.embalse===prepared.embalse.id&&v.periodo===prepared.periodo&&v.version===prepared.version&&v.estado==='borrador');
    if(!existing)throw e;d=(await api<{delivery:Delivery}>('/'+existing.id)).delivery;
    if(JSON.stringify(parseDelivery(d.manifest))!==JSON.stringify(prepared))throw Error('Esa versión contiene otro paquete. Use una versión nueva.');
   }
   setSelected(d);
   for(let i=0;i<prepared.archivos.length;i++){
    const f=prepared.archivos[i];setMessage(`Cargando ${i+1}/${prepared.archivos.length}: ${f.nombre}…`);
    const link=await api<{upload_url:string;already_uploaded?:boolean}>('/'+d.id+'/enlace-carga',{revision:d.revision,key:f.key});
    if(!link.already_uploaded){
     const target=new URL(link.upload_url),expected='/storage/v1/object/upload/sign/sedimentos-originales/entregas/'+d.embalse+'/'+d.id+'/'+f.nombre;
     if(target.protocol!=='https:'||target.pathname!==expected||target.username||target.password)throw Error('El almacenamiento devolvió una ruta no válida.');
     const result=await fetch(target,{method:'PUT',credentials:'omit',signal:AbortSignal.timeout(180000),headers:{'Content-Type':f.mime,'x-upsert':'false','Cache-Control':'max-age=0'},body:files.find(file=>file.name===f.nombre)});
     if(!result.ok)throw Error('No se pudo cargar '+f.nombre+'. Seleccione los mismos archivos y reintente; no se sobrescriben versiones.');
    }
   }
   setMessage('Comprobando los archivos recibidos…');d=(await api<{delivery:Delivery}>('/'+d.id+'/comprobar',{revision:d.revision})).delivery;setSelected(d);setConfirmation(false);setMessage('Carga comprobada. Revise la procedencia y las ausencias antes de habilitarla para el equipo.');await load();requestAnimationFrame(()=>detailTitle.current?.focus());
  }catch(e){setError(e instanceof Error?e.message:'La carga no pudo completarse.');await load();}finally{setBusy(false);}
 }
 async function inspect(id:string){setError('');setBusy(true);try{setSelected((await api<{delivery:Delivery}>('/'+id)).delivery);setConfirmation(false);requestAnimationFrame(()=>detailTitle.current?.focus());}catch(e){setError(e instanceof Error?e.message:'No se pudo abrir.');}finally{setBusy(false);}}
 async function change(operation:'activar'|'retirar'){
  if(!selected||!confirmation||busy)return;setBusy(true);setError('');
  try{setSelected((await api<{delivery:Delivery}>('/'+selected.id+'/'+operation,{revision:selected.revision,confirmar:true})).delivery);setConfirmation(false);setMessage(operation==='activar'?'Versión habilitada para el equipo. La muestra pública no cambia.':'Versión retirada de consulta. Sus archivos e historial se conservan.');await load();}catch(e){setError(e instanceof Error?e.message:'No se pudo cambiar.');}finally{setBusy(false);}
 }
 return <section className="p-admin p-reception" aria-labelledby="reception-title">
  <h2 id="reception-title">Recepción de productos</h2><p>Un paquete por embalse, mes y versión. Cargar archivos y habilitar su consulta son pasos separados.</p>
  <ol className="p-admin-steps"><li><strong>1. Preparar</strong><span>CSV/JSON, GeoJSON y COG con el comando Python del repositorio.</span></li><li><strong>2. Cargar y comprobar</strong><span>Seleccione paquete.json y sus archivos. Los originales permanecen privados.</span></li><li><strong>3. Habilitar para el equipo</strong><span>Revise fuentes, calidad y productos ausentes. No se publica en el catálogo abierto.</span></li></ol>
  {error&&<p ref={alert} tabIndex={-1} role="alert" className="p-error">{error}</p>}<p role="status" className="p-admin-message">{message}</p>
  <div className="p-admin-form"><label>Archivos de la entrega preparada<input aria-label="Archivos de la entrega preparada" type="file" multiple accept=".json,.csv,.geojson,.png,.tif" disabled={busy} onChange={e=>void choose(e.target.files)}/></label>
   <p className="p-admin-help">Hasta 50 MB por COG y 150 MB por paquete. Si se interrumpe, seleccione de nuevo los mismos archivos para reanudar el borrador.</p>
   {prepared&&<p><strong>{prepared.embalse.nombre}</strong> · <code>{prepared.periodo}</code> · <code>{prepared.version}</code> · {prepared.tipo_dato} · {prepared.archivos.length} archivos</p>}
   <button type="button" disabled={!prepared||busy} className="p-primary" onClick={()=>void upload()}>{busy?'Operación en curso…':'Cargar y comprobar paquete'}</button>
  </div>
  <div className="p-admin-list-heading"><h3>Entregas recibidas</h3><button type="button" disabled={busy} onClick={()=>void load()}>Actualizar entregas</button></div>
  {!items.length?<p>No se han recibido entregas en esta página. Los datos de demostración no son entregas de procesamiento.</p>:<div role="region" tabIndex={0} aria-label="Entregas y versiones. Puede desplazar la tabla horizontalmente." className="p-table-wrap"><table><caption className="p-sr-only">Historial de entregas privadas</caption><thead><tr><th scope="col">Embalse / mes</th><th scope="col">Versión</th><th scope="col">Estado</th><th scope="col">Acción</th></tr></thead><tbody>{items.map(d=><tr key={d.id}><td>{d.embalse}<br/><code>{d.periodo}</code></td><td><code>{d.version}</code><br/>{d.tipo_dato}</td><td>{stateLabel[d.estado]}</td><td><button type="button" disabled={busy} onClick={()=>void inspect(d.id)} aria-label={'Revisar entrega '+d.embalse+' '+d.periodo+' '+d.version}>Revisar</button></td></tr>)}</tbody></table></div>}
  <div className="p-admin-pagination"><button type="button" disabled={!page||busy} onClick={()=>setPage(p=>p-1)}>Página anterior de entregas</button><code>{page+1}</code><button type="button" disabled={items.length<20||busy} onClick={()=>setPage(p=>p+1)}>Página siguiente de entregas</button></div>
  {selected&&<article className="p-admin-form"><h3 ref={detailTitle} tabIndex={-1}>Revisión de {selected.manifest.embalse.nombre} · {selected.periodo}</h3>
   <p><code>{selected.version}</code> · {selected.tipo_dato} · {stateLabel[selected.estado]}</p><p>Fuente: {selected.manifest.fuente}. Escenas: <code>{selected.manifest.inventario.numero_escenas}</code>.</p>
   <p>Productos sin vista válida: {packageGaps(selected.manifest).join(', ')||'ninguno'}. Variables recibidas: <code>{selected.manifest.observaciones.length}/5</code>.</p>
   {selected.manifest.informe.advertencias.map((text,i)=><p key={i} className="p-admin-help">{text}</p>)}
   <p className="p-admin-help">La comprobación técnica no calibra turbidez ni certifica la validez científica. Los registros parciales y no válidos conservan el vacío. Habilitar una versión reemplaza la consulta anterior de ese mes y conserva el historial.</p>
   {selected.estado==='borrador'?<p>Complete la carga de todos los archivos antes de habilitar esta versión.</p>:<><label className="p-admin-check"><input type="checkbox" disabled={busy} checked={confirmation} onChange={e=>setConfirmation(e.target.checked)}/>Confirmo el cambio de disponibilidad para las cuentas autorizadas del equipo</label><button type="button" className="p-primary" disabled={!confirmation||busy} onClick={()=>void change(selected.estado==='activo'?'retirar':'activar')}>{selected.estado==='activo'?'Retirar de consulta':'Habilitar para el equipo'}</button></>}
  </article>}
 </section>;
}
