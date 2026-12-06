import { VARIABLES, type Observation, type Variable } from '../../lib/platform/contract';
import { VARIABLE_HELP } from '../../lib/platform/presentation';
import type { J2Manifest } from '../../lib/j2-data';

export function IndicatorGuide(){
  return <details className="p-explainer"><summary>Cómo interpretar los indicadores</summary><dl>{Object.entries(VARIABLES).map(([key,v])=><div key={key}><dt>{v.label} <span className="p-unit">· {v.unit}</span></dt><dd>{VARIABLE_HELP[key as Variable].meaning} <strong>{VARIABLE_HELP[key as Variable].limit}</strong></dd></div>)}</dl><p>Solo se muestran valores con calidad válida. Los registros parciales y no válidos conservan su fecha y se presentan sin valor.</p></details>;
}
export function ResultInformation({manifest,rows,date}:{manifest:J2Manifest;rows:Observation[];date:string}){
  const selected=rows.filter(r=>r.fecha===date);
  const sources=[...new Set(selected.map(r=>r.fuente))],versions=[...new Set(selected.map(r=>r.version))];
  return <details className="p-product-info"><summary>Ficha técnica y procedencia</summary><div className="p-product-columns"><section aria-labelledby="image-provenance"><h3 id="image-provenance">Imagen de referencia y contorno</h3><dl>
    <dt>Fecha de adquisición</dt><dd><time dateTime={manifest.image.acquired_at}>{new Date(manifest.image.acquired_at).toLocaleString('es-CO',{timeZone:'UTC'})} UTC</time></dd>
    <dt>Fuente</dt><dd>{manifest.image.source}</dd><dt>ID de escena</dt><dd><code>{manifest.image.scene_id}</code></dd>
    <dt>Bandas RGB</dt><dd><code>{manifest.image.bands.join(' / ')}</code></dd><dt>Resolución de origen</dt><dd><span className="p-numeric">{manifest.image.source_resolution_m} m</span></dd>
    <dt>Nubosidad de la escena completa</dt><dd><span className="p-numeric">{manifest.image.scene_cloud_cover_pct.toLocaleString('es-CO',{maximumFractionDigits:2})} %</span>. No es la cobertura válida dentro del embalse.</dd>
    <dt>Sistemas de referencia</dt><dd>Origen: <code>{manifest.image.source_crs}</code>. Vista: <code>{manifest.image.display_crs}</code>. Contorno: <code>{manifest.boundary.crs}</code>.</dd>
    <dt>Preparación del contorno</dt><dd>{manifest.boundary.method}. {manifest.boundary.quality}</dd><dt>Versión del paquete espacial</dt><dd><code>{manifest.dataset_version}</code></dd>
  </dl></section><section aria-labelledby="series-provenance"><h3 id="series-provenance">Serie del mes consultado</h3><dl><dt>Mes</dt><dd><time dateTime={date}>{date?new Date(date+'T12:00:00Z').toLocaleDateString('es-CO',{month:'long',year:'numeric',timeZone:'UTC'}):'Sin registro'}</time></dd><dt>Tipo de dato</dt><dd>{[...new Set(selected.map(r=>r.tipo_dato))].join(', ')||'Sin registro'}</dd><dt>Fuente</dt><dd>{sources.join('; ')||'Sin registro'}</dd><dt>Versión</dt><dd><code>{versions.join(', ')||'Sin registro'}</code></dd><dt>Calidad por variable</dt><dd><ul className="p-provenance-list">{selected.map(r=><li key={r.variable}>{VARIABLES[r.variable].label}: <span className={'p-quality p-quality-'+r.calidad}>{r.calidad.replace('_',' ')}</span> · cobertura <span className="p-numeric">{r.cobertura_pct} %</span></li>)}</ul></dd><dt>Producto mensual, escenas usadas y versión del modelo</dt><dd>Pendientes de recibir del procesamiento científico. No se deducen de la imagen de referencia ni de los datos sintéticos.</dd></dl><p className="p-map-note">La serie y la imagen son productos independientes. No se atribuyen los valores de demostración a la escena observada.</p></section></div></details>;
}
