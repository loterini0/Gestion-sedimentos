"""Prepare a private, versioned monthly package. Does not upload or run the model.

Usage: python scripts/preparar_entrega.py entrada.json directorio_nuevo
Requires the pinned Python dependencies and Node >=24 for the shared contract.
"""
import argparse
import csv
import datetime
import hashlib
import json
import math
import pathlib
import shutil
import subprocess
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
MAX_FILE = 50_000_000


def load_json(path):
    def pairs(values):
        result = {}
        for key, value in values:
            if key in result:
                raise ValueError('Clave JSON repetida: ' + key)
            result[key] = value
        return result
    return json.loads(path.read_text(encoding='utf-8-sig'), object_pairs_hook=pairs,
                      parse_constant=lambda value: (_ for _ in ()).throw(ValueError('Número JSON no válido: ' + value)))


def shared_contract(name, value):
    code = ("import {" + name + "} from './lib/platform/" +
            ('contract.ts' if name == 'parseObservationsCsv' else 'delivery-contract.ts') + "';" +
            "let s='';for await(const part of process.stdin)s+=part;process.stdout.write(JSON.stringify(" + name + "(JSON.parse(s))));")
    process = subprocess.run(['node', '--experimental-strip-types', '--input-type=module', '-e', code],
                             input=json.dumps(value, allow_nan=False), text=True, capture_output=True, cwd=ROOT, timeout=30)
    if process.returncode:
        raise ValueError('Contrato de datos rechazado: ' + process.stderr[-2500:])
    return json.loads(process.stdout)


