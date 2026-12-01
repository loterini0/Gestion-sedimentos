"""Verificar el paquete espacial J2 con Python y GDAL."""
import json
from pathlib import Path
from osgeo import gdal, ogr, osr

root = Path(__file__).resolve().parents[2] / 'public' / 'j2-data'
manifest = json.loads((root / 'manifest.json').read_text(encoding='utf-8'))
gdal.UseExceptions()
raster = gdal.Open(str(root / manifest['image']['geotiff_url']))
srs = osr.SpatialReference(wkt=raster.GetProjection())
assert srs.GetAuthorityCode(None) == '32618'
assert raster.RasterCount == 3
assert raster.GetGeoTransform()[1] == 10
assert raster.GetGeoTransform()[5] == -10
web = gdal.Open(str(root / manifest['image']['url']))
web_srs = osr.SpatialReference(wkt=web.GetProjection())
assert web_srs.GetAuthorityCode(None) == '3857'
assert [web.RasterXSize, web.RasterYSize] == [manifest['image']['width'], manifest['image']['height']]
geojson = json.loads((root / manifest['boundary']['url']).read_text(encoding='utf-8'))
west, south, east, north = manifest['image']['bounds']
for feature in geojson['features']:
    geometry = ogr.CreateGeometryFromJson(json.dumps(feature['geometry']))
    assert geometry.IsValid()
    xmin, xmax, ymin, ymax = geometry.GetEnvelope()
    assert west <= xmin < xmax <= east
    assert south <= ymin < ymax <= north
assert manifest['model_contract']['variable'] is None
assert manifest['model_contract']['unit'] is None
print('PASS geoespacial · GeoTIFF RGB EPSG:32618 a 10 m; vista EPSG:3857; polígono válido contenido en imagen; variable y unidad del modelo pendientes.')
