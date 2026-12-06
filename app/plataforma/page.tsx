'use client';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import AppearanceControl from '../../components/j3/AppearanceControl';
import { Activity, ArrowDownToLine, Database, Layers, LockKeyhole, MapPinned, ShieldCheck, Smartphone } from 'lucide-react';
const MapPanel = lazy(() => import('../../components/j3/MapPanel'));
import bundle from '../../public/platform-demo/amani.json';
import { VARIABLES, parseObservations, presentObservation, type Variable, type Observation } from '../../lib/platform/contract';
import './platform.css';
const demo=parseObservations(bundle.observations).map(presentObservation);
const dateLabel=(date:string)=>new Date(date+'T12:00:00Z').toLocaleDateString('es-CO',{month:'short',year:'numeric',timeZone:'UTC'});
const number=(value:number|null)=>value===null?'Sin dato válido':value.toLocaleString('es-CO',{maximumFractionDigits:3});
interface Session {email:string;role:string;can_export:boolean;reservoirs:string[]}
function Chart({rows}:{rows:Observation[]}) {
  const values=rows.filter(r=>r.valor!==null).map(r=>r.valor!);
  if (!values.length) return <p className="p-empty">No hay valores válidos para este periodo.</p>;
  const lo=Math.min(...values),hi=Math.max(...values),span=hi-lo||1;
  const points=rows.map((r,i)=>({x:55+i*630/Math.max(rows.length-1,1),y:r.valor===null?null:130-(r.valor-lo)*90/span,row:r}));
  const segments:string[]=[];let segment='';
  for(const point of points){if(point.y===null){if(segment)segments.push(segment);segment='';}else segment+=`${point.x},${point.y} `;}
  if(segment)segments.push(segment);
  return <svg className="p-chart" viewBox="0 0 740 195" role="img" aria-label="Serie temporal; los valores parciales y no válidos aparecen como vacíos" aria-describedby="series-caption">
    {[40,85,130].map((y,i)=><g key={y}><line x1="55" y1={y} x2="685" y2={y} stroke="var(--p-line)"/><text x="45" y={y+5} textAnchor="end">{(hi-i*span/2).toFixed(2)}</text></g>)}
    {segments.map((s,i)=><polyline key={i} points={s.trim()} fill="none" stroke="var(--p-accent)" strokeWidth="3"/>)}
    {points.map(p=><g key={p.row.fecha}>{p.y!==null?<circle cx={p.x} cy={p.y} r="6" fill="var(--p-accent)"><title>{p.row.fecha}: {p.row.valor} {p.row.unidad} · demo</title></circle>:<text x={p.x} y="100" textAnchor="middle" fill="var(--p-muted)">Sin dato válido</text>}<text x={p.x} y="170" textAnchor="middle">{dateLabel(p.row.fecha)}</text></g>)}
  </svg>;
}
export default function PlatformPage({externalHost=false}:{externalHost?:boolean}={}) {
  const [tab,setTab]=useState('map');
  const heading=useRef<HTMLHeadingElement>(null);
  function navigate(view:string){setTab(view);requestAnimationFrame(()=>heading.current?.focus());}
  const [variable,setVariable]=useState<Variable>('ndti_mediana');
  const [date,setDate]=useState('2021-11-01');
  const [rows,setRows]=useState(demo);
  const [session,setSession]=useState<Session|null>(null);
  const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const [showLogin,setShowLogin]=useState(false);
  const selectedRows=rows.filter(r=>r.variable===variable);
  const dates=Array.from(new Set(rows.map(r=>r.fecha))).sort();
  async function teamData(signal?:AbortSignal){
      const response=await fetch('/api/v1/session',{credentials:'same-origin',cache:'no-store',signal});const body=await response.json() as {error:string;user:Session};if(!response.ok)throw Error(body.error);
      const nextSession=body.user as Session;
      const result=await Promise.all((Object.keys(VARIABLES) as Variable[]).map(async value=>{
        const result=await fetch(`/api/v1/series?embalse=amani&variable=${value}`,{credentials:'same-origin',cache:'no-store',signal});
        const data=await result.json() as {error:string;items:Observation[]};if(!result.ok)throw Error(data.error);return data.items;
      }));
      return {rows:parseObservations(result.flat()),session:nextSession};
  }
  useEffect(()=>{
    if(!externalHost)return;
    const controller=new AbortController();
    teamData(controller.signal).then(data=>{if(!controller.signal.aborted){setRows(data.rows);setSession(data.session);}}).catch(()=>{if(!controller.signal.aborted)window.location.replace('/login');});
    return()=>controller.abort();
  },[externalHost]);
  async function login(event:React.FormEvent){
    event.preventDefault();setBusy(true);setError('');
    try{
      const response=await fetch('/api/v1/login',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})});
      const body=await response.json() as {error:string};if(!response.ok)throw Error(body.error);
      const data=await teamData();setRows(data.rows);setSession(data.session);setPassword('');setShowLogin(false);
    }catch(e){setError(e instanceof Error?e.message:'No se pudo iniciar sesión.');}finally{setBusy(false);}
  }
  async function logout(){try{const response=await fetch('/api/v1/logout',{method:'POST',credentials:'same-origin'});if(!response.ok)throw Error();setSession(null);setRows(demo);setPassword('');setError('');if(externalHost)window.location.replace('/login');}catch{setError('No se pudo cerrar la sesión. Inténtelo de nuevo.');}}
  async function download(){
    setError('');try{const response=await fetch(`/api/v1/exportar?embalse=amani&variable=${variable}`,{credentials:'same-origin'});if(!response.ok){const body=await response.json() as {error:string;user:Session};throw Error(body.error);}const blob=await response.blob();const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`amani-${variable}-demo.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){setError(e instanceof Error?e.message:'Error de descarga.');}
  }
  return <div className="platform">
    <a className="p-skip" href="#contenido">Saltar al contenido</a>
    <header className="p-header"><Link href="/plataforma" className="p-brand"><span className="p-brand-icon"><Layers size={25} aria-hidden="true"/></span><span>Gestión de sedimentos<small>Observación de embalses · UNAL Manizales</small></span></Link><div className="p-account"><AppearanceControl/><span className="p-private"><LockKeyhole size={15} aria-hidden="true"/> Acceso privado</span>{session?<><span>{session.email} · {session.role}</span><button onClick={logout}>Cerrar sesión</button></>:<button onClick={()=>setShowLogin(v=>!v)}>Acceso del equipo</button>}</div></header>
    <div className="p-shell"><nav className="p-sidebar" aria-label="Secciones de la plataforma"><p className="p-nav-label">CONSULTA</p>{[{id:'map',label:'Visor geográfico',icon:MapPinned},{id:'series',label:'Evolución temporal',icon:Activity},{id:'data',label:'Datos y acceso',icon:Database}].map(item=><button key={item.id} aria-pressed={tab===item.id} className={tab===item.id?'active':''} aria-controls="contenido" onClick={()=>navigate(item.id)}><item.icon size={20} aria-hidden="true"/>{item.label}</button>)}<div className="p-sidebar-note"><Smartphone size={22} aria-hidden="true"/><strong>Consulta de resultados</strong><p>Explore el embalse, su evolución temporal y la procedencia de los datos.</p></div></nav>
    <main className="p-content" id="contenido" tabIndex={-1} aria-labelledby="page-title"><div className="p-title-row"><div><p className="p-eyebrow">PLATAFORMA DE INVESTIGACIÓN</p><h1 id="page-title" ref={heading} tabIndex={-1}>{tab==='map'?'Una vista del embalse':tab==='series'?'Evolución de las variables':'Procedencia y acceso'}</h1><p className="p-subtitle">Amaní · Caldas, Colombia</p></div><span className="p-demo-badge">DATOS DE DEMOSTRACIÓN</span></div>
    <div className="p-notice"><ShieldCheck size={22} aria-hidden="true"/><p><strong>Valores ficticios para probar la aplicación.</strong> NDTI y B04/B03 representan indicadores relativos sin calibrar; no expresan mg/L, NTU ni cantidad de sedimentos.</p></div>
    {showLogin&&<form className="p-login" onSubmit={login}><h2>Acceso del equipo</h2><p>Las cuentas deben estar autorizadas por el administrador. Sin registro abierto.</p><label>Correo<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Contraseña<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label><button disabled={busy} className="p-primary">{busy?'Verificando…':'Iniciar sesión'}</button></form>}
    {error&&<p role="alert" className="p-error">{error}</p>}
    <div className="p-filters"><label>Embalse<select aria-label="Embalse" defaultValue="amani"><option value="amani">Amaní</option></select></label><label>Mes de la serie<select value={date} onChange={e=>setDate(e.target.value)}>{dates.map(d=><option key={d} value={d}>{dateLabel(d)}</option>)}</select></label><span>Fuente de la serie: generación sintética · demo-1.0</span></div>
    {tab==='map'&&<><div className="p-metrics">{(Object.keys(VARIABLES) as Variable[]).map(v=>{const row=rows.find(r=>r.fecha===date&&r.variable===v);return <article key={v}><p>{VARIABLES[v].label}</p><strong>{number(row?.valor??null)}</strong><span>{VARIABLES[v].unit} · {row?.calidad==='valido'?'Demo':row?.calidad?.replace('_',' ')??'sin registro'}</span></article>;})}</div><Suspense fallback={<div className="p-loading" role="status">Preparando el visor geográfico…</div>}><MapPanel/></Suspense></>}
    {tab==='series'&&<section className="p-series-panel"><div className="p-panel-title"><div><h2>Evolución temporal</h2><p>Los registros parciales y no válidos conservan el vacío.</p></div><label>Variable<select value={variable} onChange={e=>setVariable(e.target.value as Variable)}>{Object.entries(VARIABLES).map(([key,v])=><option value={key} key={key}>{v.label}</option>)}</select></label></div><div className="p-chart-wrap" tabIndex={0} role="region" aria-label="Gráfica temporal. Puede desplazarla horizontalmente."><Chart rows={selectedRows}/></div><p className="p-chart-hint">En pantallas pequeñas, desplace la gráfica horizontalmente o consulte los valores en la tabla.</p><div className="p-table-wrap" tabIndex={0} role="region" aria-label="Tabla de la serie temporal. Puede desplazarla horizontalmente."><table><caption id="series-caption" className="p-sr-only">Valores, unidades y calidad de la variable seleccionada. Los registros sin calidad válida se muestran sin valor.</caption><thead><tr><th scope="col">Mes</th><th scope="col">Valor</th><th scope="col">Unidad</th><th scope="col">Calidad</th><th scope="col">Tipo</th></tr></thead><tbody>{selectedRows.map(row=><tr key={row.fecha}><td>{dateLabel(row.fecha)}</td><td>{number(row.valor)}</td><td>{row.unidad}</td><td>{row.calidad.replace('_',' ')}</td><td>Demo</td></tr>)}</tbody></table></div><div className="p-export"><button disabled={!session?.can_export} onClick={download}><ArrowDownToLine size={18} aria-hidden="true"/> Descargar CSV autorizado</button><p>{session?.can_export?'Exportación sujeta a permisos y cuota diaria.':'La descarga requiere una cuenta con permiso de exportación.'}</p></div></section>}
    {tab==='data'&&<section className="p-data-grid"><article><h2>Qué se está mostrando</h2><dl><dt>Imagen RGB</dt><dd>Sentinel-2 observado, 6 de agosto de 2021. Catálogo Earth Search.</dd><dt>Contorno</dt><dd>Contorno derivado de NDWI, pendiente de validación científica.</dd><dt>Indicadores y series</dt><dd>20 registros sintéticos, cinco variables y cuatro meses. No corresponden al procesamiento científico definitivo.</dd><dt>Capa NDTI</dt><dd>Pendiente de recibir el ráster y su leyenda.</dd></dl></article><article><h2>Permisos del equipo</h2><dl><dt>Consulta</dt><dd>Visualización de resultados autorizados.</dd><dt>Investigador</dt><dd>Consulta y exportación si tiene permiso.</dd><dt>Administrador</dt><dd>Gestión de cuentas y publicación de datos.</dd></dl><p className="p-map-note">El acceso y la exportación requieren autorización de la administración del proyecto.</p></article></section>}
    <footer className="p-footer">Universidad Nacional de Colombia · Sede Manizales<span>Datos reales de procesamiento: pendientes de integración</span></footer>
    </main></div>
  </div>;
}
