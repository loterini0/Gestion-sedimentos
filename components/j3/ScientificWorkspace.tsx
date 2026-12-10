'use client';
import {useEffect,useState} from 'react';
import type {DeliverySummary} from '../../lib/platform/delivery-contract';
import type {ScientificView} from '../../lib/platform/scientific-view';
import {RESERVOIR_NAMES} from '../../lib/platform/reservoir-policy';

/**
 * Entregas privadas de procesamiento (procedencia y archivos originales).
 * Las vistas «Resumen de la entrega», «Mapa de la entrega» y «Evolución de entregas» se retiraron:
 * duplicaban los datos HERMES y quedaban vacías mientras no hubiera entregas finalizadas.
 */
const root='/api/v1/procesamiento/';
class RequestError extends Error{constructor(message:string,readonly status:number){super(message);}}
async function get<T>(path:string,signal?:AbortSignal):Promise<T>{
 const r=await fetch(root+path,{credentials:'same-origin',cache:'no-store',signal});
 const d=await r.json().catch(()=>({})) as T&{error?:string};
 if(!r.ok)throw new RequestError(d.error??'Producto no disponible.',r.status);
 return d;
}
const TYPE_LABEL:Record<string,string>={observado:'Observado',simulado:'Simulado',demo:'Demostración'};
const mb=(bytes:number)=>(bytes/1_000_000).toLocaleString('es-CO',{maximumFractionDigits:2})+' MB';

