'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Map as LeafletMap, GeoJSON as GeoJsonLayer, ImageOverlay, TileLayer } from 'leaflet';
import { monthLabel, type J2Dataset } from '../../lib/j2-data';
import 'leaflet/dist/leaflet.css';

interface MapViewerProps {
  dataset: J2Dataset;
  boundary: J2Dataset['boundary'];
  showImage: boolean;
  showBasemap: boolean;
  showBoundary: boolean;
  opacity: number;
  controls?: ReactNode;
}

export default function MapViewer({ dataset, boundary, showImage, showBoundary, showBasemap, opacity, controls }: MapViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const basemapRef = useRef<TileLayer | null>(null);
  const imageRef = useRef<ImageOverlay | null>(null);
  const boundaryRef = useRef<GeoJsonLayer | null>(null);
  const [coordinates, setCoordinates] = useState('Toca el mapa para consultar coordenadas');
  const [failure, setFailure] = useState('');
  const [basemapFailure, setBasemapFailure] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(false);
    setFailure('');
    setBasemapFailure(false);
    setCoordinates('Toca el mapa para consultar coordenadas');
    let disposed = false;
    let resizeObserver: ResizeObserver | undefined;
    async function initialize() {
      const leaflet = await import('leaflet');
      if (disposed || !containerRef.current) return;
      const map = leaflet.map(containerRef.current, {
        zoomControl: false,
        minZoom: 9,
        zoomSnap: 0.1,
        maxZoom: 17,
        scrollWheelZoom: false,
      });
      mapRef.current = map;
      const basemap = leaflet.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
        maxZoom: 17,
        // Identify the actual site without sharing private paths or query strings.
        referrerPolicy: 'strict-origin-when-cross-origin',
      });
      basemap.once('tileerror', () => {
        if (disposed) return;
        basemap.remove();
        basemapRef.current = null;
        setBasemapFailure(true);
      });
      basemapRef.current = basemap;
      const [west, south, east, north] = dataset.manifest.image.bounds;
      const imageBounds = leaflet.latLngBounds([south, west], [north, east]);
      const imageUrl = new URL(dataset.manifest.image.url, dataset.assetBaseUrl).href;
      const image = leaflet.imageOverlay(imageUrl, imageBounds, { opacity: 1, interactive: false });
      image.on('error', () => setFailure('No se pudo abrir la imagen. Revisa el archivo del paquete.'));
      image.addTo(map);
      imageRef.current = image;
      const polygon = leaflet.geoJSON(boundary, {
        style: { color: '#5cedd0', weight: 2, fillColor: '#28b9b3', fillOpacity: 0.1 },
      }).addTo(map);
      boundaryRef.current = polygon;
      map.fitBounds(imageBounds.pad(0.03));
      const credit=document.createElement('span');credit.textContent=dataset.manifest.image.source;map.attributionControl.addAttribution(credit.outerHTML);
      leaflet.control.scale({ imperial: false, position: 'bottomleft' }).addTo(map);
      map.on('click', event => {
        setCoordinates(`${event.latlng.lat.toFixed(5)}°, ${event.latlng.lng.toFixed(5)}° · WGS 84`);
      });
      resizeObserver = new ResizeObserver(() => map.invalidateSize());
      resizeObserver.observe(containerRef.current);
      setReady(true);
    }
    initialize().catch(() => setFailure('No se pudo inicializar el visor geográfico.'));
    return () => {
      disposed = true;
      resizeObserver?.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
      imageRef.current = null;
      basemapRef.current = null;
      boundaryRef.current = null;
    };
  }, [dataset, boundary]);

  useEffect(() => {
    const map = mapRef.current;
    const image = imageRef.current;
    const polygon = boundaryRef.current;
    if (!map || !image || !polygon) return;
    const basemap = basemapRef.current;
    if (showBasemap) basemap?.addTo(map);
    else basemap?.remove();
    image.setOpacity(opacity);
    if (showImage) image.addTo(map);
    else image.remove();
    if (showBoundary) polygon.addTo(map);
    else polygon.remove();
  }, [showImage, showBoundary, showBasemap, opacity, ready]);

  function fitReservoir() {
    const [west, south, east, north] = dataset.manifest.image.bounds;
    mapRef.current?.fitBounds([[south, west], [north, east]], { padding: [10,10] });
  }

  return (
    <><div className="j2-map-frame">
      <div ref={containerRef} className="j2-map-canvas" role="region" aria-label={`Visor de imagen satelital georreferenciada y polígono de ${dataset.manifest.reservoir.name}. Use las flechas para desplazar el mapa y los botones para acercar o centrar.`} />
      <div className="j2-map-heading"><span>Imagen real</span><strong>{dataset.manifest.image.acquired_at.slice(8,10)} de {monthLabel(dataset.manifest.image.acquired_at.slice(0,10))}</strong></div>
      <div className="j2-map-buttons">
        <button aria-label="Acercar mapa" onClick={() => mapRef.current?.zoomIn()}>+</button>
        <button aria-label="Alejar mapa" onClick={() => mapRef.current?.zoomOut()}>−</button>
        {!controls && <button className="j2-map-fit" onClick={fitReservoir}>Centrar</button>}
      </div>
      {controls && <div className="p-map-tools" role="group" aria-label="Capas y encuadre del mapa">{controls}<button type="button" className="j2-map-fit" onClick={fitReservoir}>Centrar</button></div>}
      {failure && <p className="j2-map-failure" role="alert">{failure}</p>}
      <div className="j2-map-coordinates" role="status">{coordinates}</div>
    </div>
    {basemapFailure && <p className="j2-basemap-status" role="status">Mapa de referencia no disponible. Puede seguir consultando la imagen satelital, el contorno y las coordenadas sobre el fondo neutro.</p>}
    </>
  );
}
