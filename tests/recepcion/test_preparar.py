"""Synthetic rasters and identities only; no network or hosted writes."""
import importlib.util
import json
import pathlib
import tempfile
import unittest

import numpy as np
import rasterio
from rasterio.transform import from_bounds
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('preparer', ROOT / 'scripts/preparar_entrega.py')
preparer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(preparer)


class ReceptionTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='fixture-recepcion-')
        self.addCleanup(self.temp.cleanup)
        self.base = pathlib.Path(self.temp.name)
        rows = json.loads((ROOT / 'public/platform-demo/amani.json').read_text())['observations']
        for row in rows:
            row.update(embalse='fixture', version='test-1')
        self.write('series.json', rows)
        self.write('inventario.json', {'fuente': 'Pruebas sintéticas', 'numero_escenas': 0, 'escenas': []})
        self.geometry = {'type': 'FeatureCollection', 'features': [{'type': 'Feature', 'properties': {'embalse': 'fixture', 'fecha': '2021-08-01'}, 'geometry': {'type': 'Polygon', 'coordinates': [[[-75, 5], [-74.98, 5], [-74.98, 5.02], [-75, 5.02], [-75, 5]]]}}]}
        self.write('agua.geojson', self.geometry)
        self.config = {'embalse': {'id': 'fixture', 'nombre': 'Embalse sintético de prueba', 'region': 'Pruebas', 'pais': 'Colombia'},
                       'periodo': '2021-08-01', 'version': 'test-1', 'tipo_dato': 'demo', 'fuente': 'Pruebas sintéticas',
                       'series': 'series.json', 'inventario': 'inventario.json', 'poligono': 'agua.geojson', 'rasters': {}}

    def write(self, name, value):
        (self.base / name).write_text(json.dumps(value), encoding='utf-8')

    def run_prepare(self):
        self.write('entrada.json', self.config)
        return preparer.prepare(self.base / 'entrada.json', self.base / 'salida')

    def raster(self, product, bad=False):
        bands = 3 if product == 'rgb' else 1
        dtype = 'float32' if product == 'ndti' else 'uint8'
        data = np.full((bands, 16, 18), 0.2 if product == 'ndti' else 1 if product == 'mascara_agua' else 80, dtype=dtype)
        nodata = -9999 if product == 'ndti' else 255 if product == 'mascara_agua' else 0
        data[:, 0, 0] = nodata
        if bad:
            data[:, 4, 4] = 1.5018
        path = self.base / (product + '.tif')
        with rasterio.open(path, 'w', driver='COG', width=18, height=16, count=bands, dtype=dtype,
                           crs='EPSG:4326', transform=from_bounds(-75, 5, -74.98, 5.02, 18, 16), nodata=nodata, blocksize=128) as dst:
            dst.write(data)
        self.config['rasters'][product] = {'ruta': path.name, 'calidad': 'valido'}
        return path

    def test_series_and_polygon_without_rasters_are_explicitly_partial(self):
        package = self.run_prepare()
        self.assertEqual(len(package['observaciones']), 5)
        self.assertEqual(len(package['archivos']), 4)
        self.assertTrue(any('no entregado: ndti' in v for v in package['informe']['advertencias']))
        self.assertFalse((self.base / 'salida/ndti_vista.png').exists())
        self.assertFalse(any(f['nombre'].endswith('.jpg') for f in package['archivos']))

    def test_complete_cog_package_preserves_originals_and_georeferenced_nodata_views(self):
        original = {product: self.raster(product).read_bytes() for product in ['rgb', 'ndti', 'mascara_agua']}
        package = self.run_prepare()
        self.assertEqual(len(package['archivos']), 10)
        for product, key in [('rgb', 'rgb'), ('ndti', 'ndti'), ('mascara_agua', 'mascara')]:
            self.assertEqual((self.base / f'salida/{key}_cog.tif').read_bytes(), original[product])
            descriptor = next(f for f in package['archivos'] if f['key'] == key + '_vista')
            self.assertAlmostEqual(descriptor['bounds'][0], -75, places=4)
            with Image.open(self.base / 'salida' / descriptor['nombre']) as png:
                self.assertEqual(png.mode, 'RGBA')
                self.assertEqual(png.getpixel((0, 0))[3], 0)
                self.assertLessEqual(max(png.size), 1024)

    def test_ndti_outside_domain_is_rejected_and_nothing_is_published(self):
        self.raster('ndti', bad=True)
        with self.assertRaisesRegex(ValueError, 'NDTI fuera'):
            self.run_prepare()
        self.assertFalse((self.base / 'salida').exists())

    def test_geojson_self_intersection_is_rejected_without_repair(self):
        self.geometry['features'][0]['geometry']['coordinates'] = [[[-75, 5], [-74.98, 5.02], [-75, 5.02], [-74.98, 5], [-75, 5]]]
        self.write('agua.geojson', self.geometry)
        with self.assertRaisesRegex(ValueError, 'Geometría no válida'):
            self.run_prepare()

    def test_missing_series_and_outside_paths_are_rejected(self):
        self.config['series'] = '../outside.json'
        with self.assertRaisesRegex(ValueError, 'fuera de la carpeta'):
            self.run_prepare()

    def test_versions_are_exclusive_and_cannot_be_overwritten(self):
        self.run_prepare()
        before = (self.base / 'salida/paquete.json').read_bytes()
        with self.assertRaisesRegex(ValueError, 'ya existe'):
            self.run_prepare()
        self.assertEqual((self.base / 'salida/paquete.json').read_bytes(), before)

    def test_no_valid_values_are_invented_for_partial_month(self):
        self.config['periodo'] = '2021-09-01'
        self.config.pop('poligono')
        package = self.run_prepare()
        self.assertTrue(all(row['valor'] is None for row in package['observaciones']))
        self.assertTrue(all(row['calidad'] == 'parcial' for row in package['observaciones']))

    def test_wrong_month_or_wrong_reservoir_never_falls_back(self):
        self.config['embalse']['id'] = 'another'
        with self.assertRaisesRegex(ValueError, 'Contrato de datos rechazado'):
            self.run_prepare()

    def test_month_end_label_and_explicit_alias_preserve_original_dates(self):
        rows = json.loads((self.base / 'series.json').read_text())
        for row in rows:
            if row['fecha'] == '2021-08-01':
                row.update(fecha='2021-08-31', embalse='Nombre de prueba')
        self.write('series.json', rows)
        self.config['alias_embalse'] = ['Nombre de prueba']
        package = self.run_prepare()
        self.assertTrue(all(r['fecha'] == '2021-08-01' and r['embalse'] == 'fixture' for r in package['observaciones']))
        original = json.loads((self.base / 'salida/serie_origen.json').read_text())
        self.assertTrue(any(r['fecha'] == '2021-08-31' for r in original))

    def test_multiple_scenes_for_the_same_variable_are_not_aggregated_implicitly(self):
        rows = json.loads((self.base / 'series.json').read_text())
        rows.append({**rows[0], 'fecha': '2021-08-31'})
        self.write('series.json', rows)
        with self.assertRaisesRegex(ValueError, 'Serie mensual no válida'):
            self.run_prepare()


if __name__ == '__main__':
    unittest.main()