def prepare(config_path, output):
    config_path, output = pathlib.Path(config_path).resolve(), pathlib.Path(output).absolute()
    if output.exists():
        raise ValueError('La salida ya existe. Use otro directorio; no se sobrescriben versiones.')
    config = load_json(config_path)
    base = config_path.parent

    def source(name):
        value = config.get(name)
        if not isinstance(value, str):
            raise ValueError('Falta la ruta local de ' + name)
        path = (base / value).resolve()
        if not path.is_relative_to(base) or not path.is_file() or path.stat().st_size > MAX_FILE:
            raise ValueError('Archivo ausente, fuera de la carpeta o mayor a 50 MB: ' + name)
        return path

    series_path = source('series')
    if series_path.stat().st_size > 2_000_000:
        raise ValueError('La serie debe pesar hasta 2 MB.')
    csv_source = series_path.suffix.lower() == '.csv'
    extra_columns = []
    if csv_source:
        with series_path.open(encoding='utf-8-sig', newline='') as stream:
            reader = csv.DictReader(stream)
            fields = ['embalse','fecha','variable','valor','unidad','tipo_dato','fuente','calidad','cobertura_pct','version']
            if reader.fieldnames is None or not set(fields).issubset(reader.fieldnames) or len(set(reader.fieldnames)) != len(reader.fieldnames):
                raise ValueError('El CSV debe contener los diez campos acordados, sin columnas repetidas.')
            extra_columns = [name for name in reader.fieldnames if name not in fields]
            original_rows = list(reader)
        for row in original_rows:
            if None in row or any(v is None for v in row.values()):
                raise ValueError('Fila CSV con cantidad de columnas no válida.')
    else:
        original_rows = load_json(series_path)
        if isinstance(original_rows, dict):
            original_rows = original_rows.get('observaciones', original_rows.get('observations'))
    if not isinstance(original_rows, list):
        raise ValueError('Se requiere una lista de observaciones o un CSV con los diez campos.')
    period = config.get('periodo')
    if not isinstance(period, str) or len(period) != 10 or not period.endswith('-01'):
        raise ValueError('Declare el periodo como AAAA-MM-01.')
    rows = [dict(r) for r in original_rows if isinstance(r, dict) and str(r.get('fecha', ''))[:7] == period[:7]]
    warnings = []
    if extra_columns:
        warnings.append('Las columnas adicionales se conservan en serie_origen.json: ' + ', '.join(extra_columns))
    if len(rows) != len(original_rows):
        warnings.append(f'Se seleccionaron {len(rows)} de {len(original_rows)} registros para el mes indicado; la serie de origen se conserva en JSON.')
    aliases = config.get('alias_embalse', [])
    if not isinstance(aliases, list) or any(not isinstance(v, str) for v in aliases):
        raise ValueError('alias_embalse debe ser una lista explícita de nombres equivalentes al mismo embalse.')
    for row in rows:
        datetime.date.fromisoformat(row['fecha'])
        if csv_source:
            row['cobertura_pct'] = float(row['cobertura_pct'])
            row['valor'] = None if row.get('calidad') != 'valido' or not row['valor'].strip() else float(row['valor'])
        if row.get('embalse') in aliases:
            row['embalse'] = config.get('embalse', {}).get('id')
        if row.get('fecha') != period:
            warnings.append('Se conserva la fecha original en serie_origen y se usa el primer día como etiqueta del compuesto mensual.')
        row['fecha'] = period
        if row.get('calidad') != 'valido':
            row['valor'] = None
    warnings = list(dict.fromkeys(warnings))
    inventory = load_json(source('inventario'))
    boundary = None
    if config.get('poligono'):
        boundary = load_json(source('poligono'))
        from shapely.geometry import shape
        from shapely.validation import explain_validity
        for feature in boundary.get('features', []):
            geometry = shape(feature.get('geometry'))
            if geometry.geom_type not in ['Polygon', 'MultiPolygon'] or geometry.is_empty or not geometry.is_valid:
                raise ValueError('Geometría no válida: ' + explain_validity(geometry))
    else:
        warnings.append('Contorno no entregado. El visor no reutilizará un polígono de demostración.')
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='recepcion-', dir=output.parent) as staging:
        stage = pathlib.Path(staging)
        files = []

        def descriptor(key, mime, product, use, quality='valido', **extra):
            ext = {'text/csv': 'csv', 'application/json': 'json', 'application/geo+json': 'geojson', 'image/tiff': 'tif', 'image/png': 'png'}[mime]
            path = stage / (key + '.' + ext)
            data = path.read_bytes()
            if len(data) > MAX_FILE:
                raise ValueError('Archivo mayor a 50 MB: ' + path.name)
            files.append(dict(key=key, nombre=path.name, bytes=len(data), sha256=hashlib.sha256(data).hexdigest(),
                              mime=mime, producto=product, uso=use, calidad=quality, **extra))

        def write_json(name, value):
            (stage / name).write_text(json.dumps(value, ensure_ascii=False, allow_nan=False, separators=(',', ':')) + '\n', encoding='utf-8')

        write_json('serie_origen.json', original_rows)
        descriptor('serie_origen', 'application/json', 'serie', 'original')
        # Canonical CSV is generated after parsing the monthly package below.
        write_json('inventario_json.json', inventory)
        descriptor('inventario_json', 'application/json', 'inventario', 'original')
        if boundary is not None:
            write_json('poligono_geojson.geojson', boundary)
            descriptor('poligono_geojson', 'application/geo+json', 'poligono_agua', 'original',
                       config.get('calidad_contorno', 'valido'), epsg=4326)

        rasters = config.get('rasters', {})
        for product, key in [('rgb', 'rgb'), ('ndti', 'ndti'), ('mascara_agua', 'mascara')]:
            if product not in rasters:
                warnings.append('Producto no entregado: ' + product)
                continue
            spec = rasters[product]
            if not isinstance(spec, dict) or spec.get('calidad') not in ['valido', 'parcial', 'no_valido']:
                raise ValueError('Declare ruta y calidad de ' + product)
            path = (base / spec.get('ruta', '')).resolve()
            if not path.is_relative_to(base) or not path.is_file() or path.stat().st_size > MAX_FILE:
                raise ValueError('COG ausente, fuera de la carpeta o mayor a 50 MB: ' + product)
            bounds, epsg = render_cog(path, stage / (key + '_vista.png'), product)
            shutil.copyfile(path, stage / (key + '_cog.tif'))
            descriptor(key + '_cog', 'image/tiff', product, 'original', spec['calidad'], epsg=epsg)
            descriptor(key + '_vista', 'image/png', product, 'vista', spec['calidad'], bounds=bounds)
        # Shared TS contract is authoritative for dates, domains, IDs and CSV escaping.
        code = "import {parseObservations,observationsCsv} from './lib/platform/contract.ts';let s='';for await(const p of process.stdin)s+=p;process.stdout.write(observationsCsv(parseObservations(JSON.parse(s))));"
        result = subprocess.run(['node', '--experimental-strip-types', '--input-type=module', '-e', code], input=json.dumps(rows), cwd=ROOT, text=True, capture_output=True, timeout=30)
        if result.returncode:
            raise ValueError('Serie mensual no válida: ' + result.stderr[-2000:])
        # CSV for consultation redacts non-valid numeric values, consistently with the API.
        (stage / 'serie_csv.csv').write_text(result.stdout, encoding='utf-8', newline='')
        descriptor('serie_csv', 'text/csv', 'serie', 'original')
        # The prepared package also redacts such values. The unmodified values remain in serie_origen.
        rows = shared_contract('parseObservationsCsv', result.stdout)
        manifest = dict(schema_version='1.0', embalse=config.get('embalse'), periodo=period,
                        version=config.get('version'), tipo_dato=config.get('tipo_dato'), fuente=config.get('fuente'),
                        observaciones=rows, contorno=boundary, inventario=inventory, archivos=files,
                        informe=dict(preparador='preparar_entrega.py/1.0', advertencias=warnings))
        manifest = shared_contract('parseDelivery', manifest)
        write_json('paquete.json', manifest)
        if (stage / 'paquete.json').stat().st_size > 2_000_000:
            raise ValueError('Paquete JSON mayor a 2 MB. Reduzca la geometría conservando una copia original.')
        stage.rename(output)
    return manifest


