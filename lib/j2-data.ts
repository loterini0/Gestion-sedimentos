export type DatumKind = 'observed' | 'simulated' | 'demo';

export interface SeriesRow {
  reservoir_id: string;
  date: string;
  variable: string;
  value: number | null;
  unit: string;
  data_type: DatumKind;
  source: string;
  quality: string;
  model_version: string | null;
}

export interface J2Manifest {
  schema_version: 'j2-1.0';
  dataset_version: string;
  prepared_on: string;
  reservoir: { id: string; name: string; region: string; display_center: [number, number] };
  image: {
    url: string;
    geotiff_url: string;
    worldfile_url: string;
    projection_url: string;
    bounds: [number, number, number, number];
    display_crs: string;
    source_crs: string;
    width: number;
    height: number;
    source_resolution_m: number;
    acquired_at: string;
    source: string;
    scene_id: string;
    scene_cloud_cover_pct: number;
    data_type: 'observed';
    bands: string[];
    quality: string;
    catalog_url: string;
  };
  boundary: {
    url: string;
    crs: 'EPSG:4326';
    data_type: 'derived_provisional';
    method: string;
    mask_area_ha: number;
    quality: string;
  };
  series: {
    url: string;
    variable: string;
    label: string;
    unit: string;
    data_type: DatumKind;
    source: string;
    quality: string;
  };
  model_contract: {
    status: string;
    variable: string | null;
    unit: string | null;
    model_version: string | null;
    question: string;
  };
  sha256: Record<string, string>;
}

export interface J2Dataset {
  manifest: J2Manifest;
  boundary: GeoJSON.FeatureCollection<GeoJSON.Polygon | GeoJSON.MultiPolygon>;
  series: SeriesRow[];
  assetBaseUrl: string;
}

