import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { validateManifest, validateBoundary, parseSeriesCsv } from '../lib/j2-data.ts';

const path = 'public/j2-data/';
const manifest = validateManifest(JSON.parse(readFileSync(path + 'manifest.json', 'utf8')));
const polygon = JSON.parse(readFileSync(path + manifest.boundary.url, 'utf8'));
const csv = readFileSync(path + manifest.series.url, 'utf8');
const rows = parseSeriesCsv(csv, manifest.reservoir.id);
validateBoundary(polygon, manifest.reservoir.id);
assert.equal(rows.length, 12);
assert.equal(rows.filter(row => row.value === null).length, 1);
assert.equal(rows.find(row => row.date === '2021-05-06').value, null);
assert.equal(parseSeriesCsv(csv.replace('0.32', '0'), 'amani')[0].value, 0);
assert.throws(() => parseSeriesCsv(csv.replace('2021-02-06', '2021-02-30'), 'amani'));
assert.throws(() => parseSeriesCsv(csv.replace('2021-02-06', '2021-01-06'), 'amani'));
assert.throws(() => parseSeriesCsv(csv.replace('0.32', 'NaN'), 'amani'));
assert.throws(() => parseSeriesCsv(csv.replace('2021-05-06,valor_demostracion,,', '2021-05-06,valor_demostracion,NaN,'), 'amani'));
assert.throws(() => parseSeriesCsv(csv.replace('demo', 'unknown'), 'amani'));
assert.throws(() => parseSeriesCsv(csv.replace(',1,demo,', ',mg/L,demo,'), 'amani'));
assert.throws(() => parseSeriesCsv(csv, 'another-reservoir'));
assert.throws(() => validateManifest({ ...manifest, image: { ...manifest.image, bounds: [10, 5, -10, 6] } }));
assert.throws(() => validateManifest({ ...manifest, image: { ...manifest.image, url: 'https://untrusted.example/image.jpg' } }));
assert.throws(() => validateManifest({ ...manifest, image: { ...manifest.image, url: '../image.jpg' } }));
const brokenPolygon = structuredClone(polygon);
brokenPolygon.features[0].geometry.coordinates[0].pop();
assert.throws(() => validateBoundary(brokenPolygon, 'amani'));
const wrongCoordinates = structuredClone(polygon);
wrongCoordinates.features[0].geometry.coordinates[0][0] = [900, 5.5];
assert.throws(() => validateBoundary(wrongCoordinates, 'amani'));
for (const [filename, expected] of Object.entries(manifest.sha256)) {
  assert.equal(createHash('sha256').update(readFileSync(path + filename)).digest('hex'), expected, filename);
}
console.log('PASS J2 · lectura de manifiesto, GeoJSON y CSV; vacíos y cero; 12 rechazos de entradas inválidas; SHA-256 de 5 recursos.');
