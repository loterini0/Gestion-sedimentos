'use client';
import {lazy,Suspense,useCallback,useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {Bell,CalendarRange,ChevronRight,FolderTree,Gauge,KeyRound,Layers,LayoutDashboard,LineChart,LogOut,Map as MapIcon,Menu,ShieldCheck,Users,X} from 'lucide-react';
import AccessibilityPanel from '../../components/j3/AccessibilityPanel';
import AppearanceControl from '../../components/j3/AppearanceControl';
import HermesTeamPanel,{HERMES_VIEWS,isHermesView,type HermesView} from '../../components/j3/HermesTeamPanel';
import {ENABLED_RESERVOIRS,RESERVOIR_NAMES,isEnabledReservoir} from '../../lib/platform/reservoir-policy';
import './platform.css';

const ProvenancePanel=lazy(()=>import('../../components/j3/ProvenancePanel'));
const TeamAdministrationPanel=lazy(()=>import('../../components/j3/TeamAdministrationPanel'));
const DeliveryAdministrationPanel=lazy(()=>import('../../components/j3/DeliveryAdministrationPanel'));

/**
 * Espacio autenticado del equipo. Tres grupos de navegación:
 *  - Datos publicados · HERMES: panorama, indicadores, series, mapa, alertas y pronóstico.
 *  - Trazabilidad: «Procedencia y archivos» (fuente, modelos y versiones, descargas y entregas privadas).
 *  - Cuenta: «Mi acceso» y, para administradores, «Administración».
 * Las antiguas vistas «Resumen/Mapa/Evolución de entregas» se retiraron; sus enlaces se redirigen.
 */
type Role='consulta'|'investigador'|'administrador';
interface Session{id?:string;email:string;role:Role;can_export:boolean;reservoirs:string[]}
type View=HermesView|'procedencia'|'cuenta'|'admin';
const LEGACY:Record<string,View>={observed:'hermes-resumen',map:'hermes-mapa',series:'hermes-series',data:'procedencia',datos:'procedencia',resumen:'hermes-resumen',mapa:'hermes-mapa',indicadores:'hermes-indicadores',alertas:'hermes-alertas',pronostico:'hermes-pronostico'};
const ROLE_LABEL:Record<string,string>={consulta:'Consulta',investigador:'Investigador',administrador:'Administrador'};
const ICONS={'hermes-resumen':LayoutDashboard,'hermes-indicadores':Gauge,'hermes-series':LineChart,'hermes-mapa':MapIcon,'hermes-alertas':Bell,'hermes-pronostico':CalendarRange};
const OTHER_TEXT:Record<'procedencia'|'cuenta'|'admin',{group:string;label:string;title:string;description:string}>={
 procedencia:{group:'Trazabilidad',label:'Procedencia y archivos',title:'Procedencia y archivos',description:'De dónde viene cada dato, con qué modelo y versión se calculó, qué puede descargar y qué entregas privadas ha recibido el equipo.'},
 cuenta:{group:'Cuenta',label:'Mi acceso',title:'Mi acceso',description:'Su correo, rol, embalse autorizado y lo que su acceso desbloquea frente al explorador público.'},
 admin:{group:'Cuenta',label:'Administración',title:'Administración del proyecto',description:'Cuentas autorizadas, permisos por embalse (Amaní y Betania) y entregas de procesamiento.'},
};
function viewText(view:View){
 if(isHermesView(view)){const v=HERMES_VIEWS.find(item=>item.id===view)!;return {group:'Datos publicados · HERMES',label:v.label,title:v.title,description:v.description};}
 return OTHER_TEXT[view];
}
function parseView(raw:string,role?:Role):View{
 const value=(LEGACY[raw]??raw) as View;
 if(isHermesView(value)||value==='procedencia'||value==='cuenta')return value;
 if(value==='admin'&&role==='administrador')return value;
 return 'hermes-resumen';
}
const initials=(email:string)=>email.split('@')[0].split(/[._-]/).filter(Boolean).slice(0,2).map(p=>p[0]!.toUpperCase()).join('')||'?';

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- el host externo pasa externalHost; la página aún no lo usa
export default function PlatformPage(_props:{externalHost?:boolean}){
 const [session,setSession]=useState<Session|null>(null);
 const [failure,setFailure]=useState('');
 const [view,setView]=useState<View>('hermes-resumen');
 const [reservoir,setReservoir]=useState<string>(ENABLED_RESERVOIRS[0]);
 const [navOpen,setNavOpen]=useState(false);
 const heading=useRef<HTMLHeadingElement>(null);
 const firstRender=useRef(true);

 useEffect(()=>{
  const controller=new AbortController();
  fetch('/api/v1/session',{credentials:'same-origin',cache:'no-store',signal:controller.signal})
   .then(async response=>{
    if(response.status===401){window.location.replace('/login'+window.location.search);return;}
    if(!response.ok)throw Error('No fue posible validar la sesión.');
    const body=await response.json() as {user:Session};
    const user=body.user;
    const allowed=user.reservoirs.filter(isEnabledReservoir);
    const params=new URLSearchParams(window.location.search);
    const requested=params.get('embalse')??'';
    setReservoir(allowed.includes(requested as typeof ENABLED_RESERVOIRS[number])?requested:allowed[0]??ENABLED_RESERVOIRS[0]);
    setView(parseView(window.location.hash.slice(1)||params.get('vista')||'',user.role));
    setSession(user);
   })
   .catch(error=>{if(!controller.signal.aborted)setFailure(error instanceof Error?error.message:'No fue posible validar la sesión.');});
  return()=>controller.abort();
 },[]);

 useEffect(()=>{
  const onHash=()=>setView(parseView(window.location.hash.slice(1),session?.role));
  window.addEventListener('hashchange',onHash);window.addEventListener('popstate',onHash);
  return()=>{window.removeEventListener('hashchange',onHash);window.removeEventListener('popstate',onHash);};
 },[session?.role]);
 // Las rutas antiguas (#observed, #map, #series, #data) se reescriben a la sección vigente.
 useEffect(()=>{if(session&&window.location.hash.slice(1)!==view)window.history.replaceState(window.history.state,'',window.location.pathname+window.location.search+'#'+view);},[session,view]);

 useEffect(()=>{
  if(!session)return;
  const text=viewText(view);
  document.title=`${text.label} · Espacio del equipo · Gestión de sedimentos`;
  if(firstRender.current){firstRender.current=false;return;}
  heading.current?.focus({preventScroll:true});
  window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.aMotion==='true'?'auto':'smooth'});
 },[view,session]);

 useEffect(()=>{
  if(!navOpen)return;
  const onKey=(event:KeyboardEvent)=>{if(event.key==='Escape')setNavOpen(false);};
  document.addEventListener('keydown',onKey);document.body.classList.add('app-nav-locked');
  return()=>{document.removeEventListener('keydown',onKey);document.body.classList.remove('app-nav-locked');};
 },[navOpen]);

 const navigate=useCallback((next:string)=>{
  const target=parseView(next,session?.role);
  setNavOpen(false);setView(target);
  if(window.location.hash.slice(1)!==target)window.history.pushState(null,'',window.location.pathname+window.location.search+'#'+target);
 },[session?.role]);

 async function logout(){
  try{await fetch('/api/v1/logout',{method:'POST',credentials:'same-origin'});}finally{window.location.replace('/');}
 }

 if(failure)return <div className="platform app-state"><div className="ui-card app-state-card" role="alert"><h1>No fue posible abrir el espacio del equipo</h1><p>{failure}</p><div className="app-state-actions"><button type="button" className="ui-button ui-button-primary" onClick={()=>window.location.reload()}>Reintentar</button><Link className="ui-button" href="/">Volver al inicio</Link></div></div></div>;
 if(!session)return <div className="platform app-state" aria-busy="true"><div className="app-state-card" role="status"><Layers size={28} aria-hidden="true" className="app-spin"/><p>Validando su sesión…</p><div className="skeleton skeleton-line"/><div className="skeleton skeleton-line short"/></div></div>;

 const allowed=session.reservoirs.filter(isEnabledReservoir);
 const text=viewText(view);
 const groups:{label:string;items:{id:View;label:string;icon:typeof Gauge}[]}[]=[
  {label:'Datos publicados · HERMES',items:HERMES_VIEWS.map(v=>({id:v.id,label:v.label,icon:ICONS[v.id]}))},
  {label:'Trazabilidad',items:[{id:'procedencia',label:'Procedencia y archivos',icon:FolderTree}]},
  {label:'Cuenta',items:[{id:'cuenta',label:'Mi acceso',icon:KeyRound},...(session.role==='administrador'?[{id:'admin' as View,label:'Administración',icon:Users}]:[])]},
 ];

 return <div className="platform app" data-nav-open={navOpen||undefined}>
  <a className="p-skip" href="#contenido">Saltar al contenido</a>
  <aside className="app-sidebar" id="app-sidebar" aria-label="Navegación del espacio del equipo">
   <div className="app-brand-row">
    <Link href="/" className="app-brand"><span className="app-brand-mark" aria-hidden="true"><Layers size={20}/></span><span>Gestión de sedimentos<small>UNAL · Sede Manizales</small></span></Link>
    <button type="button" className="app-icon-button app-close" aria-label="Cerrar menú" onClick={()=>setNavOpen(false)}><X size={20} aria-hidden="true"/></button>
   </div>
   <span className="ui-badge ui-badge-auth app-mode"><ShieldCheck size={14} aria-hidden="true"/>Modo autenticado</span>
   <nav className="app-nav" aria-label="Secciones">
    {groups.map(group=><div className="app-nav-group" key={group.label}>
     <p className="app-nav-label">{group.label}</p>
     <ul>{group.items.map(item=><li key={item.id}><a href={'#'+item.id} aria-current={view===item.id?'page':undefined} className={view===item.id?'is-active':undefined} onClick={event=>{event.preventDefault();navigate(item.id);}}><item.icon size={18} aria-hidden="true"/><span>{item.label}</span></a></li>)}</ul>
    </div>)}
   </nav>
   <div className="app-user">
    <span className="app-avatar" aria-hidden="true">{initials(session.email)}</span>
    <span className="app-user-text"><strong title={session.email}>{session.email}</strong><small>{ROLE_LABEL[session.role]??session.role}{session.can_export?' · con descargas':''}</small></span>
    <button type="button" className="app-icon-button" onClick={logout} aria-label="Cerrar sesión" title="Cerrar sesión"><LogOut size={18} aria-hidden="true"/></button>
   </div>
  </aside>
  <button type="button" className="app-scrim" aria-label="Cerrar menú" tabIndex={-1} onClick={()=>setNavOpen(false)}/>
  <div className="app-main">
   <header className="app-topbar">
    <button type="button" className="app-icon-button app-menu" aria-label="Abrir menú" aria-controls="app-sidebar" aria-expanded={navOpen} onClick={()=>setNavOpen(true)}><Menu size={20} aria-hidden="true"/></button>
    <nav className="app-crumbs" aria-label="Ruta de navegación"><ol><li><Link href="/">Inicio</Link></li><li aria-hidden="true"><ChevronRight size={14}/></li><li><span>{text.group}</span></li><li aria-hidden="true"><ChevronRight size={14}/></li><li aria-current="page">{text.label}</li></ol></nav>
    <div className="app-topbar-tools">
     <span className="ui-badge ui-badge-water app-reservoir" title="Embalse seleccionado">{RESERVOIR_NAMES[reservoir]??reservoir}</span>
     <AccessibilityPanel/>
     <AppearanceControl/>
    </div>
   </header>
   <main className="app-content" id="contenido" tabIndex={-1} aria-labelledby="page-title">
    <header className="app-page-head">
     <p className="app-eyebrow">{text.group}</p>
     <h1 id="page-title" ref={heading} tabIndex={-1}>{text.title}</h1>
     <p>{text.description}</p>
    </header>
    <div className="app-view" key={view}>
     {isHermesView(view)&&(allowed.length
      ?<HermesTeamPanel view={view} authorized={allowed} reservoir={reservoir} onReservoir={setReservoir} onNavigate={navigate}/>
      :<NoReservoir/>)}
     {view==='procedencia'&&(allowed.length?<Suspense fallback={<ViewSkeleton/>}><ProvenancePanel reservoir={reservoir} canExport={session.can_export}/></Suspense>:<NoReservoir/>)}
     {view==='cuenta'&&<Account session={session} allowed={allowed} onNavigate={navigate} onLogout={logout}/>}
     {view==='admin'&&session.role==='administrador'&&<Suspense fallback={<ViewSkeleton/>}><div className="app-admin"><TeamAdministrationPanel/><DeliveryAdministrationPanel/></div></Suspense>}
    </div>
   </main>
   <footer className="app-footer"><span>Universidad Nacional de Colombia · Sede Manizales</span><span>{isHermesView(view)?'Fuente: HERMES API v1 · resultados publicados, sin recalcular en esta plataforma':view==='procedencia'?'Trazabilidad completa: fuente, modelo, versión y archivos':'Acceso privado · permisos asignados por la administración del proyecto'}</span></footer>
  </div>
 </div>;
}

