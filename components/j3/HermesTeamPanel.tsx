'use client';
import {useCallback,useEffect,useMemo,useRef,useState,type KeyboardEvent,type ReactNode} from 'react';
import {plotDomain} from '../../lib/platform/scientific-view';
import {isEnabledReservoir} from '../../lib/platform/reservoir-policy';
import ReservoirMap,{type MapReservoir} from './ReservoirMap';

/**
 * Datos publicados por HERMES API v1 (procesamiento de Óscar) dentro del espacio del equipo.
 * Se consultan a través del proxy público del sitio y se presentan en secciones separadas;
 * la plataforma no recalcula ni sustituye los valores de la fuente.
 */
export type HermesView='hermes-resumen'|'hermes-indicadores'|'hermes-series'|'hermes-mapa'|'hermes-alertas'|'hermes-pronostico';
export const HERMES_VIEWS:{id:HermesView;label:string;title:string;description:string}[]=[
 {id:'hermes-resumen',label:'Panorama',title:'Panorama del embalse',description:'Estado publicado, síntesis del último mes evaluado y calidad de la observación.'},
 {id:'hermes-indicadores',label:'Indicadores',title:'Indicadores publicados',description:'Último valor de cada variable, agrupado por tema, con fecha, calidad y nivel.'},
 {id:'hermes-series',label:'Series históricas',title:'Series históricas',description:'Evolución mensual de cada variable con su calidad, cobertura y notas de la fuente.'},
 {id:'hermes-mapa',label:'Mapa y capas',title:'Mapa y capas',description:'Capas satelitales mensuales, contorno del agua, cuenca y presa sobre el mapa.'},
 {id:'hermes-alertas',label:'Alertas',title:'Alertas',description:'Valores inusuales para cada embalse según el método publicado por HERMES.'},
 {id:'hermes-pronostico',label:'Pronóstico',title:'Pronóstico y bitácora',description:'Rango esperado para el próximo mes y verificación de los pronósticos anteriores.'},
];
export const isHermesView=(value:string):value is HermesView=>HERMES_VIEWS.some(v=>v.id===value);

const API='/api/public/v1/hermes/';
type Range=[number,number];
interface Indicator{variable:string;nombre?:string;valor:number|null;unidad?:string;tipo_dato?:string;fecha?:string;calidad?:string;z_robusto?:number|null;nivel?:string}
interface Alert{fecha?:string;variable?:string;valor?:number|null;unidad?:string;z_robusto?:number|null;nivel?:string;mensaje?:string}
interface Forecast{periodo?:string;fecha?:string;rangos?:Record<string,Range>;n_referencia?:number}
interface Summary{
 embalse?:{id:string;nombre?:string;region?:string;area_referencia_km2?:number|null};generado_utc?:string;estado_general?:string;sintesis?:string;
 ultima_escena?:{fecha?:string;calidad?:string;cobertura_pct?:number|null;edad_dias?:number};ultima_escena_valida?:{fecha?:string;edad_dias?:number};
 indicadores?:Indicator[];alertas_activas?:Alert[];pronostico?:Forecast;
 version_procesamiento?:string;version?:string;
 calidad_global?:{meses_con_escenas?:number;meses_validos?:number;meses_parciales?:number;meses_no_validos?:number;cobertura_valida_mediana_pct?:number;area_agua_s2_mediana_validos_km2?:number;cuenca_km2?:number;escala_m?:number};
}
interface SeriesRow{fecha:string;variable:string;valor:number|null;unidad?:string;tipo_dato?:string;fuente?:string;calidad?:string;cobertura_pct?:number|null;n_escenas?:number|null;version?:string;nota?:string|null}
interface Method{nombre?:string;formula?:string;referencia?:string;umbral_atencion?:number;umbral_alerta?:number;base?:string;n_minimo?:number;nota?:string}
interface Alerts{metodo?:Method;activas?:Alert[];historico?:Alert[]}
interface LogEntry{fecha:string;observado?:Record<string,number|null>;esperado?:Record<string,Range>;verificacion?:Record<string,boolean|null>;aciertos?:number;evaluados?:number;texto?:string}
interface Bitacora{metodo?:Method;desempeno?:{aciertos?:number;evaluaciones?:number;tasa?:number};pronostico?:Forecast;entradas?:LogEntry[]}
interface VariableInfo{id:string;nombre?:string;grupo?:string;unidad?:string;tipo_dato?:string;simple?:string;formula?:string}
interface Catalog{embalses?:{id:string;nombre?:string;region?:string;presa?:[number,number]}[];variables?:VariableInfo[];valores_calidad?:Record<string,string>}
interface Bundle{summary:Summary;monthly:SeriesRow[];alerts:Alerts;bitacora:Bitacora;partial:string[]}

const MONTHS=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const QUALITY:Record<string,[string,string]>={valido:['Válido','ok'],parcial:['Parcial','warn'],no_valido:['No válido','bad']};
const LEVEL:Record<string,[string,string]>={normal:['Normal','ok'],atencion:['Atención','warn'],alerta:['Alerta','bad'],sin_referencia:['Sin referencia','neutral'],no_aplica:['Sin evaluación','neutral']};
const TYPE:Record<string,string>={observado:'Observado',estimado_no_calibrado:'Estimado, sin calibrar',auxiliar:'Dato auxiliar',modelo:'Modelo',simulado:'Simulado',demostracion:'Demostración'};
const GROUPS:Record<string,string>={sedimento:'Sedimento y turbidez',agua:'Espejo de agua',algas:'Algas',calidad:'Calidad de la observación',clima:'Lluvia',cuenca:'Cuenca aportante',otros:'Otras variables'};
const GROUP_ORDER=['sedimento','agua','algas','calidad','clima','cuenca','otros'];
const KEY_VARIABLES=['ndti_mediana','area_agua','ndci_mediana','lluvia_cuenca_7d'];
const FALLBACK:{id:string;nombre?:string;region?:string;presa?:[number,number]}[]=[{id:'amani',nombre:'Embalse Amaní',region:'Caldas'}];
const DEMO_TYPES=new Set(['demostracion','demo','simulado']);

