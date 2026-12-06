'use client';
import { useEffect, useState } from 'react';
import MapViewer from '../j2/MapViewer';
import { loadJ2Dataset, type J2Dataset } from '../../lib/j2-data';
import type { Observation } from '../../lib/platform/contract';
import { ResultInformation } from './ResultInformation';
export default function MapPanel({date,rows}:{date:string;rows:Observation[]}) {
  const [data,setData]=useState<J2Dataset|null>(null);
  const [error,setError]=useState('');
  const [rgb,setRgb]=useState(true),[polygon,setPolygon]=useState(true),[opacity,setOpacity]=useState(0.9);
  const [toolsOpen,setToolsOpen]=useState(()=>typeof window==='undefined'||!window.matchMedia('(max-width:620px)').matches);
  useEffect(()=>{const controller=new AbortController();loadJ2Dataset(new URL('/j2-data/manifest.json',window.location.origin).href,controller.signal).then(setData).catch(e=>{if(!controller.signal.aborted)setError(e.message);});return()=>controller.abort();},[]);
  return <section className="p-map-panel" aria-label="Mapa de Amaní">
    <div className="p-map-caption"><h2 className="p-sr-only">Visor geográfico</h2><span>RGB observado · <time dateTime="2021-08-06">6 de agosto de 2021</time></span><span className="p-quality p-quality-parcial">Contorno provisional</span></div>
    <p className="p-date-context">Serie consultada: <time dateTime={date}>{new Date(date+'T12:00:00Z').toLocaleDateString('es-CO',{month:'long',year:'numeric',timeZone:'UTC'})}</time>. La imagen de referencia permanece en agosto de 2021; cambiar el mes no cambia esta imagen. Productos mensuales pendientes.</p>
    {error?<p role="alert" className="p-error">{error}</p>:data?<MapViewer dataset={data} boundary={data.boundary} showImage={rgb} showBoundary={polygon} showBasemap={true} opacity={opacity} controls={<details className="p-layer-menu" open={toolsOpen} onToggle={e=>setToolsOpen(e.currentTarget.open)}><summary>Capas</summary><div className="p-layer-controls"><label><input type="checkbox" checked={rgb} onChange={e=>setRgb(e.target.checked)}/> Imagen RGB</label><label><input type="checkbox" checked={polygon} onChange={e=>setPolygon(e.target.checked)}/> Contorno de agua</label><label className="p-opacity">Opacidad <input aria-label="Opacidad RGB" type="range" aria-valuetext={`${Math.round(opacity*100)} por ciento`} min="0" max="1" step="0.1" value={opacity} onChange={e=>setOpacity(Number(e.target.value))}/><output>{Math.round(opacity*100)}%</output></label><label><input type="checkbox" disabled/> NDTI · pendiente</label></div></details>}/>:<div className="p-loading" role="status">Cargando el mapa…</div>}
    <p className="p-map-note">La capa espacial NDTI aún no está disponible. Esta imagen observada y su contorno provisional no representan mediciones de turbidez.</p>
    {data&&<ResultInformation manifest={data.manifest} rows={rows} date={date}/>}
  </section>;
}
