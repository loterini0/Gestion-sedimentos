import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createHash } from 'node:crypto';
import { validateCatalog, filterScenes } from '../lib/catalog.ts';
import { validateManifest, validateBoundary, parseSeriesCsv } from '../lib/j2-data.ts';

const catalog = validateCatalog(JSON.parse(readFileSync('public/j2-data/catalog.json', 'utf8')));
assert.equal(catalog.scenes.length, 3);
assert.equal(filterScenes(catalog.scenes, 20).length, 2);
assert.equal(filterScenes(catalog.scenes, 10).length, 1);
assert.equal(filterScenes(catalog.scenes, 0).length, 0);
const imageHashes = new Set();
for (const scene of catalog.scenes) {
  const manifestPath = join('public', scene.manifest_url);
  const folder = dirname(manifestPath);
  const manifest = validateManifest(JSON.parse(readFileSync(manifestPath, 'utf8')));
  assert.equal(manifest.image.scene_id, scene.scene_id);
  assert.equal(manifest.image.acquired_at, scene.acquired_at);
  assert.equal(manifest.image.scene_cloud_cover_pct, scene.cloud_cover_pct);
  assert.equal(scene.model_status, 'unavailable');
  assert.equal(manifest.model_contract.variable, null);
  const boundary = validateBoundary(JSON.parse(readFileSync(join(folder, manifest.boundary.url), 'utf8')), 'amani');
  assert.equal(boundary.features[0].properties.date, scene.acquired_at.slice(0,10));
  assert.equal(parseSeriesCsv(readFileSync(join(folder, manifest.series.url), 'utf8'), 'amani')[0].data_type, 'demo');
  for (const [file, hash] of Object.entries(manifest.sha256)) assert.equal(createHash('sha256').update(readFileSync(join(folder, file))).digest('hex'), hash, file);
  imageHashes.add(manifest.sha256[manifest.image.url]);
}
assert.equal(imageHashes.size, 3, 'Las fechas deben tener imágenes diferentes.');
for (const edit of [
  c => c.scenes.push(c.scenes[0]),
  c => c.scenes[0].cloud_cover_pct = 101,
  c => c.scenes[0].acquired_at = 'invalid',
  c => c.scenes[0].manifest_url = '/j2-data/../secret.json',
  c => c.scenes[0].model_status = 'available',
]) {
  const invalid = structuredClone(catalog); edit(invalid); assert.throws(() => validateCatalog(invalid));
}
console.log('PASS catálogo: 3 escenas con imágenes distintas, metadatos y hashes coherentes, máscaras de su fecha, ausencia de modelo, filtros y rechazos.');
