'use client';
import { useEffect, useState } from 'react';
import MapViewer from '../j2/MapViewer';
import { loadJ2Dataset, type J2Dataset } from '../../lib/j2-data';
import type { Observation } from '../../lib/platform/contract';
import { safeManifestPath, type ReservoirOption } from '../../lib/platform/reservoir-selection';
import { ResultInformation } from './ResultInformation';
export default function MapPanel({date,rows,reservoir}:{date:string;rows:Observation[];reservoir:ReservoirOption}) {
  const [data,setData]=useState<J2Dataset|null>(null);
  const [error,setError]=useState('');
  const [rgb,setRgb]=useState(true),[polygon,setPolygon]=useState(true),[opacity,setOpacity]=useState(0.9);
  const [toolsOpen,setToolsOpen]=useState(()=>typeof window==='undefined'||!window.matchMedia('(max-width:620px)').matches);
  useEffect(()=>{const controller=new AbortController(),path=safeManifestPath(reservoir.manifest_url);if(!path)return;loadJ2Dataset(new URL(path,window.location.origin).href,controller.signal).then(dataset=>{if(dataset.manifest.reservoir.id!==reservoir.id)throw Error('El paquete espacial no corresponde al embalse seleccionado.');if(!controller.signal.aborted)setData(dataset);}).catch(e=>{if(!controller.signal.aborted)setError(e.message);});return()=>controller.abort();},[reservoir.id,reservoir.manifest_url]);
  return <section className="p-map-panel" aria-label={`Mapa de ${reservoir.name}`}>
    <div className="p-map-caption"><h2 className="p-sr-only">Visor geográfico</h2><span>RGB observado · {data&&<time dateTime={data.manifest.image.acquired_at}>{new Date(data.manifest.image.acquired_at).toLocaleDateString('es-CO',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})}</time>}</span><span className="p-quality p-quality-parcial">Contorno provisional</span></div>
    <p className="p-date-context">Serie consultada: {date?<time dateTime={date}>{new Date(date+'T12:00:00Z').toLocaleDateString('es-CO',{month:'long',year:'numeric',timeZone:'UTC'})}</time>:'sin serie disponible'}. La imagen conserva la fecha de adquisición indicada arriba; cambiar el mes de la serie no cambia esta imagen. Productos mensuales pendientes.</p>
    {!safeManifestPath(reservoir.manifest_url)?<p className="p-map-note">Este embalse aún no tiene un paquete espacial disponible.</p>:error?<p role="alert" className="p-error">{error}</p>:data?<MapViewer dataset={data} boundary={data.boundary} showImage={rgb} showBoundary={polygon} showBasemap={true} opacity={opacity} controls={<details className="p-layer-menu" open={toolsOpen} onToggle={e=>setToolsOpen(e.currentTarget.open)}><summary>Capas</summary><div className="p-layer-controls"><label><input type="checkbox" checked={rgb} onChange={e=>setRgb(e.target.checked)}/> Imagen RGB</label><label><input type="checkbox" checked={polygon} onChange={e=>setPolygon(e.target.checked)}/> Contorno de agua</label><label className="p-opacity">Opacidad <input aria-label="Opacidad RGB" type="range" aria-valuetext={`${Math.round(opacity*100)} por ciento`} min="0" max="1" step="0.1" value={opacity} onChange={e=>setOpacity(Number(e.target.value))}/><output>{Math.round(opacity*100)}%</output></label><label><input type="checkbox" disabled/> NDTI · pendiente</label></div></details>}/>:<div className="p-loading" role="status">Cargando el mapa…</div>}
    <p className="p-map-note">La capa espacial NDTI aún no está disponible. Esta imagen observada y su contorno provisional no representan mediciones de turbidez.</p>
    {data&&<ResultInformation manifest={data.manifest} rows={rows} date={date}/>}
  </section>;
}
