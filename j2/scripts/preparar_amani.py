"""Recrear los archivos espaciales J2 a partir de una escena pública Sentinel-2.

Requiere Python con GDAL y NumPy. Ejemplo, desde la raíz del repositorio
    python j2/scripts/preparar_amani.py --output public/j2-data

La serie temporal de demostración y el contrato se mantienen en el repositorio.
El contorno es provisional y requiere revisión del equipo investigador.
"""

import argparse
import hashlib
import json
import tempfile
import urllib.request
from pathlib import Path

import numpy as np
from osgeo import gdal, ogr, osr

SCENE_ID = 'S2B_18NWM_20210806_1_L2A'
SCENE_DATE = '2021-08-06'
SCENE_URL = f'https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/{SCENE_ID}'
CROP_WEST_NORTH_EAST_SOUTH = [-74.99, 5.60, -74.84, 5.35]
NDWI_THRESHOLD = 0.15


def reference(epsg):
    srs = osr.SpatialReference()
    srs.ImportFromEPSG(epsg)
    srs.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
    return srs


def clip_band(scene, asset, destination):
    return gdal.Translate(
        str(destination),
        '/vsicurl/' + scene['assets'][asset]['href'],
        projWin=CROP_WEST_NORTH_EAST_SOUTH,
        projWinSRS='EPSG:4326',
        creationOptions=['COMPRESS=DEFLATE', 'TILED=YES'],
    )


def derive_boundary(green_ds, nir_ds, work_dir, output):
    green = green_ds.ReadAsArray().astype('float32')
    nir = nir_ds.ReadAsArray().astype('float32')
    valid = (green > 0) & (nir > 0)
    ndwi = np.divide(green - nir, green + nir, out=np.zeros_like(green), where=valid)
    water = (valid & (ndwi > NDWI_THRESHOLD)).astype('uint8')
    raster = gdal.GetDriverByName('GTiff').Create(
        str(work_dir / 'mask.tif'), green_ds.RasterXSize, green_ds.RasterYSize,
        1, gdal.GDT_Byte, ['COMPRESS=DEFLATE'],
    )
    raster.SetGeoTransform(green_ds.GetGeoTransform())
    raster.SetProjection(green_ds.GetProjection())
    band = raster.GetRasterBand(1)
    band.WriteArray(water)
    band.SetNoDataValue(0)
    raster.FlushCache()
    srs = reference(32618)
    vector = ogr.GetDriverByName('Memory').CreateDataSource('water')
    layer = vector.CreateLayer('water', srs=srs, geom_type=ogr.wkbPolygon)
    layer.CreateField(ogr.FieldDefn('water', ogr.OFTInteger))
    gdal.Polygonize(band, band.GetMaskBand(), layer, 0, [], callback=None)
    candidates = []
    for feature in layer:
        if feature.GetField('water') == 1:
            geometry = feature.GetGeometryRef().Clone()
            candidates.append((geometry.GetArea(), geometry))
    if not candidates:
        raise ValueError('La máscara no produjo polígonos de agua.')
    area, geometry = max(candidates, key=lambda item: item[0])
    area_ha = round(area / 10000, 2)
    geometry = geometry.SimplifyPreserveTopology(20)
    geometry.Transform(osr.CoordinateTransformation(srs, reference(4326)))
    feature = {
        'type': 'Feature',
        'properties': {
            'reservoir_id': 'amani',
            'name': 'Máscara de agua provisional',
            'data_type': 'derived_provisional',
            'source': f'Sentinel-2 L2A · Earth Search · {SCENE_ID}',
            'date': SCENE_DATE,
            'method': 'NDWI (B03-B08)/(B03+B08) > 0.15; mayor componente conexo; simplificación de 20 m',
            'area_mask_ha': area_ha,
            'validation': 'Pendiente de revisión del equipo investigador',
            'version': 'j2-1.0',
        },
        'geometry': json.loads(geometry.ExportToJson()),
    }
    (output / 'amani_boundary.geojson').write_text(
        json.dumps({'type': 'FeatureCollection', 'features': [feature]}, ensure_ascii=False, indent=2),
        encoding='utf-8',
    )
    return area_ha