function ViewSkeleton(){return <div className="ui-skeleton-grid" role="status" aria-label="Cargando"><div className="skeleton skeleton-card"/><div className="skeleton skeleton-card"/><div className="skeleton skeleton-card"/></div>;}
function NoReservoir(){return <div className="ui-empty"><strong>Su cuenta no tiene el embalse Amaní autorizado.</strong><span>Solicite a la administración del proyecto el acceso a Amaní, el único embalse habilitado en la plataforma.</span></div>;}

function Account({session,allowed,onNavigate,onLogout}:{session:Session;allowed:string[];onNavigate:(v:string)=>void;onLogout:()=>void}){
 const rows:[string,string,string][]=[
  ['Panorama, KPI clave y mapa satelital','Sí','Sí, con selección por mapa y todas las capas'],
  ['Indicadores','Principales','Todas las variables, con versión de modelo y nivel de alerta'],
  ['Series históricas','Variables clave, vista mensual','Todas las variables, comparación de calidad y tabla completa'],
  ['Pronóstico, bitácora y clasificador','No','Sí, con verificación de pronósticos anteriores'],
  ['Trazabilidad de modelos (fórmula, versión, métricas)','Resumen','Completa en Procedencia y archivos'],
  ['Descargas (CSV, GeoJSON, ficha de procedencia, originales)','No','Sí, si su cuenta tiene permiso de exportación'],
  ['Entregas privadas del equipo','No','Sí, según sus embalses autorizados'],
 ];
 return <div className="acc">
  <article className="ui-card acc-profile">
   <div className="acc-id"><span className="app-avatar app-avatar-lg" aria-hidden="true">{initials(session.email)}</span><div><h2>{session.email}</h2><span className="ui-badge ui-badge-auth">{ROLE_LABEL[session.role]??session.role}</span></div></div>
   <dl className="ui-dl">
    <div><dt>Embalse autorizado</dt><dd>{allowed.length?allowed.map(id=><span key={id} className="ui-badge ui-badge-ok">{RESERVOIR_NAMES[id]??id}</span>):'Ninguno'}</dd></div>
    <div><dt>Descargas</dt><dd>{session.can_export?'Permitidas: CSV, GeoJSON, ficha de procedencia y originales (hasta cinco exportaciones diarias de originales).':'No habilitadas: puede consultar, pero no descargar.'}</dd></div>
   </dl>
   <div className="acc-actions"><button type="button" className="ui-button ui-button-primary" onClick={()=>onNavigate('hermes-resumen')}>Ir al panorama</button>{session.role==='administrador'&&<button type="button" className="ui-button" onClick={()=>onNavigate('admin')}>Administración</button>}<button type="button" className="ui-button" onClick={onLogout}><LogOut size={16} aria-hidden="true"/>Cerrar sesión</button></div>
  </article>
  <article className="ui-card acc-compare">
   <h2>Lo que desbloquea su acceso</h2>
   <div className="ui-table-wrap" role="region" tabIndex={0} aria-label="Comparación entre explorador público y acceso del equipo"><table className="ui-table"><thead><tr><th scope="col">Función</th><th scope="col">Explorador público</th><th scope="col">Con acceso</th></tr></thead><tbody>{rows.map(([f,a,b])=><tr key={f}><th scope="row">{f}</th><td className={a==='No'?'acc-no':''}>{a}</td><td className="acc-yes">{b}</td></tr>)}</tbody></table></div>
  </article>
  <article className="ui-card">
   <h2>Permisos por rol</h2>
   <dl className="ui-dl"><div><dt>Consulta</dt><dd>Ve todos los datos HERMES de Amaní y la trazabilidad completa.</dd></div><div><dt>Investigador</dt><dd>Además descarga series, contornos y originales si su cuenta tiene permiso de exportación.</dd></div><div><dt>Administrador</dt><dd>Gestiona cuentas, el permiso sobre Amaní y las entregas.</dd></div></dl>
   <p className="ui-fine">No hay registro abierto. Para ampliar permisos o recuperar el acceso, contacte a la administración del proyecto o use «Olvidé mi contraseña» en la página de acceso.</p>
  </article>
 </div>;
}