export default function ScientificWorkspace({canExport,preferred}:{canExport:boolean;preferred?:string;view?:string}){
 const [catalog,setCatalog]=useState<{id:string;name:string;region:string}[]>([]);
 const [reservoir,setReservoir]=useState('');
 const [deliveries,setDeliveries]=useState<DeliverySummary[]>([]);
 const [id,setId]=useState('');
 const [data,setData]=useState<ScientificView|null>(null);
 const [error,setError]=useState<{message:string;status:number}|null>(null);
 const [busy,setBusy]=useState(true);
 const [retry,setRetry]=useState(0);
 const [exporting,setExporting]=useState('');
 const fail=(e:unknown)=>{setError({message:e instanceof Error?e.message:'No disponible.',status:e instanceof RequestError?e.status:0});setBusy(false);};

 useEffect(()=>{const c=new AbortController();setError(null);setBusy(true);
  get<{items:typeof catalog}>('embalses',c.signal).then(d=>{if(c.signal.aborted)return;setCatalog(d.items);setReservoir(d.items.find(r=>r.id===preferred)?.id??d.items[0]?.id??'');if(!d.items.length)setBusy(false);}).catch(e=>{if(!c.signal.aborted)fail(e);});
  return()=>c.abort();},[preferred,retry]);
 useEffect(()=>{if(!reservoir)return;const c=new AbortController();setBusy(true);setData(null);setDeliveries([]);setId('');
  get<{items:DeliverySummary[]}>('entregas?embalse='+reservoir,c.signal).then(d=>{if(c.signal.aborted)return;setDeliveries(d.items);setId(d.items[0]?.id??'');if(!d.items.length)setBusy(false);}).catch(e=>{if(!c.signal.aborted)fail(e);});
  return()=>c.abort();},[reservoir,retry]);
 useEffect(()=>{if(!id)return;const c=new AbortController();setBusy(true);setData(null);
  get<ScientificView>('paquete?entrega='+id,c.signal).then(d=>{if(c.signal.aborted)return;if(d.reservoir.id!==reservoir)throw Error('El paquete no corresponde al embalse seleccionado.');setData(d);setBusy(false);}).catch(e=>{if(!c.signal.aborted)fail(e);});
  return()=>c.abort();},[id,reservoir,retry]);

 async function download(key:string){
  setExporting(key);setError(null);
  try{
   const r=await fetch(root+'archivo/'+id+'/'+key,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(120000)});
   if(!r.ok){const d=await r.json().catch(()=>({})) as {error?:string};throw new RequestError(d.error??'No se pudo descargar.',r.status);}
   const blob=await r.blob(),url=URL.createObjectURL(blob),a=document.createElement('a');
   a.href=url;a.download=data?.originals.find(f=>f.key===key)?.nombre??key;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch(e){fail(e);}finally{setExporting('');}
 }

 const unconfigured=error&&(error.status===503||error.status===404);
 const selected=deliveries.find(d=>d.id===id);
 return <section className="pv-deliveries" aria-labelledby="pv-deliveries-title">
  <header className="pv-section-head">
   <div><h3 id="pv-deliveries-title">Entregas privadas del equipo</h3><p>Paquetes recibidos del procesamiento propio: inventario de escenas, comprobación técnica y archivos originales. No se publican en el explorador.</p></div>
   {catalog.length>0&&<div className="pv-controls">
    <label className="ui-field">Embalse<select value={reservoir} onChange={e=>setReservoir(e.target.value)}>{catalog.map(r=><option key={r.id} value={r.id}>{RESERVOIR_NAMES[r.id]??r.name}</option>)}</select></label>
    {deliveries.length>0&&<label className="ui-field">Entrega<select value={id} onChange={e=>setId(e.target.value)}>{deliveries.map(d=><option key={d.id} value={d.id}>{d.periodo.slice(0,7)} · {d.version}</option>)}</select></label>}
   </div>}
  </header>
  {busy&&<div className="pv-grid" aria-busy="true" role="status" aria-label="Cargando entregas"><div className="skeleton skeleton-card"/><div className="skeleton skeleton-card"/></div>}
  {!busy&&unconfigured&&<div className="ui-empty"><strong>La recepción de entregas privadas no está activa en este entorno.</strong><span>Cuando el equipo publique la primera entrega, aquí aparecerán su procedencia y los archivos originales. Mientras tanto, la trazabilidad de los datos HERMES está completa en las secciones anteriores.</span></div>}
  {!busy&&error&&!unconfigured&&<div className="ui-alert" role="alert"><strong>No fue posible consultar las entregas.</strong> {error.message} <button type="button" className="ui-link" onClick={()=>setRetry(v=>v+1)}>Reintentar</button></div>}
  {!busy&&!error&&!catalog.length&&<div className="ui-empty"><strong>Su cuenta no tiene embalses con entregas privadas.</strong><span>Solicite acceso a la administración del proyecto.</span></div>}
  {!busy&&!error&&catalog.length>0&&!deliveries.length&&<div className="ui-empty"><strong>Aún no hay entregas finalizadas para {RESERVOIR_NAMES[reservoir]??reservoir}.</strong><span>Las entregas aparecen aquí cuando la administración las finaliza y las activa.</span></div>}
  {!busy&&data&&selected&&<div className="pv-grid">
   <article className="ui-card">
    <h4>Procedencia de la entrega {selected.tipo_dato!=='observado'&&<span className="ui-badge ui-badge-demo">{TYPE_LABEL[selected.tipo_dato]??selected.tipo_dato}</span>}</h4>
    <dl className="ui-dl">
     <div><dt>Embalse y periodo</dt><dd>{data.reservoir.name} · <time dateTime={data.periodo}>{data.periodo.slice(0,7)}</time></dd></div>
     <div><dt>Fuente</dt><dd>{data.source}</dd></div>
     <div><dt>Versión del modelo</dt><dd><code>{data.version}</code> · revisión {selected.revision}</dd></div>
     <div><dt>Recibida</dt><dd><time dateTime={selected.created_at}>{new Date(selected.created_at).toLocaleString('es-CO',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Bogota'})}</time></dd></div>
     <div><dt>Inventario</dt><dd>{data.inventory.numero_escenas} escenas · {data.inventory.fuente}</dd></div>
     <div><dt>Comprobación técnica</dt><dd>{data.report.preparador}. No constituye calibración ni validación científica.</dd></div>
    </dl>
    {data.inventory.escenas.length>0&&<details className="ui-details"><summary>Escenas inventariadas ({data.inventory.escenas.length})</summary><ul className="ui-mono-list">{data.inventory.escenas.map(s=><li key={s.id}><code>{s.id}</code>{s.fecha&&' · '+s.fecha}</li>)}</ul></details>}
    {data.report.advertencias.map((text,i)=><p className="ui-note" key={i}>{text}</p>)}
   </article>
   <article className="ui-card">
    <h4>Archivos originales</h4>
    <p className="ui-fine">Permanecen privados. Cada descarga consume la cuota diaria de exportación de su cuenta.</p>
    <ul className="pv-files">{data.originals.map(f=><li key={f.key}><span><code>{f.nombre}</code><small>{mb(f.bytes)} · {f.calidad.replace('_',' ')}</small></span><button type="button" className="ui-button" disabled={!canExport||!!exporting} onClick={()=>void download(f.key)}>{exporting===f.key?'Descargando…':'Descargar'}</button></li>)}</ul>
    {!canExport&&<p className="ui-note">Su rol permite consultar, pero no descargar originales.</p>}
   </article>
  </div>}
 </section>;
}
