export interface CatalogScene {
  scene_id: string;
  reservoir_id: string;
  acquired_at: string;
  cloud_cover_pct: number;
  manifest_url: string;
  model_status: 'unavailable';
}
export interface SceneCatalog {
  schema_version: 'catalog-1.0';
  source: string;
  scenes: CatalogScene[];
}

export function validateCatalog(value: unknown): SceneCatalog {
  if (!value || typeof value !== 'object') throw new Error('Catálogo inválido.');
  const catalog = value as SceneCatalog;
  if (catalog.schema_version !== 'catalog-1.0' || !Array.isArray(catalog.scenes) || !catalog.scenes.length || catalog.scenes.length > 1000) throw new Error('El catálogo necesita entre 1 y 1000 escenas.');
  const ids = new Set<string>();
  for (const scene of catalog.scenes) {
    if (!scene || typeof scene.scene_id !== 'string' || ids.has(scene.scene_id) || scene.reservoir_id !== 'amani' || !Number.isFinite(Date.parse(scene.acquired_at))) throw new Error('Escena duplicada o metadatos inválidos.');
    if (!Number.isFinite(scene.cloud_cover_pct) || scene.cloud_cover_pct < 0 || scene.cloud_cover_pct > 100 || scene.model_status !== 'unavailable') throw new Error('Estado o nubosidad de escena inválidos.');
    if (typeof scene.manifest_url !== 'string' || !/^\/j2-data\/[a-zA-Z0-9_./-]+\.json$/.test(scene.manifest_url) || scene.manifest_url.includes('..')) throw new Error('Ruta de manifiesto inválida.');
    ids.add(scene.scene_id);
  }
  return { ...catalog, scenes: [...catalog.scenes].sort((a,b) => a.acquired_at.localeCompare(b.acquired_at)) };
}

export async function loadCatalog(signal?: AbortSignal): Promise<SceneCatalog> {
  const response = await fetch('/api/catalogo?reservoir_id=amani', { signal, credentials: 'same-origin' });
  if (!response.ok) throw new Error('No se pudo consultar el catálogo de imágenes.');
  return validateCatalog(await response.json());
}

export function filterScenes(scenes: CatalogScene[], maxCloud: number): CatalogScene[] {
  return scenes.filter(scene => scene.cloud_cover_pct <= maxCloud);
}