def render_cog(path, output, product):
    import numpy as np
    import rasterio
    from rasterio.enums import Resampling, MaskFlags
    from rasterio.vrt import WarpedVRT
    from PIL import Image
    with rasterio.open(path) as src:
        epsg = src.crs.to_epsg() if src.crs else None
        if not epsg or src.transform.is_identity or src.width * src.height > 64_000_000 or src.count > 8:
            raise ValueError('COG sin EPSG/georreferenciación válida o con más de 64 millones de píxeles.')
        if src.driver != 'GTiff' or src.tags(ns='IMAGE_STRUCTURE').get('LAYOUT') != 'COG':
            raise ValueError('Se requiere un COG válido, no un TIFF sin optimizar: ' + path.name)
        if (product == 'rgb' and src.count < 3) or (product != 'rgb' and src.count != 1):
            raise ValueError('Cantidad de bandas no válida: ' + product)
        if product != 'rgb':
            if src.nodata is None and all(MaskFlags.all_valid in flags for flags in src.mask_flag_enums):
                raise ValueError('Declare NoData o una máscara de validez para ' + product)
            for _, window in src.block_windows(1):
                data = src.read(1, window=window, masked=True).compressed()
                if not np.isfinite(data).all() or (product == 'ndti' and ((data < -1).any() or (data > 1).any())):
                    raise ValueError('NDTI fuera de [-1,1] o valores no finitos fuera de NoData.')
                if product == 'mascara_agua' and not np.isin(data, [0, 1]).all():
                    raise ValueError('La máscara debe usar 0=fondo, 1=agua y NoData explícito.')
        with WarpedVRT(src, crs='EPSG:4326') as vrt:
            factor = min(1, 1024 / max(vrt.width, vrt.height))
            width, height = max(1, round(vrt.width * factor)), max(1, round(vrt.height * factor))
            indexes = [1, 2, 3] if product == 'rgb' else [1]
            data = vrt.read(indexes, out_shape=(len(indexes), height, width), masked=True,
                            resampling=Resampling.nearest if product == 'mascara_agua' else Resampling.bilinear)
            values = data.filled(0).astype(float)
            valid = ~np.ma.getmaskarray(data).any(axis=0)
            valid &= np.isfinite(values).all(axis=0)
            rgba = np.zeros((height, width, 4), dtype=np.uint8)
            if product == 'rgb':
                for i in range(3):
                    band = values[i]
                    if src.dtypes[i] == 'uint8':
                        rgba[:, :, i] = np.clip(band, 0, 255).astype(np.uint8)
                    elif valid.any():
                        low, high = np.percentile(band[valid], [2, 98])
                        rgba[:, :, i] = np.clip((band - low) / max(high - low, 1e-12) * 255, 0, 255).astype(np.uint8)
            elif product == 'ndti':
                value = np.clip(values[0], -1, 1)
                for i, (low, mid, high) in enumerate(zip([38, 70, 83], [245, 245, 220], [156, 74, 34])):
                    rgba[:, :, i] = np.where(value <= 0, low + (value + 1) * (mid - low), mid + value * (high - mid)).astype(np.uint8)
            else:
                rgba[:, :, :3] = [40, 185, 179]
                valid &= values[0] == 1
            rgba[:, :, 3] = np.where(valid, 255, 0).astype(np.uint8)
            Image.fromarray(rgba).save(output, optimize=True)
            bounds = list(vrt.bounds)
            if not all(math.isfinite(v) for v in bounds):
                raise ValueError('Extensión WGS 84 no válida.')
    return bounds, epsg


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('entrada')
    parser.add_argument('salida')
    args = parser.parse_args()
    try:
        manifest = prepare(args.entrada, args.salida)
        print(f"Paquete preparado: {args.salida}. {len(manifest['observaciones'])} registros, {len(manifest['archivos'])} archivos. No se ha cargado ni publicado.")
        for warning in manifest['informe']['advertencias']:
            print('Aviso: ' + warning)
    except (ValueError, OSError, KeyError, TypeError, subprocess.SubprocessError) as error:
        parser.exit(1, str(error) + '\n')
