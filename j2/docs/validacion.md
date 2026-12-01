# Registro de validación J2

Paquete amani-j2-1.0. Revisión preparada el 30 de noviembre de 2026. Los requisitos son una propuesta para aceptación de la tutora.

| Comprobación | Resultado |
| --- | --- |
| Lector de datos | PASS: manifiesto, GeoJSON y CSV, doce registros, cero conservado y un vacío en mayo |
| Archivos inválidos | PASS: doce casos de rechazo por fechas, duplicados, valores, unidades, tipo, embalse, rutas, límites o geometría |
| Integridad | PASS: SHA-256 de JPEG, GeoTIFF, GeoJSON, STAC y CSV |
| Georreferenciación | PASS: RGB EPSG:32618, píxel 10 m, vista EPSG:3857 y geometría válida dentro del área de imagen |
| Reproducción | PASS: script completo descarga la escena pública, recorta, calcula NDWI, genera polígono y vista; reproduce 1048,01 ha y 1100 × 1841 píxeles |
| TypeScript | PASS: comprobación sin emisión |
| Construcción | PASS: construcción de producción |
| Navegador escritorio | PASS: tres pestañas, alternancia del contorno, zoom y centrado |
| Serie temporal | PASS: mayo muestra Sin dato y el filtro de tres registros reduce la tabla a tres filas |
| Importación local | PASS: GeoJSON inválido muestra error y conserva datos; GeoJSON y CSV válidos se cargan y se identifican sin verificar |
| Descarga de CSV | PASS: el navegador completa la descarga de la serie importada |
| Pantalla de 390 px | PASS: tres vistas navegables; contenido y ancho útil 375 px, sin desborde de página; tabla con desplazamiento propio |

## Repetir las comprobaciones

```bash
node --experimental-strip-types scripts/validate-j2.mjs
node node_modules/typescript/bin/tsc --noEmit
npm run build
python j2/scripts/verificar_georreferenciacion.py
```

La comprobación espacial requiere Python con GDAL. La reproducción completa es opcional y está documentada en el README de J2.

## Límites de la validación

La imagen corresponde a una escena real. El contorno es derivado provisional sin máscara de nubes específica del recorte; falta revisión científica. La serie es ficticia adimensional. No hay resultado real de un modelo de sedimentos. No se han realizado compilaciones ni mediciones nativas de Android o iOS, pruebas de carga multiusuario ni integración con cuentas institucionales.

## Ampliación de catálogo temporal

PASS: tres imágenes distintas con fecha, manifiesto y contorno propios; filtros por nubes 100/20/10; selector y botones anterior/siguiente; descarga asociada a la escena; ausencia explícita de resultado del modelo. En móvil a 390 píxeles se verificó ancho útil y de contenido de 375 píxeles, sin desborde de página, y cambio efectivo a septiembre.

PASS: pruebas de contrato, hashes de cada escena, fechas de polígonos y coherencia de metadatos. La API Python pasó tres pruebas HTTP de filtros, errores y acceso a manifiestos. La web consume actualmente la API del prototipo; la conexión institucional con GCP/GEE está pendiente.
