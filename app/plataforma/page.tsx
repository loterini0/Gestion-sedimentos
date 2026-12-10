'use client';
import { lazy, Suspense, useEffect, useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import TeamAdministrationPanel from '../../components/j3/TeamAdministrationPanel';
import DeliveryAdministrationPanel from '../../components/j3/DeliveryAdministrationPanel';
import AppearanceControl from '../../components/j3/AppearanceControl';
import AccessibilityPanel from '../../components/j3/AccessibilityPanel';
import { IndicatorGuide } from '../../components/j3/ResultInformation';
import { consultationSearch, monthAvailability, readConsultation, VARIABLE_HELP } from '../../lib/platform/presentation';
import { chooseReservoir, type ReservoirOption } from '../../lib/platform/reservoir-selection';
import {plotDomain} from '../../lib/platform/scientific-view';
import { Activity, ArrowDownToLine, Bell, CalendarRange, Database, Gauge, KeyRound, LayoutDashboard, Layers, LineChart, Map as MapIcon, MapPinned, Menu, Satellite, Users } from 'lucide-react';
import HermesTeamPanel, { HERMES_VIEWS, isHermesView } from '../../components/j3/HermesTeamPanel';
const MapPanel = lazy(() => import('../../components/j3/MapPanel'));
const ScientificWorkspace = lazy(() => import('../../components/j3/ScientificWorkspace'));
import bundle from '../../public/platform-demo/amani.json';
import { VARIABLES, parseObservations, presentObservation, type Variable, type Observation } from '../../lib/platform/contract';
import './platform.css';
const demo=parseObservations(bundle.observations).map(presentObservation);
const dateLabel=(date:string)=>new Date(date+'T12:00:00Z').toLocaleDateString('es-CO',{month:'short',year:'numeric',timeZone:'UTC'});
const number=(value:number|null)=>value===null?'Sin dato válido':value.toLocaleString('es-CO',{maximumFractionDigits:3});
interface Session {email:string;role:string;can_export:boolean;reservoirs:string[]}
const DELIVERY_VIEWS=['observed','map','series','data'];
const HERMES_ICONS={'hermes-resumen':LayoutDashboard,'hermes-indicadores':Gauge,'hermes-series':LineChart,'hermes-mapa':MapIcon,'hermes-alertas':Bell,'hermes-pronostico':CalendarRange};
const ROLE_LABEL:Record<string,string>={consulta:'Consulta',investigador:'Investigador',administrador:'Administrador'};
const RESERVOIR_LABEL:Record<string,string>={amani:'Amaní',betania:'Betania'};
/** Títulos del espacio del equipo en producción: datos HERMES, entregas privadas y cuenta. */
const VIEW_TEXT:Record<string,{group:string;title:string;description:string}>={
  ...Object.fromEntries(HERMES_VIEWS.map(v=>[v.id,{group:'Datos publicados · HERMES',title:v.title,description:v.description}])),
  observed:{group:'Entregas del equipo',title:'Resumen de la entrega',description:'Última entrega privada de procesamiento: fuente, escenas inventariadas, productos y advertencias.'},
  map:{group:'Entregas del equipo',title:'Mapa de la entrega',description:'Productos espaciales de la entrega seleccionada sobre el mapa.'},
  series:{group:'Entregas del equipo',title:'Evolución de entregas',description:'Series de las entregas privadas mes a mes, con su calidad y versión activa.'},
  data:{group:'Entregas del equipo',title:'Procedencia y archivos',description:'Inventario, comprobación técnica y descarga de originales según sus permisos.'},
  cuenta:{group:'Cuenta',title:'Mi acceso',description:'Su cuenta, los embalses autorizados y lo que puede hacer en la plataforma.'},
  admin:{group:'Cuenta',title:'Administración del proyecto',description:'Gestiona las cuentas autorizadas y las entregas del proyecto.'},
};
const PRODUCTION_VIEWS=Object.keys(VIEW_TEXT);
function Chart({rows}:{rows:Observation[]}) {
  const values=rows.filter(r=>r.valor!==null).map(r=>r.valor!);
  if (!values.length) return <p className="p-empty">No hay valores válidos para este periodo.</p>;
  const {min:lo,max:hi}=plotDomain(values),span=hi-lo;
  const points=rows.map((r,i)=>({x:55+i*630/Math.max(rows.length-1,1),y:r.valor===null?null:130-(r.valor-lo)*90/span,row:r}));
  const segments:string[]=[];let segment='';
  for(const point of points){if(point.y===null){if(segment)segments.push(segment);segment='';}else segment+=`${point.x},${point.y} `;}
  if(segment)segments.push(segment);
  return <svg className="p-chart" viewBox="0 0 740 195" role="img" aria-label="Serie temporal; los valores parciales y no válidos aparecen como vacíos" aria-describedby="series-caption">
    {[40,85,130].map((y,i)=><g key={y}><line x1="55" y1={y} x2="685" y2={y} stroke="var(--p-line)"/><text x="45" y={y+5} textAnchor="end">{(hi-i*span/2).toFixed(2)}</text></g>)}
    {segments.map((s,i)=><polyline key={i} points={s.trim()} fill="none" stroke="var(--p-accent)" strokeWidth="3"/>)}
    {points.map(p=><g key={p.row.fecha}>{p.y!==null?<circle cx={p.x} cy={p.y} r="6" fill="var(--p-accent)"><title>{p.row.fecha}: {p.row.valor} {p.row.unidad}</title></circle>:<text x={p.x} y="100" textAnchor="middle" fill="var(--p-muted)">Sin dato válido</text>}<text x={p.x} y="170" textAnchor="middle">{dateLabel(p.row.fecha)}</text></g>)}
  </svg>;
}
export default function PlatformPage({externalHost=false}:{externalHost?:boolean}={}) {
  const [initial]=useState(()=>readConsultation(externalHost&&typeof window!=='undefined'?window.location.search:'',Array.from(new Set(demo.map(r=>r.fecha))).sort()));
  const [tab,setTab]=useState(()=>{
    if(!externalHost||typeof window==='undefined')return initial.tab;
    const hash=decodeURIComponent(window.location.hash.slice(1));
    if(PRODUCTION_VIEWS.includes(hash))return hash;
    // Enlaces compartidos anteriores (?vista=) abren la entrega correspondiente.
    return new URLSearchParams(window.location.search).has('vista')?initial.tab:'hermes-resumen';
  });
  const [hermesReservoir,setHermesReservoir]=useState('');
  const [source,setSource]=useState<'demo'|'equipo'|'procesamiento'>(externalHost?'procesamiento':'demo');
  const [accountOpen,setAccountOpen]=useState(false);
  const heading=useRef<HTMLHeadingElement>(null);
  function navigate(view:string){
    setTab(view);
    if(externalHost&&window.location.hash.slice(1)!==view)window.history.pushState(null,'',window.location.pathname+window.location.search+'#'+view);
    requestAnimationFrame(()=>{heading.current?.focus();window.scrollTo({top:0});});
  }
  useEffect(()=>{
    if(!externalHost)return;
    const sync=()=>{const hash=decodeURIComponent(window.location.hash.slice(1));setTab(PRODUCTION_VIEWS.includes(hash)?hash:'hermes-resumen');};
    window.addEventListener('popstate',sync);window.addEventListener('hashchange',sync);
    return()=>{window.removeEventListener('popstate',sync);window.removeEventListener('hashchange',sync);};
  },[externalHost]);
  const [variable,setVariable]=useState<Variable>(initial.variable);
  const [date,setDate]=useState(initial.date);
  const [rows,setRows]=useState<Observation[]>(externalHost?[]:demo);
  const [reservoirs,setReservoirs]=useState<ReservoirOption[]>(externalHost?[]:[{...bundle.reservoir,manifest_url:'/j2-data/manifest.json'}]);
  const [reservoirId,setReservoirId]=useState(externalHost?'':bundle.reservoir.id);
  const [datasetBusy,setDatasetBusy]=useState(externalHost);
  const datasetRequest=useRef<AbortController|null>(null);
  const [session,setSession]=useState<Session|null>(null);
  const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const [showLogin,setShowLogin]=useState(false);
  const [shareStatus,setShareStatus]=useState('');
  const selectedRows=rows.filter(r=>r.variable===variable);
  const dates=Array.from(new Set(rows.map(r=>r.fecha))).sort();
  const activeReservoir=reservoirs.find(r=>r.id===reservoirId);
  async function shareConsultation(){
    const url=new URL('/plataforma'+consultationSearch(tab,variable,date,reservoirId),window.location.origin);
    window.history.replaceState(null,'',url);
    try{await navigator.clipboard.writeText(url.href);setShareStatus('Enlace copiado. Solo pueden abrirlo las cuentas autorizadas.');}
    catch{setShareStatus('La consulta está guardada en la dirección de esta página. Puede copiarla desde su navegador.');}
  }
  const currentSession=useCallback(async(signal?:AbortSignal)=>{
    const response=await fetch('/api/v1/session',{credentials:'same-origin',cache:'no-store',signal});
    const body=await response.json() as {error:string;user:Session};
    if(!response.ok)throw Error(body.error);
    return body.user;
  },[]);
  async function teamData(signal?:AbortSignal,preferred?:string|null,knownSession?:Session){
      let nextSession=knownSession;
      if(!nextSession){const response=await fetch('/api/v1/session',{credentials:'same-origin',cache:'no-store',signal});const body=await response.json() as {error:string;user:Session};if(!response.ok)throw Error(body.error);nextSession=body.user as Session;}
      const catalogResponse=await fetch('/api/v1/embalses',{credentials:'same-origin',cache:'no-store',signal});
      const catalog=await catalogResponse.json() as {error:string;items:ReservoirOption[]};if(!catalogResponse.ok||!Array.isArray(catalog.items))throw Error(catalog.error||'Catálogo no disponible.');
      const choice=chooseReservoir(catalog.items,nextSession.reservoirs,preferred);
      const result=await Promise.all((Object.keys(VARIABLES) as Variable[]).map(async value=>{
        const result=await fetch(`/api/v1/series?embalse=${encodeURIComponent(choice.selected.id)}&variable=${value}`,{credentials:'same-origin',cache:'no-store',signal});
        const data=await result.json() as {error:string;items:Observation[]};if(!result.ok)throw Error(data.error);return data.items;
      }));
      const received=result.flat();
      if(received.some(row=>row.embalse!==choice.selected.id))throw Error('La serie recibida no corresponde al embalse seleccionado.');
      return {rows:received.length?parseObservations(received):[],session:nextSession,...choice};
  }
  const applyDataset=useCallback((data:Awaited<ReturnType<typeof teamData>>,requestedDate?:string)=>{
    const availableDates=Array.from(new Set(data.rows.map(r=>r.fecha))).sort();
    setRows(data.rows);setSession(data.session);setReservoirs(data.options);setReservoirId(data.selected.id);setDate(requestedDate&&availableDates.includes(requestedDate)?requestedDate:availableDates.at(-1)??'');setDatasetBusy(false);setShareStatus('');
  },[]);
  useEffect(()=>{
    if(!externalHost)return;
    const controller=new AbortController();datasetRequest.current=controller;
    currentSession(controller.signal).then(user=>{if(!controller.signal.aborted){setSession(user);setDatasetBusy(false);setSource('procesamiento');}}).catch(()=>{if(!controller.signal.aborted)window.location.replace('/login');});
    return()=>{controller.abort();datasetRequest.current?.abort();};
  },[externalHost,currentSession]);
  async function changeReservoir(id:string){
    if(!reservoirs.some(r=>r.id===id)||id===reservoirId)return;
    datasetRequest.current?.abort();const controller=new AbortController();datasetRequest.current=controller;setDatasetBusy(true);setError('');
    try{const data=await teamData(controller.signal,id);if(!controller.signal.aborted)applyDataset(data,date);}
    catch(e){if(!controller.signal.aborted){setError(e instanceof Error?e.message:'No se pudo cargar el embalse.');setDatasetBusy(false);}}
  }
  async function login(event:React.FormEvent){
    event.preventDefault();setBusy(true);setError('');
    try{
      const response=await fetch('/api/v1/login',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})});
      const body=await response.json() as {error:string};if(!response.ok)throw Error(body.error);
      if(externalHost){setSession(await currentSession());setDatasetBusy(false);setSource('procesamiento');}else{const data=await teamData();applyDataset(data,date);}setPassword('');setShowLogin(false);
    }catch(e){setError(e instanceof Error?e.message:'No se pudo iniciar sesión.');}finally{setBusy(false);}
  }
  async function logout(){try{const response=await fetch('/api/v1/logout',{method:'POST',credentials:'same-origin'});if(!response.ok)throw Error();setSession(null);setRows(demo);setPassword('');setError('');if(externalHost)window.location.replace('/');}catch{setError('No se pudo cerrar la sesión. Inténtelo de nuevo.');}}
  async function download(){
    setError('');try{const response=await fetch(`/api/v1/exportar?embalse=${encodeURIComponent(reservoirId)}&variable=${variable}`,{credentials:'same-origin'});if(!response.ok){const body=await response.json() as {error:string;user:Session};throw Error(body.error);}const blob=await response.blob();const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`${reservoirId}-${variable}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){setError(e instanceof Error?e.message:'Error de descarga.');}
  }
  // El host externo utiliza el mismo espacio de trabajo que el entorno interno.
  // Los productos recibidos se muestran desde ScientificWorkspace, sin incrustar un dashboard externo.
  return <div className="platform">
    <a className="p-skip" href="#contenido">Saltar al contenido</a>
    <aside className="p-sidebar" aria-label="Navegación y cuenta">
      <div className="p-sidebar-heading"><Link href="/" className="p-brand"><Layers size={21} aria-hidden="true"/><span>Gestión de sedimentos<small>UNAL Sede Manizales</small></span></Link><AccessibilityPanel/><button type="button" className="p-account-toggle" aria-expanded={accountOpen} aria-controls="cuenta-apariencia" aria-label="Cuenta y apariencia" onClick={()=>setAccountOpen(v=>!v)}><Menu size={18} aria-hidden="true"/></button></div>
      <nav className="p-navigation" aria-label="Secciones de la plataforma">{(externalHost?[
        {label:'DATOS PUBLICADOS · HERMES',items:HERMES_VIEWS.map(v=>({id:v.id as string,label:v.label,icon:HERMES_ICONS[v.id]}))},
        {label:'ENTREGAS DEL EQUIPO',items:[{id:'observed',label:'Resumen de la entrega',icon:Satellite},{id:'map',label:'Mapa de la entrega',icon:MapPinned},{id:'series',label:'Evolución de entregas',icon:Activity},{id:'data',label:'Procedencia y archivos',icon:Database}]},
        {label:'CUENTA',items:[{id:'cuenta',label:'Mi acceso',icon:KeyRound},...(session?.role==='administrador'?[{id:'admin',label:'Administración',icon:Users}]:[])]},
      ]:[{label:'CONSULTA',items:[{id:'observed',label:'Observación satelital',icon:Satellite},{id:'map',label:'Visor geográfico',icon:MapPinned},{id:'series',label:'Evolución temporal',icon:Activity},{id:'data',label:'Datos y acceso',icon:Database},...(session?.role==='administrador'?[{id:'admin',label:'Administración',icon:Users}]:[])]}]).flatMap(group=>[<p key={group.label} className="p-nav-label">{group.label}</p>,...group.items.map(item=><button type="button" key={item.id} aria-current={tab===item.id?'page':undefined} className={tab===item.id?'active':''} aria-controls="contenido" onClick={()=>navigate(item.id)}><item.icon size={17} aria-hidden="true"/>{item.label}</button>)])}</nav>
      <div id="cuenta-apariencia" className={`p-sidebar-foot${accountOpen?' is-open':''}`}><AppearanceControl/>{session?<div className="p-user"><span>{session.email} · {session.role}</span><button type="button" onClick={logout}>Cerrar sesión</button></div>:<button type="button" className="p-team-access" onClick={()=>setShowLogin(v=>!v)}>Acceso del equipo</button>}</div>
    </aside>
    <main className="p-content" id="contenido" tabIndex={-1} aria-labelledby="page-title">{(()=>{const text=externalHost?VIEW_TEXT[tab]:undefined;const title=text?.title??(tab==='observed'?'Observación satelital':tab==='map'?'Visor geográfico':tab==='series'?'Evolución temporal':tab==='admin'?'Administración del proyecto':'Productos y acceso');const description=text?.description??(tab==='observed'?'Consulta los productos satelitales recibidos, sus capas, indicadores, series y ficha técnica.':tab==='map'?'Explora la información espacial y las capas disponibles para cada embalse.':tab==='series'?'Consulta el comportamiento temporal de los indicadores y su calidad.':tab==='admin'?'Gestiona las cuentas autorizadas y las entregas del proyecto.':'Consulta la procedencia, disponibilidad y permisos de los productos.');return <><h1 id="page-title" className="p-sr-only" ref={heading} tabIndex={-1}>{title}</h1><header className="p-workspace-heading"><div><p className="p-workspace-eyebrow">{text?text.group.toUpperCase():<>PLATAFORMA DE INVESTIGACIÓN <span>·</span> ESPACIO DEL EQUIPO</>}</p><h2>{title}</h2><p>{description}</p></div><span className="p-workspace-context">{!externalHost?<>Gestión de sedimentos <b> / </b> {activeReservoir?.name??'Catálogo de embalses'}</>:isHermesView(tab)?<>Datos HERMES <b> / </b> {RESERVOIR_LABEL[hermesReservoir]??'Embalse'}</>:DELIVERY_VIEWS.includes(tab)?<>Entregas <b> / </b> Producción</>:<>Cuenta <b> / </b> {ROLE_LABEL[session?.role??'']??'Sesión'}</>}</span></header></>;})()}
    {externalHost&&session&&DELIVERY_VIEWS.includes(tab)&&<div className="p-data-source" role="note"><span>ENTORNO DE PRODUCCIÓN</span><strong>Entregas privadas de procesamiento · separadas de los datos públicos de HERMES</strong></div>}
    {externalHost&&session&&isHermesView(tab)&&<HermesTeamPanel view={tab} authorized={session.reservoirs} reservoir={hermesReservoir} onReservoir={setHermesReservoir} onNavigate={navigate}/>}
    {externalHost&&session&&tab==='cuenta'&&<section className="hx-account" aria-label="Su cuenta y permisos">
      <article className="hx-card"><h3>Su cuenta</h3><dl className="hx-dl hx-dl-one"><div><dt>Correo</dt><dd>{session.email}</dd></div><div><dt>Rol</dt><dd>{ROLE_LABEL[session.role]??session.role}</dd></div><div><dt>Embalses autorizados</dt><dd className="hx-row">{session.reservoirs.length?session.reservoirs.map(id=><span key={id} className="hx-chip hx-ok">{RESERVOIR_LABEL[id]??id}</span>):'Ninguno'}</dd></div><div><dt>Descargas</dt><dd>{session.can_export?'Permitidas: CSV y archivos originales, hasta cinco exportaciones diarias.':'No habilitadas: puede consultar, pero no descargar originales.'}</dd></div></dl><button type="button" className="hx-button" onClick={logout}>Cerrar sesión</button></article>
      <article className="hx-card"><h3>Cómo está organizado este espacio</h3><ul className="hx-steps"><li><strong>Datos publicados · HERMES</strong><span>Los mismos resultados públicos del visor, separados en panorama, indicadores, series, mapa, alertas y pronóstico.</span><button type="button" className="hx-link" onClick={()=>navigate('hermes-resumen')}>Ir al panorama <span aria-hidden="true">→</span></button></li><li><strong>Entregas del equipo</strong><span>Productos privados recibidos por embalse, mes y versión, con su procedencia y archivos originales.</span><button type="button" className="hx-link" onClick={()=>navigate('observed')}>Ver la última entrega <span aria-hidden="true">→</span></button></li><li><strong>Cuenta</strong><span>Esta vista: su correo, rol, embalses autorizados y permiso de descarga{session.role==='administrador'?'. Como administrador, también gestiona cuentas y entregas en Administración':''}.</span>{session.role==='administrador'&&<button type="button" className="hx-link" onClick={()=>navigate('admin')}>Ir a Administración <span aria-hidden="true">→</span></button>}</li></ul></article>
      <article className="hx-card"><h3>Permisos por rol</h3><dl className="hx-dl hx-dl-one"><div><dt>Consulta</dt><dd>Ve los datos HERMES y las entregas de sus embalses.</dd></div><div><dt>Investigador</dt><dd>Además puede descargar CSV y originales si su cuenta tiene permiso de exportación.</dd></div><div><dt>Administrador</dt><dd>Gestiona cuentas, permisos por embalse y entregas.</dd></div></dl><p className="hx-fine">No hay registro abierto. Para ampliar sus permisos o recuperar el acceso, contacte a la administración del proyecto o use «Olvidé mi contraseña» en la página de acceso.</p></article>
    </section>}
    {source==='procesamiento'&&DELIVERY_VIEWS.includes(tab)&&(!externalHost||!!session)&&<Suspense fallback={<p role="status">Abriendo productos recibidos…</p>}><ScientificWorkspace view={tab} canExport={session?.can_export??false} preferred={reservoirId}/></Suspense>}
    <div hidden={tab==='admin'||(source!=='demo'&&source!=='equipo')}><div className="p-toolbar" role="region" aria-label="Selección de embalse y periodo"><div className="p-location"><strong>{activeReservoir?.name??'Embalses'}</strong><span>{activeReservoir?.region??'Cargando catálogo'}</span></div><label>Embalse<select aria-label="Embalse" disabled={datasetBusy} value={reservoirId} onChange={e=>changeReservoir(e.target.value)}>{!reservoirs.length&&<option value="">Cargando embalses…</option>}{reservoirs.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label><label>Mes de la serie<select aria-label="Mes de la serie" disabled={datasetBusy} value={date} onChange={e=>setDate(e.target.value)}>{dates.map(d=><option key={d} value={d}>{dateLabel(d)}</option>)}</select></label><span className="p-source" title={source==='equipo'?'Fuente: API institucional autorizada':'Fuente: datos institucionales autorizados o conjunto de demostración'}>Fuente <code>{source==='equipo'?'API institucional':'demo-1.0'}</code></span></div>
    {source==='demo'&&<div className="p-notice" role="note" aria-label="Datos de demostración" tabIndex={0}><strong>Datos de demostración.</strong><span>Valores ficticios para probar la aplicación. NDTI y B04/B03 representan indicadores relativos sin calibrar; no expresan mg/L, NTU ni cantidad de sedimentos.</span></div>}
    {!datasetBusy&&tab!=='data'&&<div className="p-availability" role="region" aria-label="Disponibilidad de la serie" tabIndex={0}><span>Meses de la serie</span><div role="group" aria-label="Elegir mes de la serie">{dates.map(d=>{const a=monthAvailability(rows,d);return <button type="button" key={d} aria-pressed={date===d} aria-label={`${dateLabel(d)}: ${a.quality.replace('_',' ')}, ${a.valid} de ${a.count} variables válidas`} onClick={()=>setDate(d)}><time dateTime={d}>{dateLabel(d)}</time><span className={'p-quality p-quality-'+a.quality}>{a.quality.replace('_',' ')} · {a.valid}/{a.count} válidas</span></button>;})}</div></div>}
    <div className="p-consultation-actions"><button type="button" onClick={shareConsultation}>Copiar enlace de consulta</button><p role="status" aria-live="polite">{shareStatus||'Los enlaces conservan embalse, sección, variable y mes. El acceso sigue siendo privado.'}</p></div>
    </div>
    {tab==='admin'&&session?.role==='administrador'&&<><TeamAdministrationPanel/><DeliveryAdministrationPanel/></>}
    {showLogin&&<form className="p-login" onSubmit={login}><h2>Acceso del equipo</h2><p>Las cuentas deben estar autorizadas por el administrador. Sin registro abierto.</p><label>Correo<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Contraseña<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label><button disabled={busy} className="p-primary">{busy?'Verificando…':'Iniciar sesión'}</button></form>}
    {error&&<p role="alert" className="p-error">{error}</p>}
    {datasetBusy&&<p className="p-loading" role="status">{externalHost&&!session?'Verificando su sesión…':'Cargando los productos del embalse…'}</p>}
    {(source==='demo'||source==='equipo')&&!datasetBusy&&tab==='observed'&&<section className="p-observation-overview" aria-label="Panorama de observación satelital"><div className="p-observation-heading"><div><p className="p-observation-kicker">PANORAMA DEL EMBALSE</p><h2>{activeReservoir?.name??'Embalse seleccionado'}</h2><p>{date?dateLabel(date):'Sin periodo disponible'} · {source==='equipo'?'Series institucionales autorizadas':'Datos de demostración'}</p></div><span className="p-observation-status">{rows.length} registros disponibles</span></div><div className="p-observation-grid">{(Object.keys(VARIABLES) as Variable[]).map(v=>{const row=rows.find(r=>r.fecha===date&&r.variable===v);return <article key={v}><span>{VARIABLES[v].label}</span><strong>{number(row?.valor??null)}</strong><span>{VARIABLES[v].unit} · {row?.calidad?.replace('_',' ')??'sin registro'}</span></article>;})}</div><p className="p-map-note">Este panorama resume el periodo seleccionado. Usa Visor geográfico para explorar las capas, Evolución temporal para analizar las series y Datos y acceso para revisar la procedencia.</p><IndicatorGuide/></section>}{(source==='demo'||source==='equipo')&&!datasetBusy&&tab==='map'&&<><div className="p-telemetry" role="region" tabIndex={0} aria-label="Indicadores del mes seleccionado"><dl className="p-metrics">{(Object.keys(VARIABLES) as Variable[]).map(v=>{const row=rows.find(r=>r.fecha===date&&r.variable===v);return <div key={v}><dt title={VARIABLE_HELP[v].meaning}>{VARIABLES[v].label}</dt><dd><strong className={row?.valor==null?'p-value-missing':''}>{number(row?.valor??null)}</strong><span className="p-unit">{VARIABLES[v].unit}</span>{row?.calidad!=='valido'&&<span className={`p-quality p-quality-${row?.calidad??'no_valido'}`}>{row?.calidad?.replace('_',' ')??'sin registro'}</span>}</dd></div>;})}</dl></div><IndicatorGuide/><Suspense fallback={<div className="p-loading" role="status">Preparando el visor geográfico…</div>}>{activeReservoir&&<MapPanel key={activeReservoir.id} date={date} rows={rows} reservoir={activeReservoir}/>}</Suspense></>}
    {(source==='demo'||source==='equipo')&&!datasetBusy&&tab==='series'&&<section className="p-series-panel"><div className="p-panel-title"><div><h2>Evolución temporal</h2><p>Los registros parciales y no válidos conservan el vacío.</p></div><label>Variable<select aria-label="Variable" value={variable} onChange={e=>setVariable(e.target.value as Variable)}>{Object.entries(VARIABLES).map(([key,v])=><option value={key} key={key}>{v.label}</option>)}</select></label></div><p className="p-series-unit">{VARIABLES[variable].label} · <span className="p-unit">{VARIABLES[variable].unit}</span></p><IndicatorGuide/><div className="p-chart-wrap" tabIndex={0} role="region" aria-label="Gráfica temporal. Puede desplazarla horizontalmente."><Chart rows={selectedRows}/></div><p className="p-chart-hint">En pantallas pequeñas, desplace la gráfica horizontalmente o consulte los valores en la tabla.</p><div className="p-table-wrap" tabIndex={0} role="region" aria-label="Tabla de la serie temporal. Puede desplazarla horizontalmente."><table><caption id="series-caption" className="p-sr-only">Valores, unidades y calidad de la variable seleccionada. Los registros sin calidad válida se muestran sin valor.</caption><thead><tr><th scope="col">Mes</th><th scope="col" className="p-numeric">Valor</th><th scope="col">Unidad</th><th scope="col">Calidad</th></tr></thead><tbody>{selectedRows.map(row=><tr key={row.fecha}><td><time dateTime={row.fecha}>{dateLabel(row.fecha)}</time></td><td className="p-numeric">{number(row.valor)}</td><td className="p-unit">{row.unidad}</td><td><span className={`p-quality p-quality-${row.calidad}`}>{row.calidad.replace('_',' ')}</span></td></tr>)}</tbody></table></div><div className="p-export"><button disabled={datasetBusy||!session?.can_export} onClick={download}><ArrowDownToLine size={15} aria-hidden="true"/> Descargar CSV autorizado</button><p>Exportación sujeta a permisos y cuota diaria.{!session?.can_export&&' La descarga requiere una cuenta con permiso de exportación.'}</p></div></section>}
    {(source==='demo'||source==='equipo')&&tab==='data'&&<section className="p-data-grid"><article><h2>Qué se está mostrando</h2><dl><dt>Imagen RGB</dt><dd>Producto del embalse {activeReservoir?.name??'seleccionado'}. Consulte la fecha de adquisición y la fuente en la ficha técnica del visor.</dd><dt>Contorno</dt><dd>Polígono del embalse seleccionado. Método y validación documentados en la ficha técnica.</dd><dt>Indicadores y series</dt><dd><span className="p-numeric">{rows.length}</span> registros, <span className="p-numeric">{new Set(rows.map(r=>r.variable)).size}</span> variables y <span className="p-numeric">{dates.length}</span> meses. {source==='equipo'?'Serie consultada desde la API institucional autorizada.':'El conjunto actual es de demostración; no corresponde al procesamiento científico definitivo.'}</dd><dt>Capa NDTI</dt><dd>{source==='equipo'?'Consulte su disponibilidad en el inventario de productos.':'Pendiente de recibir el ráster y su leyenda.'}</dd></dl></article><article><h2>Permisos del equipo</h2><dl><dt>Consulta</dt><dd>Visualización de resultados autorizados.</dd><dt>Investigador</dt><dd>Consulta y exportación si tiene permiso.</dd><dt>Administrador</dt><dd>Gestión de cuentas y publicación de datos.</dd></dl><p className="p-map-note">El acceso y la exportación requieren autorización de la administración del proyecto.</p></article></section>}
    <footer className="p-footer" tabIndex={0}>Universidad Nacional de Colombia · Sede Manizales | {externalHost&&isHermesView(tab)?'Fuente: HERMES API v1 · resultados publicados, sin recalcular en esta plataforma':externalHost&&(tab==='cuenta'||tab==='admin')?'Acceso privado · permisos asignados por la administración del proyecto':'Disponibilidad y calidad según la entrega consultada'}</footer>
    </main>
  </div>;
}
