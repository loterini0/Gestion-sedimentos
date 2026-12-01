import catalog from '../../../public/j2-data/catalog.json';
import { validateCatalog } from '../../../lib/catalog';

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const reservoir = params.get('reservoir_id') ?? 'amani';
  if (reservoir !== 'amani') return Response.json({ error: 'Embalse no disponible.' }, { status: 404 });
  const from = params.get('date_from');
  const to = params.get('date_to');
  const cloudText = params.get('max_cloud_cover');
  const cloud = cloudText !== null && cloudText.trim() === '' ? NaN : Number(cloudText ?? 100);
  const dateIsValid = (value: string | null) => value === null || /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;
  if (!dateIsValid(from) || !dateIsValid(to) || from && to && from > to || !Number.isFinite(cloud) || cloud < 0 || cloud > 100) return Response.json({ error: 'Filtros inválidos.' }, { status: 400 });
  const data = validateCatalog(catalog);
  const scenes = data.scenes.filter(scene => (!from || scene.acquired_at.slice(0,10) >= from) && (!to || scene.acquired_at.slice(0,10) <= to) && scene.cloud_cover_pct <= cloud);
  return Response.json({ ...data, scenes, count: scenes.length }, { headers: { 'Cache-Control': 'private, max-age=60' } });
}
