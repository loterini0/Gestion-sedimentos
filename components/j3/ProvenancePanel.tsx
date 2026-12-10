'use client';
import {lazy,Suspense,useEffect,useMemo,useState} from 'react';
import {Database,Download,FileJson,FileSpreadsheet,GitBranch,ShieldCheck,Workflow} from 'lucide-react';
import {RESERVOIR_NAMES} from '../../lib/platform/reservoir-policy';
const ScientificWorkspace=lazy(()=>import('./ScientificWorkspace'));

/**
 * «Procedencia y archivos»: trazabilidad completa de los datos que ve el equipo.
 * 1. Fuente y procedencia: de Sentinel-2 a la plataforma, con versiones y fechas.
 * 2. Modelos y versiones: fórmula, referencia y versión de cada variable; clasificador y métodos.
 * 3. Descargas: series y contornos (requiere permiso de exportación).
 * 4. Entregas privadas: paquetes propios del equipo y sus archivos originales.
 */
const API='/api/public/v1/hermes/';
interface Row{fecha:string;variable:string;valor:number|null;unidad?:string;tipo_dato?:string;fuente?:string;calidad?:string;cobertura_pct?:number|null;n_escenas?:number|null;version?:string;nota?:string|null}
interface VariableInfo{id:string;nombre?:string;grupo?:string;unidad?:string;tipo_dato?:string;formula?:string;referencia?:string;estado?:string}
interface Method{nombre?:string;formula?:string;referencia?:string;nota?:string;umbral_atencion?:number;umbral_alerta?:number}
interface Classifier{modelo?:string;metodo_version?:string;entrenado_utc?:string;estado?:string;criterio?:string;exactitud_global?:number;kappa?:number;iou_rf_ndwi_mediana?:number;n_entrenamiento?:number;n_prueba?:number;validacion?:string;limitacion?:string;variables?:string[];importancia_relativa?:Record<string,number>;meses_entrenamiento?:string[]}
interface Data{
 estado:{version_api?:string;version_procesamiento?:string;generado_utc?:string;origen?:string;frecuencia?:string};
 catalogo:{version_api?:string;variables?:VariableInfo[];valores_calidad?:Record<string,string>;valores_tipo_dato?:Record<string,string>};
 resumen:{generado_utc?:string;embalse?:{nombre?:string;region?:string}};
 mensual:Row[];clasificador:Classifier|null;alertas:Method|null;pronostico:Method|null;
}
const TYPE:Record<string,string>={observado:'Observado',estimado_no_calibrado:'Estimado, sin calibrar',auxiliar:'Auxiliar',modelo:'Modelo',simulado:'Simulado',demostracion:'Demostración',demo:'Demostración'};
const DEMO_TYPES=new Set(['demostracion','demo','simulado']);
const stamp=(s?:string)=>{if(!s)return '—';const d=new Date(s);return isNaN(d.getTime())?s:d.toLocaleString('es-CO',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Bogota'});};
const pct=(v?:number)=>v==null?'—':(v*100).toLocaleString('es-CO',{maximumFractionDigits:2})+' %';
async function get<T>(path:string,signal:AbortSignal):Promise<T>{const r=await fetch(API+path,{signal,credentials:'same-origin'});if(!r.ok)throw Error('HTTP '+r.status);return await r.json() as T;}
function save(name:string,body:string,type:string){const url=URL.createObjectURL(new Blob([body],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function csv(rows:Row[],cols:(keyof Row)[]){const cell=(v:unknown)=>{const t=v==null?'':String(v);return /[",\n;]/.test(t)?'"'+t.replaceAll('"','""')+'"':t;};return '\ufeff'+[cols.join(','),...rows.map(r=>cols.map(c=>cell(r[c])).join(','))].join('\n');}
const SECTIONS=[{id:'fuente',label:'Fuente y procedencia',icon:Workflow},{id:'modelos',label:'Modelos y versiones',icon:GitBranch},{id:'descargas',label:'Descargas',icon:Download},{id:'entregas',label:'Entregas privadas',icon:Database}] as const;
type Section=typeof SECTIONS[number]['id'];

export default function ProvenancePanel({reservoir,canExport}:{reservoir:string;canExport:boolean}){
 const [section,setSection]=useState<Section>('fuente');
 const [data,setData]=useState<Data|null>(null);
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(true);
 const [status,setStatus]=useState('');
 useEffect(()=>{
  if(!reservoir)return;const c=new AbortController();setBusy(true);setError('');
  const optional=<T,>(p:Promise<T>)=>p.catch(()=>null);
  Promise.all([get<Data['estado']>('estado',c.signal),get<Data['catalogo']>('catalogo',c.signal),get<Data['resumen']>(reservoir+'/resumen.json',c.signal),optional(get<{registros?:Row[]}>(reservoir+'/serie_mensual.json',c.signal)),optional(get<Classifier>(reservoir+'/clasificador.json',c.signal)),optional(get<{metodo?:Method}>(reservoir+'/alertas.json',c.signal)),optional(get<{metodo?:Method}>(reservoir+'/bitacora.json',c.signal))])
   .then(([estado,catalogo,resumen,mensual,clasificador,alertas,bitacora])=>{if(c.signal.aborted)return;setData({estado,catalogo,resumen,mensual:(mensual?.registros??[]).slice().sort((a,b)=>a.fecha.localeCompare(b.fecha)),clasificador,alertas:alertas?.metodo??null,pronostico:bitacora?.metodo??null});setBusy(false);})
   .catch(e=>{if(!c.signal.aborted){setError(e instanceof Error?e.message:'No disponible');setBusy(false);}});
  return()=>c.abort();
 },[reservoir]);

 const lineage=useMemo(()=>{
  const out=new Map<string,{version:string;last:string;count:number;types:Set<string>;sources:Set<string>}>();
  for(const r of data?.mensual??[]){const e=out.get(r.variable)??{version:'',last:'',count:0,types:new Set<string>(),sources:new Set<string>()};e.count++;if(r.fecha>=e.last){e.last=r.fecha;e.version=r.version??e.version;}if(r.tipo_dato)e.types.add(r.tipo_dato);if(r.fuente)e.sources.add(r.fuente);out.set(r.variable,e);}
  return out;
 },[data]);
 const versions=useMemo(()=>Array.from(new Set((data?.mensual??[]).map(r=>r.version).filter(Boolean))) as string[],[data]);
 const sources=useMemo(()=>{const m=new Map<string,number>();for(const r of data?.mensual??[])if(r.fuente)m.set(r.fuente,(m.get(r.fuente)??0)+1);return Array.from(m).sort((a,b)=>b[1]-a[1]);},[data]);
 const typeCounts=useMemo(()=>{const m=new Map<string,number>();for(const r of data?.mensual??[])m.set(r.tipo_dato??'—',(m.get(r.tipo_dato??'—')??0)+1);return Array.from(m);},[data]);
 const hasDemo=typeCounts.some(([t])=>DEMO_TYPES.has(t));
 const name=RESERVOIR_NAMES[reservoir]??data?.resumen.embalse?.nombre??reservoir;

 async function downloadAsset(kind:string){
  if(!canExport||!data)return;setStatus('');
  try{
   const today=new Date().toISOString().slice(0,10);
   if(kind==='mensual'){save(`hermes-${reservoir}-serie-mensual-${today}.csv`,csv(data.mensual,['fecha','variable','valor','unidad','calidad','cobertura_pct','n_escenas','tipo_dato','version','fuente','nota']),'text/csv;charset=utf-8');}
   if(kind==='escena'){setStatus('Preparando la serie por escena…');const d=await get<{registros?:Row[]}>(reservoir+'/serie_escena.json',new AbortController().signal);save(`hermes-${reservoir}-serie-escena-${today}.csv`,csv(d.registros??[],['fecha','variable','valor','unidad','calidad','cobertura_pct','n_escenas','tipo_dato','version','fuente','nota']),'text/csv;charset=utf-8');}
   if(kind==='poligono'){const index=await get<{poligonos?:{periodo_id:string;calidad?:string}[]}>(reservoir+'/poligonos.json',new AbortController().signal);const last=(index.poligonos??[]).filter(p=>p.calidad!=='no_valido').sort((a,b)=>b.periodo_id.localeCompare(a.periodo_id))[0];if(!last)throw Error('No hay contornos válidos publicados.');const geo=await get<unknown>(`${reservoir}/poligono/${last.periodo_id}.geojson`,new AbortController().signal);save(`hermes-${reservoir}-contorno-${last.periodo_id}.geojson`,JSON.stringify(geo),'application/geo+json');}
   if(kind==='ficha'){save(`hermes-${reservoir}-procedencia-${today}.json`,JSON.stringify({embalse:reservoir,generado_plataforma:new Date().toISOString(),fuente:'HERMES API v1 (proxy de solo lectura de la plataforma)',estado:data.estado,versiones_modelo:versions,variables:Object.fromEntries(Array.from(lineage).map(([id,e])=>[id,{version:e.version,ultimo_mes:e.last,registros:e.count,tipo_dato:Array.from(e.types),fuente:Array.from(e.sources)}])),clasificador:data.clasificador,metodo_alertas:data.alertas,metodo_pronostico:data.pronostico},null,2),'application/json');}
   setStatus('Descarga iniciada.');
  }catch(e){setStatus(e instanceof Error?e.message:'No se pudo preparar la descarga.');}
 }

 return <section className="pv" aria-label="Procedencia y archivos">
  <div className="pv-tabs" role="tablist" aria-label="Secciones de procedencia">{SECTIONS.map(s=><button key={s.id} type="button" role="tab" id={'pv-tab-'+s.id} aria-selected={section===s.id} aria-controls={'pv-panel-'+s.id} className={section===s.id?'is-active':''} onClick={()=>setSection(s.id)}><s.icon size={16} aria-hidden="true"/>{s.label}</button>)}</div>
  {hasDemo&&<div className="ui-demo-banner" role="note"><span className="ui-badge ui-badge-demo">Datos de demostración</span>Parte de los registros de este embalse está marcada como demostración o simulación; no la use para conclusiones.</div>}
  {error&&<div className="ui-alert" role="alert"><strong>No fue posible leer la procedencia publicada.</strong> {error}</div>}
  {busy&&section!=='entregas'&&<div className="pv-grid" aria-busy="true" role="status" aria-label="Cargando procedencia"><div className="skeleton skeleton-card"/><div className="skeleton skeleton-card"/><div className="skeleton skeleton-card"/></div>}

  {!busy&&data&&section==='fuente'&&<div id="pv-panel-fuente" role="tabpanel" aria-labelledby="pv-tab-fuente" className="pv-panel">
   <ol className="pv-chain" aria-label="Cadena de procesamiento">
    <li><span className="pv-step">1</span><strong>Observación satelital</strong><small>{sources[0]?.[0]??'Copernicus Sentinel-2 L2A'}</small></li>
    <li><span className="pv-step">2</span><strong>Procesamiento HERMES</strong><small>Versión <code>{data.estado.version_procesamiento??versions[0]??'—'}</code> · {data.estado.origen?.replaceAll('_',' ')??'automático'}</small></li>
    <li><span className="pv-step">3</span><strong>API pública HERMES</strong><small>v{data.estado.version_api??data.catalogo.version_api??'1'} · generado {stamp(data.estado.generado_utc)}</small></li>
    <li><span className="pv-step">4</span><strong>Esta plataforma</strong><small>Proxy de solo lectura con caché de 1 h; no recalcula ni reinterpreta valores.</small></li>
   </ol>
   <div className="pv-grid">
    <article className="ui-card"><h4>Publicación consultada</h4><dl className="ui-dl">
     <div><dt>Embalse</dt><dd>{name}{data.resumen.embalse?.region?' · '+data.resumen.embalse.region:''}</dd></div>
     <div><dt>Resumen generado</dt><dd>{stamp(data.resumen.generado_utc)}</dd></div>
     <div><dt>Frecuencia</dt><dd>{data.estado.frecuencia??'—'}</dd></div>
     <div><dt>Versiones del modelo en la serie</dt><dd>{versions.length?versions.map(v=><code key={v} className="ui-code-chip">{v}</code>):'—'}</dd></div>
     <div><dt>Registros mensuales</dt><dd>{(data.mensual.length).toLocaleString('es-CO')} · {lineage.size} variables</dd></div>
    </dl></article>
    <article className="ui-card"><h4>Fuentes de datos</h4><ul className="pv-sources">{sources.map(([s,n])=><li key={s}><span>{s}</span><small>{n.toLocaleString('es-CO')} registros</small></li>)}</ul></article>
    <article className="ui-card"><h4>Tipos de dato y calidad</h4>
     <ul className="pv-types">{typeCounts.map(([t,n])=><li key={t}><span className={'ui-badge'+(DEMO_TYPES.has(t)?' ui-badge-demo':t==='estimado_no_calibrado'?' ui-badge-warn':'')}>{TYPE[t]??t}</span><small>{n.toLocaleString('es-CO')} · {data.catalogo.valores_tipo_dato?.[t]??''}</small></li>)}</ul>
     <dl className="ui-dl ui-dl-compact">{Object.entries(data.catalogo.valores_calidad??{}).map(([k,v])=><div key={k}><dt>{k.replace('_',' ')}</dt><dd>{v}</dd></div>)}</dl>
    </article>
   </div>
  </div>}

  {!busy&&data&&section==='modelos'&&<div id="pv-panel-modelos" role="tabpanel" aria-labelledby="pv-tab-modelos" className="pv-panel">
   <div className="pv-grid">
    {data.clasificador&&<article className="ui-card pv-model"><h4><ShieldCheck size={18} aria-hidden="true"/> Clasificador de agua <span className={'ui-badge '+(data.clasificador.estado==='aceptado'?'ui-badge-ok':'ui-badge-warn')}>{data.clasificador.estado??'sin estado'}</span></h4>
     <dl className="ui-dl">
      <div><dt>Modelo</dt><dd>{data.clasificador.modelo} · versión de método <code>{data.clasificador.metodo_version}</code></dd></div>
      <div><dt>Entrenado</dt><dd>{stamp(data.clasificador.entrenado_utc)}</dd></div>
      <div><dt>Exactitud global / kappa</dt><dd>{pct(data.clasificador.exactitud_global)} · κ {data.clasificador.kappa?.toLocaleString('es-CO')}</dd></div>
      <div><dt>IoU mediana RF–NDWI</dt><dd>{data.clasificador.iou_rf_ndwi_mediana?.toLocaleString('es-CO')} <small>({data.clasificador.criterio})</small></dd></div>
      <div><dt>Muestras</dt><dd>{data.clasificador.n_entrenamiento} entrenamiento · {data.clasificador.n_prueba} prueba · {data.clasificador.meses_entrenamiento?.length??0} meses</dd></div>
      <div><dt>Validación</dt><dd>{data.clasificador.validacion}</dd></div>
     </dl>
     {data.clasificador.importancia_relativa&&<div className="pv-bars" aria-label="Importancia relativa de las variables">{Object.entries(data.clasificador.importancia_relativa).sort((a,b)=>b[1]-a[1]).map(([k,v])=><div key={k}><span>{k}</span><span className="pv-bar"><span style={{width:Math.round(v*100/Math.max(...Object.values(data.clasificador!.importancia_relativa!)))+'%'}}/></span><small>{(v*100).toFixed(1)} %</small></div>)}</div>}
     {data.clasificador.limitacion&&<p className="ui-note">Limitación declarada: {data.clasificador.limitacion}.</p>}
    </article>}
    <article className="ui-card"><h4>Métodos estadísticos</h4>
     {[['Alertas',data.alertas],['Pronóstico',data.pronostico]].map(([label,m])=>m&&typeof m==='object'?<div className="pv-method" key={label as string}><strong>{label as string}: {(m as Method).nombre}</strong><code>{(m as Method).formula}</code><small>{(m as Method).referencia}{(m as Method).umbral_atencion!=null?` · atención ≥ ${(m as Method).umbral_atencion}, alerta ≥ ${(m as Method).umbral_alerta}`:''}</small>{(m as Method).nota&&<small>{(m as Method).nota}</small>}</div>:null)}
    </article>
   </div>
   <article className="ui-card"><h4>Variables publicadas: fórmula, referencia y versión</h4>
    <div className="ui-table-wrap" role="region" tabIndex={0} aria-label="Trazabilidad por variable, desplazable"><table className="ui-table"><thead><tr><th scope="col">Variable</th><th scope="col">Tipo de dato</th><th scope="col">Fórmula</th><th scope="col">Referencia</th><th scope="col">Versión</th><th scope="col">Último mes</th><th scope="col">Registros</th></tr></thead>
     <tbody>{(data.catalogo.variables??[]).filter(v=>lineage.has(v.id)).map(v=>{const l=lineage.get(v.id)!;return <tr key={v.id}><th scope="row">{v.nombre??v.id}<small><code>{v.id}</code></small></th><td>{Array.from(l.types).map(t=><span key={t} className={'ui-badge'+(DEMO_TYPES.has(t)?' ui-badge-demo':t==='estimado_no_calibrado'?' ui-badge-warn':'')}>{TYPE[t]??t}</span>)}</td><td><code>{v.formula??'—'}</code></td><td>{v.referencia??'—'}</td><td><code>{l.version||'—'}</code></td><td>{l.last.slice(0,7)}</td><td>{l.count}</td></tr>;})}</tbody></table></div>
   </article>
  </div>}

  {!busy&&data&&section==='descargas'&&<div id="pv-panel-descargas" role="tabpanel" aria-labelledby="pv-tab-descargas" className="pv-panel">
   {!canExport&&<div className="ui-note" role="note">Su rol permite consultar, pero no descargar. Solicite el permiso de exportación a la administración del proyecto.</div>}
   <div className="pv-downloads">
    {[{id:'mensual',icon:FileSpreadsheet,title:'Serie mensual completa (CSV)',text:`${data.mensual.length.toLocaleString('es-CO')} registros, todas las variables, con calidad, versión y fuente.`},
      {id:'escena',icon:FileSpreadsheet,title:'Serie por escena (CSV)',text:'Cada escena Sentinel-2 procesada, incluidas las no válidas, con su nota de calidad.'},
      {id:'poligono',icon:FileJson,title:'Contorno de agua más reciente (GeoJSON)',text:'Último polígono mensual válido del espejo de agua.'},
      {id:'ficha',icon:FileJson,title:'Ficha de procedencia (JSON)',text:'Versiones, fechas de generación, clasificador y métodos para citar o auditar.'}].map(d=><article key={d.id} className="ui-card pv-download"><d.icon size={22} aria-hidden="true"/><div><h4>{d.title}</h4><p>{d.text}</p></div><button type="button" className="ui-button ui-button-primary" disabled={!canExport} onClick={()=>void downloadAsset(d.id)}>Descargar</button></article>)}
   </div>
   <p className="ui-fine" role="status" aria-live="polite">{status}</p>
  </div>}

  {section==='entregas'&&<div id="pv-panel-entregas" role="tabpanel" aria-labelledby="pv-tab-entregas" className="pv-panel"><Suspense fallback={<div className="skeleton skeleton-card"/>}><ScientificWorkspace canExport={canExport} preferred={reservoir}/></Suspense></div>}
 </section>;
}