export const unitLabel=(u?:string)=>u==='km2'?'km²':u==='adimensional'?'':u??'';
export function fmt(v:number|null|undefined,unit?:string){
 if(v==null||!Number.isFinite(v))return '—';
 const a=Math.abs(v),digits=unit==='%'?0:a>=100?0:a>=10?1:a>=1?2:a>=.01||a===0?3:4;
 return v.toLocaleString('es-CO',{maximumFractionDigits:digits}).replace('-','−');
}
const withUnit=(v:number|null|undefined,unit?:string)=>{const u=unitLabel(unit);const n=fmt(v,unit);return n==='—'||!u?n:unit==='%'?n+' %':n+' '+u;};
const monthLabel=(s?:string)=>{if(!s)return '—';const [y,m]=s.split('-');const name=MONTHS[Number(m)-1];return name?name+' '+y:s;};
const dayLabel=(s?:string)=>{if(!s)return '—';const d=new Date(s.slice(0,10)+'T12:00:00Z');return isNaN(d.getTime())?s:d.toLocaleDateString('es-CO',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});};
const ageLabel=(days?:number)=>days==null?'':days===0?'hoy':days===1?'hace 1 día':'hace '+days+' días';
const generatedLabel=(s?:string)=>{if(!s)return 'sin fecha';const d=new Date(s);return isNaN(d.getTime())?s:d.toLocaleString('es-CO',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Bogota'});};
const monthIndex=(s:string)=>Number(s.slice(0,4))*12+Number(s.slice(5,7))-1;

function Chip({tone,children}:{tone:string;children:ReactNode}){return <span className={'hx-chip hx-'+tone}>{children}</span>;}
const QualityChip=({value}:{value?:string})=>{const q=QUALITY[value??'']??[value?value.replace('_',' '):'Sin calidad','neutral'];return <Chip tone={q[1]}>{q[0]}</Chip>;};
const LevelChip=({value}:{value?:string})=>{const l=LEVEL[value??'']??[value??'Sin nivel','neutral'];return <Chip tone={l[1]}>{l[0]}</Chip>;};
const TypeChip=({value}:{value?:string})=>!value||value==='observado'?null:<Chip tone={value==='estimado_no_calibrado'?'warn':'neutral'}>{TYPE[value]??value}</Chip>;

async function getJson<T>(path:string,signal:AbortSignal,fresh=false):Promise<T>{
 const r=await fetch(API+path+(fresh?'?r='+Date.now():''),{signal,credentials:'same-origin'});
 const body=await r.json().catch(()=>null) as (T&{error?:string})|null;
 if(!r.ok||!body)throw Error(body?.error??'HERMES no respondió.');
 return body;
}

function Kpi({label,indicator:i,version,children,bare}:{label:string;indicator:Indicator;version?:string;children?:ReactNode;bare?:boolean}){
 const unit=unitLabel(i.unidad)||(i.unidad==='adimensional'||!i.unidad?'índice adimensional':'');
 const demo=DEMO_TYPES.has(i.tipo_dato??'');
 const body=<>
  <span className="hx-label">{label}{demo&&<span className="ui-badge ui-badge-demo">Demo</span>}</span>
  <strong className="hx-value">{fmt(i.valor,i.unidad)}<small>{unit}</small></strong>
  <dl className="kpi-meta"><div><dt>Fecha</dt><dd>{i.fecha?<time dateTime={i.fecha}>{dayLabel(i.fecha)}</time>:'—'}</dd></div><div><dt>Modelo</dt><dd>{version??'No aplica'}</dd></div></dl>
  {children&&<span className="hx-row">{children}</span>}
 </>;
 return bare?body:<div className="kpi">{body}</div>;
}

function SeriesChart({rows,unit,label}:{rows:SeriesRow[];unit?:string;label:string}){
 const [hover,setHover]=useState<number|null>(null);
 const svg=useRef<SVGSVGElement>(null);
 const plotted=rows.filter(r=>r.calidad!=='no_valido'&&r.valor!=null&&Number.isFinite(r.valor));
 if(!plotted.length)return <p className="hx-empty">No hay valores válidos o parciales de esta variable en el periodo elegido.</p>;
 const W=760,H=260,L=64,R=18,T=22,B=40;
 const first=monthIndex(rows[0].fecha),last=monthIndex(rows[rows.length-1].fecha),span=Math.max(last-first,1);
 const {min,max}=plotDomain(plotted.map(r=>r.valor as number)),range=max-min||1;
 const x=(d:string)=>L+(monthIndex(d)-first)*(W-L-R)/span,y=(v:number)=>T+(max-v)*(H-T-B)/range;
 const segments:string[][]=[];let current:string[]=[];let prev:number|null=null;
 for(const r of rows){const ok=r.calidad!=='no_valido'&&r.valor!=null&&Number.isFinite(r.valor);const m=monthIndex(r.fecha);
  if(!ok||(prev!==null&&m-prev>1)){if(current.length)segments.push(current);current=[];}
  if(ok)current.push(x(r.fecha).toFixed(1)+','+y(r.valor as number).toFixed(1));prev=ok?m:null;}
 if(current.length)segments.push(current);
 const ticks=[max,(max+min)/2,min];const step=Math.max(1,Math.ceil(rows.length/7));
 const nearest=(clientX:number)=>{const box=svg.current?.getBoundingClientRect();if(!box||!box.width)return null;const px=(clientX-box.left)*W/box.width;let best=0,dist=Infinity;rows.forEach((r,k)=>{const d=Math.abs(x(r.fecha)-px);if(d<dist){dist=d;best=k;}});return best;};
 const key=(e:KeyboardEvent)=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();setHover(h=>{const base=h??(e.key==='ArrowRight'?-1:rows.length);return Math.min(rows.length-1,Math.max(0,base+(e.key==='ArrowRight'?1:-1)));});}else if(e.key==='Home'){e.preventDefault();setHover(0);}else if(e.key==='End'){e.preventDefault();setHover(rows.length-1);}else if(e.key==='Escape')setHover(null);};
 const h=hover!=null?rows[hover]:null;const hOk=!!h&&h.calidad!=='no_valido'&&h.valor!=null&&Number.isFinite(h.valor);
 const hx=h?x(h.fecha):0,hy=hOk?y(h!.valor as number):T;
 const tipW=190,tipX=Math.min(Math.max(hx-tipW/2,L),W-R-tipW);
 return <div className="hx-chart-box">
  <svg ref={svg} className="hx-chart" viewBox={`0 0 ${W} ${H}`} role="img" tabIndex={0} aria-label={`Serie mensual de ${label}. Use las flechas izquierda y derecha para recorrer los meses. Los meses sin dato válido interrumpen la línea; los parciales se muestran con círculo abierto.`}
   onMouseMove={e=>setHover(nearest(e.clientX))} onMouseLeave={()=>setHover(null)} onTouchStart={e=>setHover(nearest(e.touches[0].clientX))} onTouchMove={e=>setHover(nearest(e.touches[0].clientX))} onKeyDown={key} onBlur={()=>setHover(null)}>
   <defs><linearGradient id="hx-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" className="hx-area-top"/><stop offset="100%" className="hx-area-bottom"/></linearGradient></defs>
   {ticks.map((t,i)=><g key={i}><line x1={L} x2={W-R} y1={y(t)} y2={y(t)} className="hx-grid"/><text x={L-8} y={y(t)+4} textAnchor="end">{fmt(t,unit)}</text></g>)}
   {segments.map((sg,i)=>sg.length>1?<polygon key={'a'+i} points={sg[0].split(',')[0]+','+(H-B)+' '+sg.join(' ')+' '+sg[sg.length-1].split(',')[0]+','+(H-B)} className="hx-area"/>:null)}
   {segments.map((sg,i)=>sg.length>1?<polyline key={i} points={sg.join(' ')} className="hx-line" pathLength={1}/>:null)}
   {rows.map((r,i)=>{const ok=r.calidad!=='no_valido'&&r.valor!=null&&Number.isFinite(r.valor);return <g key={r.fecha}>
    {ok&&<circle cx={x(r.fecha)} cy={y(r.valor as number)} r={hover===i?6.5:r.calidad==='parcial'?4.5:4} className={r.calidad==='parcial'?'hx-dot-partial':'hx-dot'}/>}
    {!ok&&<line x1={x(r.fecha)} x2={x(r.fecha)} y1={H-B-6} y2={H-B} className="hx-gap"/>}
    {i%step===0&&<text x={x(r.fecha)} y={H-14} textAnchor="middle">{monthLabel(r.fecha)}</text>}
   </g>;})}
   {h&&<g className="hx-cross" pointerEvents="none"><line x1={hx} x2={hx} y1={T} y2={H-B}/>{hOk&&<line x1={L} x2={W-R} y1={hy} y2={hy}/>}
    <g transform={`translate(${tipX},${Math.max(T,Math.min(hy-62,H-B-58))})`}><rect width={tipW} height={52} rx={8} className="hx-tip"/><text x={10} y={20} className="hx-tip-title">{monthLabel(h.fecha)}</text><text x={10} y={40} className="hx-tip-value">{hOk?withUnit(h.valor,h.unidad):'Sin dato válido'} · {QUALITY[h.calidad??'']?.[0]??h.calidad??'—'}</text></g></g>}
  </svg>
  <p className="p-sr-only" aria-live="polite">{h?`${monthLabel(h.fecha)}: ${hOk?withUnit(h.valor,h.unidad):'sin dato válido'}`:''}</p>
 </div>;
}