def main():
    global SCENE_ID, SCENE_URL, SCENE_DATE
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--scene', default=SCENE_ID, help='Identificador de escena Sentinel-2 L2A de Earth Search')
    parser.add_argument('--output', type=Path, default=Path('public/j2-data'))
    args = parser.parse_args()
    if not args.scene.replace("_", "").isalnum():
        parser.error("Identificador de escena inválido")
    SCENE_ID = args.scene
    SCENE_URL = f"https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/{SCENE_ID}"
    args.output.mkdir(parents=True, exist_ok=True)
    gdal.UseExceptions()
    gdal.SetConfigOption('GDAL_DISABLE_READDIR_ON_OPEN', 'EMPTY_DIR')
    gdal.SetConfigOption('CPL_VSIL_CURL_ALLOWED_EXTENSIONS', '.tif')
    gdal.SetConfigOption('GDAL_HTTP_MAX_RETRY', '2')
    gdal.SetConfigOption('GDAL_HTTP_TIMEOUT', '40')
    with urllib.request.urlopen(SCENE_URL, timeout=40) as response:
        scene = json.load(response)
    SCENE_DATE = scene['properties']['datetime'][:10]
    (args.output / 'scene.stac.json').write_text(json.dumps(scene, indent=2), encoding='utf-8')
    with tempfile.TemporaryDirectory(prefix='amani-j2-') as directory:
        work = Path(directory)
        visual = clip_band(scene, 'visual', work / 'rgb.tif')
        green = clip_band(scene, 'green', work / 'green.tif')
        nir = clip_band(scene, 'nir', work / 'nir.tif')
        gdal.Translate(
            str(args.output / 'amani_rgb_georreferenciada.tif'), visual,
            creationOptions=['COMPRESS=JPEG', 'PHOTOMETRIC=YCBCR', 'TILED=YES', 'JPEG_QUALITY=90'],
        )
        area_ha = derive_boundary(green, nir, work, args.output)
        preview = gdal.Warp(
            str(work / 'web.tif'), visual, dstSRS='EPSG:3857', width=1100,
            resampleAlg='bilinear', creationOptions=['COMPRESS=DEFLATE'],
        )
        gdal.Translate(
            str(args.output / 'amani_web.jpg'), preview, format='JPEG',
            creationOptions=['QUALITY=88', 'WORLDFILE=YES'],
        )
        worldfile = args.output / 'amani_web.wld'
        if worldfile.exists():
            worldfile.replace(args.output / 'amani_web.jgw')
        (args.output / 'amani_web.prj').write_text(reference(3857).ExportToWkt(), encoding='utf-8')
        transform = preview.GetGeoTransform()
        to_wgs84 = osr.CoordinateTransformation(reference(3857), reference(4326))
        west, north, _ = to_wgs84.TransformPoint(transform[0], transform[3])
        east, south, _ = to_wgs84.TransformPoint(
            transform[0] + preview.RasterXSize * transform[1],
            transform[3] + preview.RasterYSize * transform[5],
        )
        manifest_path = args.output / 'manifest.json'
        if manifest_path.exists():
            manifest = json.loads(manifest_path.read_text(encoding='utf-8'))
            manifest['image'].update(acquired_at=scene['properties']['datetime'], scene_id=SCENE_ID, scene_cloud_cover_pct=scene['properties']['eo:cloud_cover'], catalog_url=SCENE_URL)
            manifest['dataset_version'] = f'amani-{SCENE_DATE}-v1'
            manifest['image']['bounds'] = [west, south, east, north]
            manifest['image']['width'] = preview.RasterXSize
            manifest['image']['height'] = preview.RasterYSize
            manifest['boundary']['mask_area_ha'] = area_ha
            for filename in manifest['sha256']:
                manifest['sha256'][filename] = hashlib.sha256((args.output / filename).read_bytes()).hexdigest()
            manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'Paquete espacial preparado en {args.output}. Máscara provisional de {area_ha} ha.')


if __name__ == '__main__':
    main()
