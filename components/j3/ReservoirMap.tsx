'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import type {Map as LeafletMap,Layer} from 'leaflet';
import 'leaflet/dist/leaflet.css';

/** Embalse seleccionable en el mapa. `polygon` es el último contorno de agua válido publicado. */
export interface MapReservoir{id:string;name:string;region?:string;dam?:[number,number]}
interface LayerEntry{fecha:string;capa:string;url:string;limites:[[number,number],[number,number]]}
const API='/api/public/v1/hermes/';

async function json<T>(path:string,signal:AbortSignal):Promise<T>{
 const response=await fetch(API+path,{signal,credentials:'same-origin'});
 if(!response.ok)throw Error('HTTP '+response.status);
 return await response.json() as T;
}

/**
 * Mapa interactivo de selección: imagen satelital de fondo, última imagen RGB publicada por HERMES
 * y el contorno del espejo de agua de cada embalse habilitado. Hacer clic (o pulsar Intro sobre la
 * lista accesible) selecciona el embalse y sincroniza el selector de la barra superior.
 */
export default function ReservoirMap({reservoirs,selected,onSelect,height='22rem'}:{reservoirs:MapReservoir[];selected:string;onSelect:(id:string)=>void;height?:string}){
 const box=useRef<HTMLDivElement>(null);
 const map=useRef<LeafletMap|null>(null);
 const layers=useMemo(()=>new Map<string,Layer[]>(),[]);
 const [state,setState]=useState<'loading'|'ready'|'error'>('loading');
 const [period,setPeriod]=useState('');
 const select=useRef(onSelect);
 const current=useRef(selected);
 useEffect(()=>{select.current=onSelect;current.current=selected;});

 useEffect(()=>{
  const controller=new AbortController();let disposed=false;
  void import('leaflet').then(async({default:L})=>{
   if(disposed||!box.current)return;
   const m=L.map(box.current,{zoomControl:true,attributionControl:true,scrollWheelZoom:false});map.current=m;
   L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:18,attribution:'Fondo: Esri, Maxar, Earthstar Geographics'}).addTo(m);
   m.setView([5.5,-74.9],11);
   const bounds=L.latLngBounds([]);
   for(const r of reservoirs){
    const items:Layer[]=[];
    try{
     const [capas,poligonos]=await Promise.all([
      json<{capas?:LayerEntry[]}>(r.id+'/capas.json',controller.signal).catch(()=>({capas:[]})),
      json<{poligonos?:{periodo_id:string;calidad?:string;fecha?:string}[]}>(r.id+'/poligonos.json',controller.signal).catch(()=>({poligonos:[]})),
     ]);
     if(disposed)return;
     const rgb=(capas.capas??[]).filter(c=>c.capa==='rgb'&&Array.isArray(c.limites)).sort((a,b)=>b.fecha.localeCompare(a.fecha))[0];
     if(rgb){const overlay=L.imageOverlay(rgb.url,rgb.limites,{opacity:.92,alt:'Imagen satelital RGB publicada por HERMES, '+rgb.fecha}).addTo(m);items.push(overlay);bounds.extend(rgb.limites);setPeriod(rgb.fecha.slice(0,7));}
     const last=(poligonos.poligonos??[]).filter(p=>p.calidad!=='no_valido'&&/^\d{4}-\d{2}$/.test(p.periodo_id)).sort((a,b)=>b.periodo_id.localeCompare(a.periodo_id))[0];
     if(last){
      const geo=await json<GeoJSON.FeatureCollection>(r.id+'/poligono/'+last.periodo_id+'.geojson',controller.signal).catch(()=>null);
      if(disposed)return;
      if(geo){
       const shape=L.geoJSON(geo,{style:()=>({color:'#00e5ff',weight:2,fillColor:'#00b4d8',fillOpacity:.18})});
       shape.on('click',()=>select.current(r.id));
       shape.on('mouseover',()=>shape.setStyle({weight:3.5,fillOpacity:.32}));
       shape.on('mouseout',()=>shape.setStyle({weight:current.current===r.id?3:2,fillOpacity:current.current===r.id?.26:.18}));
       shape.bindTooltip(r.name+' · clic para seleccionar',{sticky:true});
       shape.addTo(m);items.push(shape);
       const b=shape.getBounds();if(b.isValid())bounds.extend(b);
      }
     }
     if(r.dam){
      const dam=L.circleMarker(r.dam,{radius:7,color:'#ffffff',weight:2,fillColor:'#0b6b66',fillOpacity:1}).bindTooltip('Presa · '+r.name);
      dam.on('click',()=>select.current(r.id));dam.addTo(m);items.push(dam);bounds.extend(r.dam);
     }
    }catch{/* una capa ausente no impide mostrar las demás */}
    layers.set(r.id,items);
   }
   if(disposed)return;
   if(bounds.isValid())m.fitBounds(bounds,{padding:[18,18]});
   setState(layers.size?'ready':'error');
   requestAnimationFrame(()=>m.invalidateSize());
  }).catch(()=>{if(!disposed)setState('error');});
  return()=>{disposed=true;controller.abort();map.current?.remove();map.current=null;layers.clear();};
 // El mapa se monta una vez por lista de embalses; la selección solo cambia estilos.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[reservoirs.map(r=>r.id).join(',')]);

 useEffect(()=>{
  for(const [id,items] of layers)for(const layer of items){
   const styled=layer as Layer&{setStyle?:(s:Record<string,unknown>)=>void};
   if(typeof styled.setStyle==='function'&&!('getRadius' in layer))styled.setStyle({weight:id===selected?3:2,fillOpacity:id===selected?.26:.18,color:id===selected?'#00e5ff':'#9fdcff'});
  }
 },[selected,state]);

 return <figure className="rm" aria-label="Mapa de selección de embalse">
  <div className="rm-canvas" ref={box} style={{height}} role="application" aria-label="Mapa satelital. Haga clic sobre el contorno del embalse para seleccionarlo."/>
  {state==='loading'&&<div className="rm-loading skeleton" role="status" aria-live="polite"><span>Cargando imagen satelital y contornos…</span></div>}
  <figcaption className="rm-caption">
   <ul className="rm-list" aria-label="Embalses disponibles">{reservoirs.map(r=><li key={r.id}><button type="button" aria-pressed={r.id===selected} onClick={()=>onSelect(r.id)}><span className="rm-swatch" aria-hidden="true"/>{r.name}{r.region?<small>{r.region}</small>:null}</button></li>)}</ul>
   <span className="rm-note">{state==='error'?'No fue posible cargar las capas del mapa; use la lista para seleccionar el embalse.':`Contorno del agua y RGB ${period?'de '+period:'más reciente'} publicados por HERMES. Clic sobre el embalse para seleccionarlo.`}</span>
  </figcaption>
 </figure>;
}
