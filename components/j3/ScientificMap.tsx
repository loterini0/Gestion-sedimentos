'use client';
import {useEffect,useRef,useState} from 'react';
import type {Map as LeafletMap,ImageOverlay,GeoJSON} from 'leaflet';
import type {ScientificView} from '../../lib/platform/scientific-view';
import {validateBoundary,NDTI_LEGEND} from '../../lib/platform/delivery-contract';
import 'leaflet/dist/leaflet.css';
const labels:Record<string,string>={rgb:'Imagen RGB',ndti:'NDTI relativo',mascara_agua:'Máscara de agua'};
export default function ScientificMap({data}:{data:ScientificView}){
 const valid=data.products.filter(p=>p.calidad==='valido'&&p.url),[layer,setLayer]=useState(valid.find(p=>p.producto==='rgb')?.key??valid[0]?.key??''),[opacity,setOpacity]=useState(.95),[contour,setContour]=useState(true),[error,setError]=useState(''),[baseError,setBaseError]=useState(false),[coordinates,setCoordinates]=useState('Toque el mapa para consultar coordenadas · WGS 84');
 const element=useRef<HTMLDivElement>(null),map=useRef<LeafletMap|null>(null),imageRef=useRef<ImageOverlay|null>(null),boundaryRef=useRef<GeoJSON|null>(null),[ready,setReady]=useState(0);
 const selected=valid.find(p=>p.key===layer),extent=selected?.bounds??(data.boundary?validateBoundary(data.boundary,data.reservoir.id,data.periodo).bounds:valid[0]?.bounds??null);
 useEffect(()=>{
  if(!extent)return;let disposed=false;let resize:ResizeObserver|undefined;setError('');setBaseError(false);
  void import('leaflet').then(L=>{
   if(disposed||!element.current)return;const instance=L.map(element.current,{zoomControl:false,scrollWheelZoom:false,minZoom:1,maxZoom:17});map.current=instance;
   const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:17,referrerPolicy:'strict-origin-when-cross-origin',attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'}).addTo(instance);
   tiles.once('tileerror',()=>{if(!disposed){tiles.remove();setBaseError(true);}});
   const [west,south,east,north]=extent;instance.fitBounds([[south,west],[north,east]],{padding:[16,16]});
   if(selected?.url){const image=L.imageOverlay(selected.url,[[south,west],[north,east]],{opacity}).addTo(instance);imageRef.current=image;image.on('error',()=>{if(!disposed)setError('La vista de esta versión no está disponible. No se sustituye por otra fecha.');});}
   if(data.boundary){const boundary=L.geoJSON(data.boundary as never,{style:{color:'#28b9b3',weight:2,fillOpacity:.08}});boundaryRef.current=boundary;if(contour)boundary.addTo(instance);}
   const credit=document.createElement('span');credit.textContent=data.source;instance.attributionControl.addAttribution(credit.outerHTML);L.control.scale({imperial:false}).addTo(instance);
   instance.on('click',e=>setCoordinates(`${e.latlng.lat.toFixed(5)}°, ${e.latlng.lng.toFixed(5)}° · WGS 84`));resize=new ResizeObserver(()=>instance.invalidateSize());resize.observe(element.current);setReady(r=>r+1);
  }).catch(()=>{if(!disposed)setError('No se pudo inicializar el mapa.');});
  return()=>{disposed=true;resize?.disconnect();map.current?.remove();map.current=null;imageRef.current=null;boundaryRef.current=null;};
 // Extents are immutable for a delivery; a different layer/date rebuilds its own map.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[data,layer]);
 useEffect(()=>{imageRef.current?.setOpacity(opacity);if(map.current&&boundaryRef.current){if(contour)boundaryRef.current.addTo(map.current);else boundaryRef.current.remove();}},[opacity,contour,ready]);
 if(!extent)return <p className="p-empty">Este mes no tiene imagen ni contorno con calidad válida. Las series recibidas pueden consultarse en Evolución temporal.</p>;
 return <section className="p-map-panel" aria-label={'Mapa de productos recibidos de '+data.reservoir.name}>
  <p className="p-date-context">Compuesto mensual: <time dateTime={data.periodo}>{data.periodo}</time> · versión <code>{data.version}</code>. Se muestra únicamente el producto de esta entrega.</p>
  <div className="j2-map-frame"><div ref={element} className="j2-map-canvas" role="region" aria-label="Mapa georreferenciado de la entrega mensual. Use las flechas para desplazar y los botones para acercar."/>
   <div className="j2-map-buttons"><button type="button" aria-label="Acercar mapa de resultados" onClick={()=>map.current?.zoomIn()}>+</button><button type="button" aria-label="Alejar mapa de resultados" onClick={()=>map.current?.zoomOut()}>−</button></div>
   <div className="p-map-tools"><details className="p-layer-menu"><summary>Capas recibidas</summary><div className="p-layer-controls"><label>Capa<select aria-label="Capa recibida" value={layer} onChange={e=>setLayer(e.target.value)}><option value="">Solo contorno</option>{valid.map(p=><option key={p.key} value={p.key}>{labels[p.producto]??p.producto}</option>)}</select></label><label><input type="checkbox" disabled={!data.boundary} checked={contour&&!!data.boundary} onChange={e=>setContour(e.target.checked)}/>Contorno de agua</label><label>Opacidad<input aria-label="Opacidad de la capa recibida" type="range" min="0" max="1" step="0.1" value={opacity} onChange={e=>setOpacity(Number(e.target.value))}/><output>{Math.round(opacity*100)}%</output></label></div></details><button type="button" onClick={()=>{if(extent)map.current?.fitBounds([[extent[1],extent[0]],[extent[3],extent[2]]],{padding:[16,16]});}}>Centrar entrega</button></div>
   {error&&<p role="alert" className="j2-map-failure">{error}</p>}<div className="j2-map-coordinates" role="status">{coordinates}</div>
  </div>
  {baseError&&<p role="status" className="p-map-note">Mapa base no disponible. Los productos recibidos conservan su georreferenciación sobre un fondo neutro.</p>}
  {selected?.producto==='ndti'&&<div className="p-science-legend" role="group" aria-label="Leyenda NDTI"><span>{NDTI_LEGEND.label}</span>{NDTI_LEGEND.colors.map((color,i)=><span key={color}><i style={{backgroundColor:color}} aria-hidden="true"/><code>{i-1}</code></span>)}<span>Transparente: NoData. No equivale a mg/L ni NTU.</span></div>}
  {selected?.producto==='mascara_agua'&&<p className="p-map-note">Turquesa: agua (<code>1</code>). Fondo transparente: <code>0</code> o NoData. No indica turbidez.</p>}
 </section>;
}
