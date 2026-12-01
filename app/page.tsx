'use client';

import { useEffect, useRef, useState } from 'react';
import { ChartNoAxesCombined, Database, Download, FileText, Info, Layers, MapPinned, RefreshCw, Satellite } from 'lucide-react';
import MapViewer from '../components/j2/MapViewer';
import SeriesChart from '../components/j2/SeriesChart';
import { loadJ2Dataset, monthLabel, parseSeriesCsv, saveTextFile, validateBoundary, type J2Dataset, type SeriesRow } from '../lib/j2-data';
import { loadCatalog, filterScenes, type CatalogScene, type SceneCatalog } from '../lib/catalog';
import './j2.css';

const formatNumber = (value: number, digits = 2) => value.toLocaleString('es-CO', { maximumFractionDigits: digits });
const dateLabel = (date: string) => `${date.slice(8, 10)} de ${monthLabel(date)}`;

export default function J2Page() {
  const [dataset, setDataset] = useState<J2Dataset | null>(null);
  const [catalog, setCatalog] = useState<SceneCatalog | null>(null);
  const [sceneLoading, setSceneLoading] = useState(false);
  const [maxCloud, setMaxCloud] = useState(100);
  const sceneController = useRef<AbortController | null>(null);
  const [tab, setTab] = useState('viewer');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reload, setReload] = useState(0);
  const [showBasemap, setShowBasemap] = useState(true);
  const [showImage, setShowImage] = useState(true);
  const [showBoundary, setShowBoundary] = useState(true);
  const [opacity, setOpacity] = useState(1);
  const [boundary, setBoundary] = useState<J2Dataset['boundary'] | null>(null);
  const [rows, setRows] = useState<SeriesRow[]>([]);
  const [selectedDate, setSelectedDate] = useState('2021-08-06');
  const [range, setRange] = useState('all');
  const [importedBoundary, setImportedBoundary] = useState(false);
  const [importedSeries, setImportedSeries] = useState(false);
  const boundaryInput = useRef<HTMLInputElement>(null);
  const seriesInput = useRef<HTMLInputElement>(null);

  async function openScene(scene: CatalogScene) {
    sceneController.current?.abort();
    const controller = new AbortController();
    sceneController.current = controller;
    setSceneLoading(true);
    setError('');
    try {
      const result = await loadJ2Dataset(new URL(scene.manifest_url, window.location.origin).href, controller.signal);
      if (result.manifest.image.scene_id !== scene.scene_id || result.manifest.image.acquired_at.slice(0,10) !== scene.acquired_at.slice(0,10)) throw new Error('La escena no coincide con su manifiesto.');
      await new Promise<void>((resolve, reject) => {
        const image = new Image();
        const abort = () => { image.src = ''; reject(new DOMException('Cancelado', 'AbortError')); };
        controller.signal.addEventListener('abort', abort, { once: true });
        image.onload = () => { controller.signal.removeEventListener('abort', abort); resolve(); };
        image.onerror = () => { controller.signal.removeEventListener('abort', abort); reject(new Error('La imagen no está disponible. Se conserva la escena anterior.')); };
        image.src = new URL(result.manifest.image.url, result.assetBaseUrl).href;
      });
      if (controller.signal.aborted) return;
      setDataset(result);
      setBoundary(result.boundary);
      setRows(result.series);
      setSelectedDate(result.series[0].date);
      setRange('all');
      setImportedBoundary(false);
      setImportedSeries(false);
    } catch (reason) {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Error al abrir la escena.');
    } finally {
      if (sceneController.current === controller) setSceneLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    setSceneLoading(true);
    loadCatalog(controller.signal).then(result => {
      if (controller.signal.aborted) return;
      setCatalog(result);
      setMaxCloud(100);
      return openScene(result.scenes[0]);
    }).catch(reason => {
      if (!controller.signal.aborted) {
        setError(reason instanceof Error ? reason.message : 'No se pudo abrir el catálogo.');
        setSceneLoading(false);
      }
    });
    return () => { controller.abort(); sceneController.current?.abort(); };
  }, [reload]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  const availableScenes = catalog ? filterScenes(catalog.scenes, maxCloud) : [];
  const sceneIndex = availableScenes.findIndex(scene => scene.scene_id === dataset?.manifest.image.scene_id);
  const imageDate = dataset?.manifest.image.acquired_at.slice(0, 10) ?? '';

  function changeCloud(value: number) {
    setMaxCloud(value);
    const matching = catalog ? filterScenes(catalog.scenes, value) : [];
    if (matching.length && !matching.some(scene => scene.scene_id === dataset?.manifest.image.scene_id)) void openScene(matching[0]);
  }

  const filteredRows = range === 'all' ? rows : rows.slice(-Number(range));
  const selected = filteredRows.find(row => row.date === selectedDate) ?? filteredRows[0];

  function changeRange(value: string) {
    setRange(value);
    const next = value === 'all' ? rows : rows.slice(-Number(value));
    if (!next.some(row => row.date === selectedDate)) setSelectedDate(next[0].date);
  }

  async function importFile(file: File | undefined, kind: 'boundary' | 'series') {
    if (!file || !dataset) return;
    try {
      if (file.size > 2_000_000) throw new Error('El archivo debe ser menor a 2 MB.');
      const text = await file.text();
      if (kind === 'boundary') {
        const next = validateBoundary(JSON.parse(text), dataset.manifest.reservoir.id);
        setBoundary(next);
        setImportedBoundary(true);
        setNotice('Contorno local validado. Se muestra como archivo importado sin verificar.');
      } else {
        const next = parseSeriesCsv(text, dataset.manifest.reservoir.id);
        setRows(next);
        setSelectedDate(next[0].date);
        setRange('all');
        setImportedSeries(true);
        setNotice('Serie local validada. Revisa su variable, unidad y procedencia en la tabla.');
      }
      setError('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudo abrir el archivo.');
    }
  }

  function downloadCsv() {
    if (!dataset) return;
    const filename = dataset.manifest.series.url;
    if (!importedSeries) {
      const link = document.createElement('a');
      link.href = new URL(filename, dataset.assetBaseUrl).href;
      link.download = filename;
      link.click();
      return;
    }
    const keys: (keyof SeriesRow)[] = ['reservoir_id', 'date', 'variable', 'value', 'unit', 'data_type', 'source', 'quality', 'model_version'];
    const safeCell = (value: unknown) => {
      let text = String(value ?? '');
      if (typeof value === 'string' && /^[=+@\-\t\r]/.test(text)) text = `'${text}`;
      return `"${text.replaceAll('"', '""')}"`;
    };
    const csv = keys.join(',') + '\n' + rows.map(row => keys.map(key => safeCell(row[key])).join(',')).join('\n');
    saveTextFile('serie_importada.csv', csv, 'text/csv;charset=utf-8');
  }

  return (
    <div className="j2-app">
      <header className="j2-header">
        <a className="j2-brand" href="/"><Database size={29} /><span>HERMES 64400</span></a>
        <span className="j2-header-context">UNAL · Sede Manizales</span>
        <a className="j2-outline-button" href="/j2-data/Informe_J2_Arquitectura.pdf" download><FileText size={17} /> Informe J2</a>
      </header>
      <main className="j2-main">
        <div className="j2-page-title">
          <div><span className="j2-overline">INVESTIGACIÓN · DISEÑO Y DATOS GEOESPACIALES · J2</span><h1>Gestión de sedimentos en represas de Colombia</h1><p>Innovación en el Uso de Imágenes Satelitales y Simulación Numérica para la Gestión de Sedimentos en Represas de Colombia.</p></div>
          <div className="j2-project-label">HERMES 64400<small>Catálogo de imágenes · J2</small></div>
        </div>
        <div className="j2-data-notice"><Info size={21} /><p><strong>La procedencia acompaña cada vista.</strong> {importedBoundary || importedSeries ? 'La imagen es observada. Los archivos importados se muestran sin verificación científica y conservan la procedencia indicada.' : 'La imagen es observada, el contorno es una derivación provisional y la serie de ejemplo contiene valores ficticios.'} La variable del modelo está pendiente de confirmar.</p></div>
        <nav className="j2-tabs" aria-label="Vistas de la demostración" role="tablist">
          {[{ id: 'viewer', title: 'Visor geográfico', icon: MapPinned }, { id: 'series', title: 'Evolución temporal', icon: ChartNoAxesCombined }, { id: 'data', title: 'Datos y diseño', icon: Database }].map(item => (
            <button key={item.id} role="tab" aria-selected={tab === item.id} aria-controls={`panel-${item.id}`} className={tab === item.id ? 'is-active' : ''} onClick={() => setTab(item.id)}><item.icon size={19} />{item.title}</button>
          ))}
        </nav>
        {error && <div role="alert" className="j2-error"><strong>Revisa los datos</strong><span>{error}</span><button onClick={() => setError('')}>Cerrar</button></div>}
        {!dataset && !error && <div className="j2-loading" role="status"><Satellite size={30} /><h2>Cargando el paquete de Amaní</h2><p>Preparando imagen, geometría y serie de prueba.</p></div>}
        {!dataset && error && <button className="j2-primary-button" onClick={() => setReload(value => value + 1)}>Volver a intentar</button>}
        {dataset && boundary && (
          <>
            {tab === 'viewer' && <>
              <section className="j2-catalog-toolbar" aria-label="Catálogo de imágenes">
                <label>Embalse<select aria-label="Embalse" value="amani" onChange={() => {}}><option value="amani">Amaní · Caldas</option></select></label>
                <label>Fecha de adquisición<select aria-label="Fecha de adquisición" value={dataset.manifest.image.scene_id} disabled={sceneLoading} onChange={event => { const scene = availableScenes.find(item => item.scene_id === event.target.value); if (scene) void openScene(scene); }}>{availableScenes.map(scene => <option key={scene.scene_id} value={scene.scene_id}>{dateLabel(scene.acquired_at.slice(0,10))} · nubes {formatNumber(scene.cloud_cover_pct, 1)} %</option>)}</select></label>
                <label>Nubosidad de escena<select aria-label="Filtrar por nubosidad" value={maxCloud} disabled={sceneLoading} onChange={event => changeCloud(Number(event.target.value))}><option value={100}>Todas las escenas</option><option value={20}>Hasta 20 %</option><option value={10}>Hasta 10 %</option></select></label>
                <div className="j2-catalog-navigation"><button className="j2-outline-button" disabled={sceneLoading || sceneIndex <= 0} onClick={() => void openScene(availableScenes[sceneIndex - 1])}>Anterior</button><button className="j2-outline-button" disabled={sceneLoading || sceneIndex < 0 || sceneIndex >= availableScenes.length - 1} onClick={() => void openScene(availableScenes[sceneIndex + 1])}>Siguiente</button></div>
                <p role="status">{sceneLoading ? 'Cargando la nueva escena. Se conserva la anterior hasta completar la lectura.' : `${availableScenes.length} escenas disponibles · catálogo servido por API del prototipo`}</p>
              </section>
              <div className="j2-model-status"><Info size={19} /><p><strong>Sin resultado del modelo para esta escena.</strong> Imagen observada y contorno provisional del {dateLabel(imageDate)}. La serie de demostración se consulta por separado.</p></div>
              <section id="panel-viewer" role="tabpanel" className="j2-viewer-layout">
              <div className="j2-visual-panel"><div className="j2-section-heading"><div><h2>Una imagen en su ubicación</h2><p>Amaní · Caldas, Colombia</p></div><span className="j2-source-badge observed">Sentinel-2 · observada</span></div><MapViewer dataset={dataset} boundary={boundary} showBasemap={showBasemap} showImage={showImage} showBoundary={showBoundary} opacity={opacity} /><div className="j2-image-caption"><Satellite size={17} /><span>RGB B04/B03/B02 · resolución original de 10 m</span><a href={new URL(dataset.manifest.image.geotiff_url, dataset.assetBaseUrl).href} download>Descargar GeoTIFF</a></div></div>
              <aside className="j2-controls-panel">
                <div className="j2-control-title"><Layers size={20} /><h2>Capas del visor</h2></div>
                <label className="j2-layer-label"><input type="checkbox" checked={showImage} onChange={event => setShowImage(event.target.checked)} /><span><strong>Imagen satelital</strong><small>Adquisición del {imageDate}</small></span><span className="j2-layer-color image" /></label>
                <label className="j2-layer-label"><input type="checkbox" checked={showBoundary} onChange={event => setShowBoundary(event.target.checked)} /><span><strong>{importedBoundary ? 'Contorno importado' : 'Contorno de agua'}</strong><small>{importedBoundary ? 'Sin verificar' : 'Derivado provisional'}</small></span><span className="j2-layer-color boundary" /></label>
                <label className="j2-layer-label"><input type="checkbox" checked={showBasemap} onChange={event => setShowBasemap(event.target.checked)} /><span><strong>Mapa de referencia</strong><small>OpenStreetMap · requiere conexión</small></span></label>
                <label className="j2-opacity-label" htmlFor="j2-opacity">Opacidad de la imagen <strong>{Math.round(opacity * 100)} %</strong></label><input id="j2-opacity" type="range" min={0} max={100} value={Math.round(opacity * 100)} onChange={event => setOpacity(Number(event.target.value) / 100)} />
                <dl className="j2-metadata-list"><div><dt>Fecha de imagen</dt><dd>{dateLabel(imageDate)}</dd></div><div><dt>Coordenadas del contorno</dt><dd>WGS 84 · EPSG:4326</dd></div><div><dt>Nubosidad de escena</dt><dd>{formatNumber(dataset.manifest.image.scene_cloud_cover_pct)} %<small>Dato del catálogo, escena completa</small></dd></div><div><dt>Área de la máscara</dt><dd>{importedBoundary ? 'No calculada para el archivo importado' : `${formatNumber(dataset.manifest.boundary.mask_area_ha)} ha`}<small>Máscara provisional de esta fecha</small></dd></div></dl>
                <p className="j2-provisional-note">{importedBoundary ? 'El contorno importado requiere revisar su procedencia y validación científica.' : 'El contorno corresponde a la escena seleccionada. Se obtuvo mediante un umbral de agua y puede ser parcial por nubes. Las áreas de estas máscaras no permiten inferir cambios reales del embalse sin validación.'}</p>
                <input ref={boundaryInput} type="file" accept=".geojson,.json" hidden onChange={event => { importFile(event.target.files?.[0], 'boundary'); event.target.value = ''; }} />
                <button className="j2-outline-button" onClick={() => boundaryInput.current?.click()}>Abrir un GeoJSON local</button>
              </aside>
            </section></>}
            {tab === 'series' && selected && <section id="panel-series" role="tabpanel" className="j2-series-panel">
              <div className="j2-section-heading"><div><h2>{importedSeries ? selected.variable : dataset.manifest.series.label}</h2><p>Unidad {selected.unit === '1' ? 'adimensional' : selected.unit} · {selected.source}</p></div><span className="j2-source-badge demo">{importedSeries ? 'Serie importada · sin verificar' : 'Serie de demostración'}</span></div>
              <div className="j2-series-toolbar"><label htmlFor="j2-range">Periodo<select id="j2-range" value={range} onChange={event => changeRange(event.target.value)}><option value="all">Todo el periodo</option><option value="6">Últimos 6 registros</option><option value="3">Últimos 3 registros</option></select></label><div className="j2-selected-value"><span>{dateLabel(selected.date)}</span><strong>{selected.value === null ? 'Sin dato' : formatNumber(selected.value)}<small>{selected.value === null ? '' : selected.unit === '1' ? 'adimensional' : selected.unit}</small></strong></div><button className="j2-outline-button" onClick={downloadCsv}><Download size={17} /> Descargar CSV</button></div>
              <SeriesChart rows={filteredRows} selectedDate={selected.date} onSelect={setSelectedDate} />
              <div className="j2-series-help"><Info size={19} /><p>{importedSeries ? 'La procedencia y el tipo de dato se conservan en cada registro.' : 'Esta curva comprueba la lectura de una serie. Los valores son ficticios. Mayo contiene un vacío y aparece sin conectar en la gráfica.'} Esta serie es independiente de las escenas del catálogo. La escena activa es del {dateLabel(imageDate)}.</p></div>
              <div className="j2-table-scroll"><table><thead><tr><th>Fecha</th><th>Valor</th><th>Unidad</th><th>Tipo</th><th>Calidad</th></tr></thead><tbody>{filteredRows.map(row => <tr key={row.date} className={selected.date === row.date ? 'selected' : ''}><td><button onClick={() => setSelectedDate(row.date)}>{row.date}</button></td><td>{row.value === null ? 'Sin dato' : formatNumber(row.value)}</td><td>{row.unit === '1' ? 'Adimensional' : row.unit}</td><td>{row.data_type === 'demo' ? 'Demostración' : row.data_type === 'observed' ? 'Observado' : 'Simulado'}</td><td>{row.quality === 'missing' ? 'Ausente' : row.quality === 'demonstration' ? 'Ejemplo sintético' : row.quality}</td></tr>)}</tbody></table></div>
              <div className="j2-import-series"><input ref={seriesInput} type="file" accept=".csv,text/csv" hidden onChange={event => { importFile(event.target.files?.[0], 'series'); event.target.value = ''; }} /><button className="j2-outline-button" onClick={() => seriesInput.current?.click()}>Abrir un CSV local</button><small>Los archivos se procesan durante esta sesión del navegador.</small></div>
            </section>}
            {tab === 'data' && <section id="panel-data" role="tabpanel" className="j2-data-panel">
              <div className="j2-section-heading"><div><h2>Datos con procedencia y un contrato común</h2><p>Escena {dataset.manifest.image.scene_id} · paquete {dataset.manifest.dataset_version} · esquema {dataset.manifest.schema_version}</p></div><button className="j2-outline-button" onClick={() => saveTextFile('manifest_j2.json', JSON.stringify(dataset.manifest, null, 2))}><Download size={17} /> Manifiesto</button></div>
              <div className="j2-source-cards"><article><span className="j2-source-badge observed">Observado</span><h3>Imagen RGB</h3><p>Sentinel-2 L2A del {imageDate}. Recorte georreferenciado y vista comprimida para consultar en navegador.</p><a href={dataset.manifest.image.catalog_url} target="_blank" rel="noreferrer">Consultar escena en el catálogo</a></article><article><span className="j2-source-badge provisional">Derivado provisional</span><h3>Contorno de agua</h3><p>NDWI mayor que 0,15, componente conectado más grande y simplificación de 20 m. Área de píxeles antes de simplificar.</p><a href={new URL(dataset.manifest.boundary.url, dataset.assetBaseUrl).href} download>Descargar GeoJSON</a></article><article><span className="j2-source-badge demo">Demostración</span><h3>Serie temporal</h3><p>Doce registros sintéticos para probar fechas, unidades y valores ausentes. Variable del modelo pendiente.</p><a href={new URL(dataset.manifest.series.url, dataset.assetBaseUrl).href} download>Descargar CSV de ejemplo</a></article></div>
              <div className="j2-architecture"><h2>Cómo se conectan los componentes</h2><div className="j2-architecture-steps"><article><strong>Procesamiento</strong><p>El equipo investigador prepara imágenes y resultados con Python o Earth Engine.</p></article><article><strong>Acceso a datos</strong><p>La API del prototipo entrega el catálogo. Un lector valida cada manifiesto, GeoJSON y CSV; el contrato está preparado para un servicio Python.</p></article><article><strong>Interfaz</strong><p>El visor, la tabla y la gráfica consumen datos validados con fecha, unidad y procedencia.</p></article></div></div>
              <div className="j2-decision"><Info size={23} /><div><h3>Pregunta para la reunión</h3><p>¿Qué variable entregará el modelo, en qué unidades y con qué representación espacial o temporal?</p><small>Los campos variable, unidad y versión del modelo quedan disponibles en el contrato.</small></div></div>
              <div className="j2-downloads"><a className="j2-primary-button" href="/j2-data/Informe_J2_Arquitectura.pdf" download><FileText size={18} /> Descargar informe J2</a><button className="j2-outline-button" onClick={() => { setReload(value => value + 1); setNotice('Paquete original restaurado.'); }}><RefreshCw size={17} /> Restaurar datos de prueba</button></div>
            </section>}
            <footer className="j2-footer"><span>Universidad Nacional de Colombia · Sede Manizales · Juan Manuel Lotero Rojo</span><span>Consulta de prueba · variable del modelo pendiente</span></footer>
          </>
        )}
      </main>
      {notice && <div className="j2-toast" role="status">{notice}</div>}
    </div>
  );
}