function QualityBar({valid=0,partial=0,invalid=0}:{valid?:number;partial?:number;invalid?:number}){
 const total=valid+partial+invalid||1;
 return <div className="hx-qbar" role="img" aria-label={`${valid} meses válidos, ${partial} parciales y ${invalid} no válidos`}>
  <span className="hx-ok" style={{width:valid*100/total+'%'}}/><span className="hx-warn" style={{width:partial*100/total+'%'}}/><span className="hx-bad" style={{width:invalid*100/total+'%'}}/>
 </div>;
}

export default function HermesTeamPanel({view,authorized,reservoir,onReservoir,onNavigate}:{view:HermesView;authorized:string[];reservoir:string;onReservoir:(id:string)=>void;onNavigate:(view:HermesView)=>void}){
 const [catalog,setCatalog]=useState<Catalog|null>(null);
 const [bundle,setBundle]=useState<Bundle|null>(null);
 const [error,setError]=useState('');const [busy,setBusy]=useState(true);const [refresh,setRefresh]=useState(0);
 const cache=useRef(new Map<string,Bundle>());
 const [variable,setVariable]=useState('ndti_mediana');const [year,setYear]=useState('todos');
 const options=useMemo(()=>{const all=(catalog?.embalses?.length?catalog.embalses:FALLBACK).filter(r=>isEnabledReservoir(r.id));const mine=all.filter(r=>authorized.includes(r.id));return mine.length?mine:all;},[catalog,authorized]);
 const limited=options.length<(catalog?.embalses?.filter(r=>isEnabledReservoir(r.id)).length??FALLBACK.length);
 const mapReservoirs=useMemo<MapReservoir[]>(()=>options.map(o=>({id:o.id,name:o.nombre??o.id,region:o.region,dam:Array.isArray(o.presa)&&o.presa.length===2?o.presa:undefined})),[options]);
 const active=options.some(r=>r.id===reservoir)?reservoir:options[0]?.id??'';
 useEffect(()=>{if(active&&active!==reservoir)onReservoir(active);},[active,reservoir,onReservoir]);
 useEffect(()=>{const c=new AbortController();getJson<Catalog>('catalogo',c.signal).then(d=>{if(!c.signal.aborted)setCatalog(d);}).catch(()=>{});return()=>c.abort();},[]);
 useEffect(()=>{
  if(!active)return;const fresh=refresh>0;const cached=cache.current.get(active);
  if(cached&&!fresh){setBundle(cached);setBusy(false);setError('');return;}
  const c=new AbortController();setBusy(true);setError('');setBundle(null);
  const partial:string[]=[];const optional=<T,>(path:string,empty:T,label:string)=>getJson<T>(path,c.signal,fresh).catch(e=>{if(c.signal.aborted)throw e;partial.push(label);return empty;});
  Promise.all([getJson<Summary>(active+'/resumen.json',c.signal,fresh),optional<{registros?:SeriesRow[]}>(active+'/serie_mensual.json',{registros:[]},'series'),optional<Alerts>(active+'/alertas.json',{},'alertas'),optional<Bitacora>(active+'/bitacora.json',{},'bitácora')])
   .then(([summary,monthly,alerts,bitacora])=>{if(c.signal.aborted)return;const rows=(monthly.registros??[]).filter(r=>typeof r.fecha==='string'&&typeof r.variable==='string').sort((a,b)=>a.fecha.localeCompare(b.fecha));const b={summary,monthly:rows,alerts,bitacora,partial};cache.current.set(active,b);setBundle(b);setBusy(false);})
   .catch(e=>{if(!c.signal.aborted){setError(e instanceof Error&&e.message?e.message:'No fue posible consultar HERMES.');setBusy(false);}});
  return()=>c.abort();
 },[active,refresh]);
 const variables=useMemo(()=>new Map((catalog?.variables??[]).map(v=>[v.id,v])),[catalog]);
 const nameOf=useCallback((id?:string,fallback?:string)=>id?variables.get(id)?.nombre??fallback??id.replaceAll('_',' '):'—',[variables]);
 const s=bundle?.summary;const reservoirName=s?.embalse?.nombre??options.find(o=>o.id===active)?.nombre??active;
 const years=useMemo(()=>Array.from(new Set((bundle?.monthly??[]).map(r=>r.fecha.slice(0,4)))).sort().reverse(),[bundle]);
 const seriesVariables=useMemo(()=>{const ids=Array.from(new Set((bundle?.monthly??[]).map(r=>r.variable)));const group=(id:string)=>variables.get(id)?.grupo??'otros';return GROUP_ORDER.map(g=>({group:g,items:ids.filter(id=>(GROUP_ORDER.includes(group(id))?group(id):'otros')===g).sort((a,b)=>nameOf(a).localeCompare(nameOf(b),'es'))})).filter(g=>g.items.length);},[bundle,variables,nameOf]);
 useEffect(()=>{if(bundle&&bundle.monthly.length&&!bundle.monthly.some(r=>r.variable===variable))setVariable(bundle.monthly.some(r=>r.variable==='ndti_mediana')?'ndti_mediana':bundle.monthly[0].variable);},[bundle,variable]);
 const inYear=(d?:string)=>year==='todos'||(d??'').startsWith(year);
 const seriesRows=(bundle?.monthly??[]).filter(r=>r.variable===variable&&inYear(r.fecha));
 function downloadCsv(){
  const cols:(keyof SeriesRow)[]=['fecha','variable','valor','unidad','calidad','cobertura_pct','n_escenas','tipo_dato','version','fuente','nota'];
  const cell=(v:unknown)=>{const t=v==null?'':String(v);return /[",\n;]/.test(t)?'"'+t.replaceAll('"','""')+'"':t;};
  const csv=[cols.join(','),...seriesRows.map(r=>cols.map(c=>cell(r[c])).join(','))].join('\n');
  const url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`hermes-${active}-${variable}-${year}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 const indicators=s?.indicadores??[];
 const versions=useMemo(()=>{const m=new Map<string,string>();for(const r of bundle?.monthly??[])if(r.version)m.set(r.variable+'|'+r.fecha.slice(0,7),r.version);const latest=new Map<string,string>();for(const r of bundle?.monthly??[])if(r.version)latest.set(r.variable,r.version);return {m,latest};},[bundle]);
 const modelVersion=(variable:string,fecha?:string)=>versions.m.get(variable+'|'+(fecha??'').slice(0,7))??versions.latest.get(variable)??s?.version_procesamiento??s?.version;
 const demoShown=indicators.some(i=>DEMO_TYPES.has(i.tipo_dato??''))||(bundle?.monthly??[]).some(r=>DEMO_TYPES.has(r.tipo_dato??''));
 const groupedIndicators=GROUP_ORDER.map(g=>({group:g,items:indicators.filter(i=>{const grp=variables.get(i.variable)?.grupo??'otros';return (GROUP_ORDER.includes(grp)?grp:'otros')===g;})})).filter(g=>g.items.length);
 const activeAlerts=bundle?.alerts.activas??s?.alertas_activas??[];
 const history=(bundle?.alerts.historico??[]).filter(a=>inYear(a.fecha)).slice().sort((a,b)=>(b.fecha??'').localeCompare(a.fecha??''));
 const forecast=bundle?.bitacora.pronostico??s?.pronostico;
 const entries=(bundle?.bitacora.entradas??[]).filter(e=>inYear(e.fecha)).slice().sort((a,b)=>b.fecha.localeCompare(a.fecha));
 const latestEntry=(bundle?.bitacora.entradas??[]).slice().sort((a,b)=>b.fecha.localeCompare(a.fecha))[0];
 const yearSelect=(id:string)=><label className="hx-field" htmlFor={id}>Periodo<select id={id} value={year} onChange={e=>setYear(e.target.value)}><option value="todos">Todo el periodo</option>{years.map(y=><option key={y} value={y}>{y}</option>)}</select></label>;
 const goto=(target:HermesView,text:string)=><button type="button" className="hx-link" onClick={()=>onNavigate(target)}>{text} <span aria-hidden="true">→</span></button>;
 const q=s?.calidad_global;

 return <section className="hx" aria-label="Datos publicados por HERMES">
  <div className="hx-toolbar" role="region" aria-label="Embalse consultado">
   <label className="hx-field" htmlFor="hermes-reservoir">Embalse<select id="hermes-reservoir" value={active} onChange={e=>onReservoir(e.target.value)}>{options.map(o=><option key={o.id} value={o.id}>{o.nombre??o.id}{o.region?' · '+o.region:''}</option>)}</select></label>
   <p className="hx-source"><span className="hx-source-label">Fuente</span> HERMES API v1 · procesamiento automático{s?.generado_utc&&<> · actualizado <time dateTime={s.generado_utc}>{generatedLabel(s.generado_utc)}</time></>}</p>
   <button type="button" className="hx-button" onClick={()=>{cache.current.clear();setRefresh(r=>r+1);}} disabled={busy}>{busy?'Consultando…':'Actualizar'}</button>
  </div>
  {limited&&<p className="hx-note">Se muestran solo los embalses autorizados para su cuenta.</p>}
  {error&&<div className="hx-alert" role="alert"><strong>No fue posible consultar HERMES.</strong> {error} <button type="button" className="hx-link" onClick={()=>setRefresh(r=>r+1)}>Reintentar</button></div>}
  {busy&&<div className="hx-skeleton" role="status" aria-live="polite"><span className="p-sr-only">Consultando los datos publicados de {reservoirName}…</span><div className="skeleton sk-hero"/><div className="sk-row">{[0,1,2,3].map(i=><div key={i} className="skeleton sk-card"/>)}</div><div className="skeleton sk-block"/></div>}
  {demoShown&&<div className="ui-alert ui-alert-demo" role="note"><span className="ui-badge ui-badge-demo">Datos de demostración</span> Algunos valores de {reservoirName} son de demostración o simulados; no los use para decisiones operativas.</div>}
  {bundle&&bundle.partial.length>0&&<p className="hx-note" role="status">Algunas secciones no respondieron ({bundle.partial.join(', ')}). Se muestra el resto de la información publicada.</p>}

  {bundle&&s&&view==='hermes-resumen'&&<>
   <article className="hx-hero">
    <div className="hx-hero-head"><div><p className="hx-eyebrow">Estado publicado</p><h2>{reservoirName}</h2><p className="hx-muted">{s.embalse?.region}{s.embalse?.area_referencia_km2?` · área de referencia ${fmt(s.embalse.area_referencia_km2)} km²`:''}</p></div><LevelChip value={s.estado_general}/></div>
    {s.sintesis&&<p className="hx-synthesis">{s.sintesis}</p>}
   </article>
   <article className="hx-card hx-select-map"><div className="hx-card-head"><div><h3>Seleccione el embalse en el mapa</h3><p className="hx-fine">Imagen satelital, última composición RGB de HERMES y contorno del espejo de agua. El selector superior y el mapa están sincronizados.</p></div>{goto('hermes-mapa','Abrir el visor de capas')}</div>
    <ReservoirMap reservoirs={mapReservoirs} selected={active} onSelect={onReservoir}/>
   </article>
   <div className="hx-stats">
    <article><span className="hx-label">Última escena válida</span><strong>{dayLabel(s.ultima_escena_valida?.fecha)}</strong><span className="hx-muted">{ageLabel(s.ultima_escena_valida?.edad_dias)}</span></article>
    <article><span className="hx-label">Última escena recibida</span><strong>{dayLabel(s.ultima_escena?.fecha)}</strong><span className="hx-row"><QualityChip value={s.ultima_escena?.calidad}/>{s.ultima_escena?.cobertura_pct!=null&&<span className="hx-muted">{fmt(s.ultima_escena.cobertura_pct,'%')} % despejado</span>}</span></article>
    <article><span className="hx-label">Alertas activas</span><strong>{activeAlerts.length}</strong>{goto('hermes-alertas',activeAlerts.length?'Revisar alertas':'Ver histórico')}</article>
    <article><span className="hx-label">Pronóstico</span><strong>{monthLabel(forecast?.periodo)}</strong>{goto('hermes-pronostico','Ver rango esperado')}</article>
   </div>
   <article className="hx-card"><div className="hx-card-head"><div><h3>Indicadores clave</h3><p className="hx-fine">Valores de la última escena válida. La síntesis de arriba y las series usan el valor mensual.</p></div>{goto('hermes-indicadores',`Ver los ${indicators.length} indicadores`)}</div>
    <div className="hx-key">{KEY_VARIABLES.map(id=>indicators.find(i=>i.variable===id)).filter((i):i is Indicator=>!!i).map(i=><Kpi key={i.variable} label={nameOf(i.variable,i.nombre)} indicator={i} version={modelVersion(i.variable,i.fecha)}><LevelChip value={i.nivel}/><TypeChip value={i.tipo_dato}/></Kpi>)}</div>
   </article>
   {q&&<article className="hx-card"><div className="hx-card-head"><h3>Calidad de la observación</h3><span className="hx-muted">Todo el periodo publicado</span></div>
    <QualityBar valid={q.meses_validos} partial={q.meses_parciales} invalid={q.meses_no_validos}/>
    <dl className="hx-dl"><div><dt>Meses con escenas</dt><dd>{fmt(q.meses_con_escenas)}</dd></div><div><dt><span className="hx-dot-key hx-ok"/>Válidos</dt><dd>{fmt(q.meses_validos)}</dd></div><div><dt><span className="hx-dot-key hx-warn"/>Parciales</dt><dd>{fmt(q.meses_parciales)}</dd></div><div><dt><span className="hx-dot-key hx-bad"/>No válidos</dt><dd>{fmt(q.meses_no_validos)}</dd></div><div><dt>Cobertura válida mediana</dt><dd>{withUnit(q.cobertura_valida_mediana_pct,'%')}</dd></div><div><dt>Espejo de agua mediano</dt><dd>{withUnit(q.area_agua_s2_mediana_validos_km2,'km2')}</dd></div><div><dt>Cuenca aportante</dt><dd>{withUnit(q.cuenca_km2,'km2')}</dd></div><div><dt>Resolución</dt><dd>{q.escala_m?q.escala_m+' m':'—'}</dd></div></dl>
    <p className="hx-fine">Válido: al menos 90 % del dominio despejado · Parcial: 60–90 % · No válido: menos de 60 %.</p>
   </article>}
   <nav className="hx-next" aria-label="Continuar por sección">{HERMES_VIEWS.filter(v=>v.id!=='hermes-resumen').map(v=><button type="button" key={v.id} onClick={()=>onNavigate(v.id)}><strong>{v.label} <span aria-hidden="true">→</span></strong><span>{v.description}</span></button>)}</nav>
  </>}

  {bundle&&s&&view==='hermes-indicadores'&&<>
   <p className="hx-note">NDTI y NDCI son índices relativos sin calibrar: comparan meses de un mismo embalse, no expresan concentración. Los valores «Estimado, sin calibrar» usan coeficientes de literatura sin muestras de campo.</p>
   {groupedIndicators.length?<div className="hx-groups">{groupedIndicators.map(g=><section key={g.group} className="hx-group" style={{flex:g.items.length>=3?'1 1 100%':`${g.items.length} 1 ${g.items.length*250+(g.items.length-1)*12}px`}} aria-labelledby={'grp-'+g.group}><h3 id={'grp-'+g.group}>{GROUPS[g.group]}</h3><div className="hx-indicators">{g.items.map(i=>{const info=variables.get(i.variable);return <article key={i.variable} className="hx-indicator">
    <Kpi bare label={nameOf(i.variable,i.nombre)} indicator={i} version={modelVersion(i.variable,i.fecha)}><QualityChip value={i.calidad}/><LevelChip value={i.nivel}/><TypeChip value={i.tipo_dato}/></Kpi>
    {info?.simple&&<p>{info.simple}</p>}
    {i.z_robusto!=null&&<span className="hx-fine">z robusto {fmt(i.z_robusto)}</span>}
    <button type="button" className="hx-link" onClick={()=>{setVariable(i.variable);onNavigate('hermes-series');}}>Ver su serie <span aria-hidden="true">→</span></button>
   </article>;})}</div></section>)}</div>:<p className="hx-empty">HERMES no publicó indicadores para este embalse.</p>}
  </>}

  {bundle&&view==='hermes-series'&&<article className="hx-card">
   <div className="hx-controls"><label className="hx-field" htmlFor="hermes-variable">Variable<select id="hermes-variable" value={variable} onChange={e=>setVariable(e.target.value)}>{seriesVariables.map(g=><optgroup key={g.group} label={GROUPS[g.group]}>{g.items.map(id=><option key={id} value={id}>{nameOf(id)}</option>)}</optgroup>)}</select></label>{yearSelect('hermes-year-series')}<button type="button" className="hx-button" onClick={downloadCsv} disabled={!seriesRows.length}>Descargar CSV</button></div>
   {variables.get(variable)?.simple&&<p className="hx-muted">{variables.get(variable)?.simple}</p>}
   {(()=>{const valid=seriesRows.filter(r=>r.calidad==='valido'&&r.valor!=null);const last=seriesRows.filter(r=>r.calidad!=='no_valido'&&r.valor!=null).at(-1);const unit=seriesRows[0]?.unidad;const vals=valid.map(r=>r.valor as number);return <dl className="hx-dl hx-dl-inline"><div><dt>Meses</dt><dd>{seriesRows.length}</dd></div><div><dt>Válidos</dt><dd>{valid.length}</dd></div><div><dt>Último valor</dt><dd>{last?withUnit(last.valor,unit)+' · '+monthLabel(last.fecha):'—'}</dd></div><div><dt>Mínimo válido</dt><dd>{vals.length?withUnit(Math.min(...vals),unit):'—'}</dd></div><div><dt>Máximo válido</dt><dd>{vals.length?withUnit(Math.max(...vals),unit):'—'}</dd></div></dl>;})()}
   <div className="hx-chart-wrap" role="region" tabIndex={0} aria-label="Gráfica de la serie, desplazable"><SeriesChart rows={seriesRows} unit={seriesRows[0]?.unidad} label={nameOf(variable)}/></div>
   <p className="hx-legend"><span><i className="hx-dot-key hx-accent"/>Válido</span><span><i className="hx-dot-key hx-hollow"/>Parcial</span><span><i className="hx-tick-key"/>Sin dato válido (no se interpola)</span></p>
   <div className="hx-table-wrap" role="region" tabIndex={0} aria-label="Tabla de la serie, desplazable"><table className="hx-table"><caption className="p-sr-only">Registros mensuales de {nameOf(variable)}</caption><thead><tr><th scope="col">Mes</th><th scope="col" className="hx-num">Valor</th><th scope="col">Calidad</th><th scope="col" className="hx-num">Cobertura</th><th scope="col" className="hx-num">Escenas</th><th scope="col">Nota</th></tr></thead>
    <tbody>{seriesRows.length?seriesRows.slice().reverse().map(r=><tr key={r.fecha} className={r.calidad==='no_valido'?'hx-row-muted':''}><td><time dateTime={r.fecha}>{monthLabel(r.fecha)}</time></td><td className="hx-num">{r.calidad==='no_valido'?'—':withUnit(r.valor,r.unidad)}</td><td><QualityChip value={r.calidad}/></td><td className="hx-num">{r.cobertura_pct==null?'—':fmt(r.cobertura_pct,'%')+' %'}</td><td className="hx-num">{r.n_escenas??'—'}</td><td className="hx-wrap">{r.nota||'—'}</td></tr>):<tr><td colSpan={6}>No hay registros en este periodo.</td></tr>}</tbody></table></div>
   <p className="hx-fine">Fuente de los registros: {seriesRows[0]?.fuente??'HERMES'} · versión {seriesRows.at(-1)?.version??'—'}. Los registros «No válido» no se deben tratar como mediciones.</p>
  </article>}

  {view==='hermes-mapa'&&active&&<article className="hx-card hx-map-card">
   <div className="hx-card-head"><p className="hx-muted">Elija la capa (RGB, NDWI, NDTI, NDCI, SST estimado o clasificador), el mes y la opacidad. El contorno del agua, la cuenca y la presa se activan desde el panel del mapa.</p><a className="hx-link" href={`/explorar?embalse=${encodeURIComponent(active)}#mapa`}>Abrir en el visor completo <span aria-hidden="true">→</span></a></div>
   <iframe key={active} className="hx-map-frame" src={`/explorar?embalse=${encodeURIComponent(active)}&embed=1&seccion=1#mapa`} title={`Mapa y capas publicadas por HERMES para ${reservoirName}`} loading="lazy"/>
  </article>}

  {bundle&&view==='hermes-alertas'&&<>
   {activeAlerts.length?<div className="hx-alert-list">{activeAlerts.map((a,i)=><article key={i} className={'hx-alert-card hx-border-'+(LEVEL[a.nivel??'']?.[1]??'neutral')}><span className="hx-row"><LevelChip value={a.nivel}/><span className="hx-muted">{dayLabel(a.fecha)}</span></span><strong>{nameOf(a.variable)}: {withUnit(a.valor,a.unidad)}</strong>{a.mensaje&&<p>{a.mensaje}</p>}</article>)}</div>
    :<div className="hx-ok-state" role="status"><strong>Sin alertas activas en {reservoirName}.</strong> Los últimos valores evaluados están dentro de lo habitual para este embalse.</div>}
   <article className="hx-card"><div className="hx-card-head"><h3>Histórico de alertas</h3>{yearSelect('hermes-year-alerts')}</div>
    <p className="hx-muted">{history.filter(a=>a.nivel==='alerta').length} en nivel alerta · {history.filter(a=>a.nivel==='atencion').length} en atención · {history.length} en total.</p>
    <div className="hx-table-wrap" role="region" tabIndex={0} aria-label="Histórico de alertas, desplazable"><table className="hx-table"><thead><tr><th scope="col">Fecha</th><th scope="col">Variable</th><th scope="col" className="hx-num">Valor</th><th scope="col" className="hx-num">z robusto</th><th scope="col">Nivel</th></tr></thead><tbody>{history.length?history.map((a,i)=><tr key={i}><td><time dateTime={a.fecha}>{dayLabel(a.fecha)}</time></td><td>{nameOf(a.variable)}</td><td className="hx-num">{withUnit(a.valor,a.unidad)}</td><td className="hx-num">{fmt(a.z_robusto)}</td><td><LevelChip value={a.nivel}/></td></tr>):<tr><td colSpan={5}>No hay alertas registradas en este periodo.</td></tr>}</tbody></table></div>
   </article>
   {bundle.alerts.metodo&&<article className="hx-card hx-method"><h3>Cómo se calculan</h3><dl className="hx-dl"><div><dt>Método</dt><dd>{bundle.alerts.metodo.nombre??'—'}</dd></div><div><dt>Fórmula</dt><dd><code>{bundle.alerts.metodo.formula??'—'}</code></dd></div><div><dt>Umbrales</dt><dd>Atención desde z = {fmt(bundle.alerts.metodo.umbral_atencion)} · alerta desde z = {fmt(bundle.alerts.metodo.umbral_alerta)}</dd></div><div><dt>Base</dt><dd>{bundle.alerts.metodo.base??'—'} · mínimo {bundle.alerts.metodo.n_minimo??'—'} observaciones</dd></div><div><dt>Referencia</dt><dd>{bundle.alerts.metodo.referencia??'—'}</dd></div></dl>{bundle.alerts.metodo.nota&&<p className="hx-fine">{bundle.alerts.metodo.nota}</p>}</article>}
  </>}

  {bundle&&view==='hermes-pronostico'&&<>
   <article className="hx-card"><div className="hx-card-head"><h3>Rango esperado para {monthLabel(forecast?.periodo)}</h3><span className="hx-muted">{forecast?.n_referencia?`Basado en ${forecast.n_referencia} meses válidos anteriores`:''}</span></div>
    {forecast?.rangos&&Object.keys(forecast.rangos).length?<div className="hx-forecast">{Object.entries(forecast.rangos).map(([id,[lo,hi]])=>{const unit=indicators.find(i=>i.variable===id)?.unidad??bundle.monthly.find(r=>r.variable===id)?.unidad;const obs=latestEntry?.observado?.[id];const inside=obs!=null&&obs>=lo&&obs<=hi;const pos=(v:number)=>Math.min(100,Math.max(0,(v-(lo-(hi-lo)*.5))*100/((hi-lo)*2||1)));return <div key={id}>
     <span className="hx-label">{nameOf(id)}</span><strong>{fmt(lo,unit)} a {fmt(hi,unit)} <small>{unitLabel(unit)}</small></strong>
     <div className="hx-range" aria-hidden="true"><span className="hx-range-band" style={{left:pos(lo)+'%',width:pos(hi)-pos(lo)+'%'}}/>{obs!=null&&<span className={'hx-range-dot'+(inside?'':' hx-out')} style={{left:pos(obs)+'%'}}/>}</div>
     <span className="hx-muted">{obs!=null?`Último observado (${monthLabel(latestEntry?.fecha)}): ${withUnit(obs,unit)} · ${inside?'dentro':'fuera'} del rango vigente`:'Sin observación reciente para comparar'}</span>
    </div>;})}</div>:<p className="hx-empty">HERMES no publicó un pronóstico para este embalse.</p>}
   </article>
   <div className="hx-stats">
    <article><span className="hx-label">Aciertos del pronóstico</span><strong>{bundle.bitacora.desempeno?.aciertos??'—'} / {bundle.bitacora.desempeno?.evaluaciones??'—'}</strong><span className="hx-muted">{bundle.bitacora.desempeno?.tasa!=null?fmt(bundle.bitacora.desempeno.tasa*100,'%')+' % de verificaciones dentro del rango':''}</span></article>
    <article className="hx-span-3"><span className="hx-label">Método</span><strong className="hx-strong-text">{bundle.bitacora.metodo?.nombre??'—'}</strong><span className="hx-muted"><code>{bundle.bitacora.metodo?.formula}</code></span>{bundle.bitacora.metodo?.nota&&<span className="hx-fine">{bundle.bitacora.metodo.nota}</span>}</article>
   </div>
   <article className="hx-card"><div className="hx-card-head"><h3>Bitácora de verificación</h3>{yearSelect('hermes-year-log')}</div>
    <div className="hx-table-wrap" role="region" tabIndex={0} aria-label="Bitácora, desplazable"><table className="hx-table"><thead><tr><th scope="col">Mes</th><th scope="col">Resultado</th><th scope="col">Detalle por variable</th><th scope="col">Lectura publicada</th></tr></thead><tbody>{entries.length?entries.map(e=><tr key={e.fecha}><td><time dateTime={e.fecha}>{monthLabel(e.fecha)}</time></td><td>{e.evaluados?<Chip tone={e.aciertos===e.evaluados?'ok':'warn'}>{e.aciertos}/{e.evaluados} dentro</Chip>:<Chip tone="neutral">Sin evaluar</Chip>}</td><td className="hx-wrap">{Object.entries(e.observado??{}).map(([id,v])=>{const range=e.esperado?.[id];const ok=e.verificacion?.[id];return <span key={id} className="hx-verify">{ok===true?'✓':ok===false?'✗':'·'} {nameOf(id)}: {fmt(v)}{range?` (esperado ${fmt(range[0])} a ${fmt(range[1])})`:''}</span>;})}</td><td className="hx-wrap">{e.texto??'—'}</td></tr>):<tr><td colSpan={4}>No hay entradas en este periodo.</td></tr>}</tbody></table></div>
   </article>
  </>}
 </section>;
}