function requireValue(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function record(value: unknown, label: string): Record<string, unknown> {
  requireValue(value !== null && typeof value === 'object' && !Array.isArray(value), `${label} debe ser un objeto.`);
  return value as Record<string, unknown>;
}

function finiteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function validateManifest(value: unknown): J2Manifest {
  const manifest = record(value, 'El manifiesto');
  requireValue(manifest.schema_version === 'j2-1.0', 'Versión de contrato no admitida. Se requiere j2-1.0.');
  requireValue(typeof manifest.dataset_version === 'string', 'Falta la versión del paquete.');
  const reservoir = record(manifest.reservoir, 'reservoir');
  requireValue(typeof reservoir.id === 'string' && typeof reservoir.name === 'string', 'Faltan el identificador o el nombre del embalse.');
  const image = record(manifest.image, 'image');
  const bounds = image.bounds;
  requireValue(Array.isArray(bounds) && bounds.length === 4 && bounds.every(finiteNumber), 'La imagen necesita cuatro límites numéricos.');
  const [west, south, east, north] = bounds;
  requireValue(west >= -180 && east <= 180 && south >= -85 && north <= 85 && west < east && south < north, 'Límites geográficos inválidos. Usa [oeste, sur, este, norte].');
  requireValue(image.display_crs === 'EPSG:3857', 'La vista de imagen debe estar preparada en EPSG:3857.');
  requireValue(typeof image.acquired_at === 'string' && Number.isFinite(Date.parse(image.acquired_at)), 'La imagen necesita una fecha de adquisición válida.');
  requireValue(finiteNumber(image.width) && image.width > 0 && finiteNumber(image.height) && image.height > 0, 'Dimensiones de imagen inválidas.');
  requireValue(typeof image.source === 'string' && image.source.length > 0 && typeof image.scene_id === 'string', 'Documenta la fuente y la escena.');
  const boundary = record(manifest.boundary, 'boundary');
  requireValue(boundary.crs === 'EPSG:4326', 'El GeoJSON debe usar EPSG:4326.');
  requireValue(finiteNumber(boundary.mask_area_ha) && boundary.mask_area_ha >= 0, 'El área de máscara debe ser un número positivo.');
  const series = record(manifest.series, 'series');
  requireValue(typeof series.variable === 'string' && typeof series.label === 'string' && typeof series.unit === 'string', 'Documenta la variable y la unidad de la serie.');
  record(manifest.model_contract, 'model_contract');
  for (const filename of [image.url, image.geotiff_url, image.worldfile_url, image.projection_url, boundary.url, series.url]) {
    requireValue(typeof filename === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(filename) && !filename.includes('..'), 'Los recursos del paquete deben tener nombres de archivo locales.');
  }
  return value as J2Manifest;
}

/** Parse the quoted CSV format without turning absent values into zero. */
function parseCsvRecords(text: string): string[][] {
  requireValue(text.length <= 2_000_000, 'El CSV supera el límite de 2 MB.');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  const source = text.replace(/^\uFEFF/, '');
  for (let index = 0; index < source.length; index++) {
    const char = source[index];
    if (char === '"') {
      if (quoted && source[index + 1] === '"') { field += '"'; index++; }
      else quoted = !quoted;
    } else if (!quoted && char === ',') {
      row.push(field); field = '';
    } else if (!quoted && (char === '\n' || char === '\r')) {
      if (char === '\r' && source[index + 1] === '\n') index++;
      row.push(field);
      if (row.some(value => value.trim() !== '')) rows.push(row);
      row = []; field = '';
    } else field += char;
  }
  requireValue(!quoted, 'El CSV tiene comillas sin cerrar.');
  row.push(field);
  if (row.some(value => value.trim() !== '')) rows.push(row);
  return rows;
}

export function parseSeriesCsv(text: string, reservoirId: string): SeriesRow[] {
  const [header, ...records] = parseCsvRecords(text);
  requireValue(header && records.length >= 2 && records.length <= 5000, 'La serie necesita entre 2 y 5000 registros.');
  const required = ['reservoir_id', 'date', 'variable', 'value', 'unit', 'data_type', 'source', 'quality', 'model_version'];
  requireValue(new Set(header).size === header.length && required.every(key => header.includes(key)), 'El CSV debe incluir las nueve columnas del contrato J2.');
  let previousDate = '';
  const rows = records.map((columns, index): SeriesRow => {
    requireValue(columns.length === header.length, `Número de columnas incorrecto en el registro ${index + 1}.`);
    const item = Object.fromEntries(header.map((key, column) => [key, columns[column].trim()]));
    requireValue(item.reservoir_id === reservoirId, 'El identificador de embalse del CSV no coincide con el paquete.');
    requireValue(/^\d{4}-\d{2}-\d{2}$/.test(item.date) && Number.isFinite(Date.parse(item.date)), 'Usa fechas válidas con formato YYYY-MM-DD.');
    requireValue(new Date(item.date).toISOString().slice(0, 10) === item.date && item.date > previousDate, 'Las fechas deben ser válidas, únicas y estar ordenadas.');
    previousDate = item.date;
    const value = item.value === '' ? null : Number(item.value);
    requireValue(value === null || Number.isFinite(value), 'Cada valor debe ser numérico o estar vacío.');
    requireValue(['observed', 'simulated', 'demo'].includes(item.data_type), 'data_type debe ser observed, simulated o demo.');
    requireValue(item.variable.length > 0 && item.unit.length > 0 && item.source.length > 0, 'Faltan la variable, la unidad o la fuente de la serie.');
    requireValue(value !== null || item.quality === 'missing', 'Los valores ausentes deben llevar quality=missing.');
    return { ...item, value, data_type: item.data_type as DatumKind, model_version: item.model_version || null } as SeriesRow;
  });
  requireValue(rows.every(row => row.variable === rows[0].variable && row.unit === rows[0].unit && row.data_type === rows[0].data_type), 'Una serie debe mantener la misma variable, unidad y tipo de dato.');
  requireValue(rows.some(row => row.value !== null), 'La serie necesita al menos un valor disponible.');
  return rows;
}

export function validateBoundary(value: unknown, reservoirId: string): J2Dataset['boundary'] {
  const collection = record(value, 'GeoJSON');
  requireValue(collection.type === 'FeatureCollection' && Array.isArray(collection.features) && collection.features.length > 0 && collection.features.length <= 100, 'Usa un FeatureCollection con 1 a 100 polígonos.');
  let vertexCount = 0;
  for (const item of collection.features) {
    const feature = record(item, 'Feature');
    const properties = record(feature.properties, 'properties');
    requireValue(feature.type === 'Feature' && properties.reservoir_id === reservoirId, 'Cada polígono necesita el reservoir_id del paquete.');
    const geometry = record(feature.geometry, 'geometry');
    requireValue(geometry.type === 'Polygon' || geometry.type === 'MultiPolygon', 'El contorno debe ser Polygon o MultiPolygon.');
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
    requireValue(Array.isArray(polygons) && polygons.length > 0, 'Polígono vacío.');
    for (const polygon of polygons) {
      requireValue(Array.isArray(polygon) && polygon.length > 0, 'Polígono vacío.');
      for (const ring of polygon) {
        requireValue(Array.isArray(ring) && ring.length >= 4, 'Un anillo necesita cuatro vértices como mínimo.');
        for (const position of ring) {
          requireValue(Array.isArray(position) && position.length >= 2 && position.slice(0, 2).every(finiteNumber), 'Las coordenadas deben ser numéricas.');
          requireValue(Math.abs(position[0]) <= 180 && Math.abs(position[1]) <= 85, 'Coordenadas fuera del rango EPSG:4326.');
          vertexCount++;
        }
        requireValue(ring[0][0] === ring.at(-1)[0] && ring[0][1] === ring.at(-1)[1], 'Los anillos deben estar cerrados.');
      }
    }
  }
  requireValue(vertexCount <= 50_000, 'El contorno supera los 50.000 vértices.');
  return value as J2Dataset['boundary'];
}

export async function loadJ2Dataset(manifestUrl: string, signal?: AbortSignal): Promise<J2Dataset> {
  async function read(url: string): Promise<Response> {
    const response = await fetch(url, { signal, credentials: 'same-origin' });
    if (!response.ok) throw new Error(`No se pudo cargar el recurso (${response.status}).`);
    return response;
  }
  const manifest = validateManifest(await (await read(manifestUrl)).json());
  const assetBaseUrl = new URL('.', manifestUrl).href;
  const [boundaryResponse, seriesResponse] = await Promise.all([
    read(new URL(manifest.boundary.url, assetBaseUrl).href),
    read(new URL(manifest.series.url, assetBaseUrl).href),
  ]);
  const boundary = validateBoundary(await boundaryResponse.json(), manifest.reservoir.id);
  const series = parseSeriesCsv(await seriesResponse.text(), manifest.reservoir.id);
  requireValue(series[0].variable === manifest.series.variable && series[0].unit === manifest.series.unit && series[0].data_type === manifest.series.data_type, 'Los metadatos de la serie no coinciden con el CSV.');
  return { manifest, boundary, series, assetBaseUrl };
}

export function saveTextFile(filename: string, text: string, mime = 'application/json'): void {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function monthLabel(date: string): string {
  const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const [year, month] = date.split('-');
  return `${months[Number(month) - 1]} de ${year}`;
}
