# Contrato de datos propuesto para J2

El contrato j2-1.0 permite consultar imágenes, polígonos y series sin fijar la variable del modelo. Su confirmación corresponde al responsable de procesamiento y a la tutora.

## Paquete

`public/j2-data/manifest.json` identifica el embalse, las rutas de los recursos, los sistemas de coordenadas, la fecha de imagen y la versión del conjunto. Los nombres de recursos son locales al paquete. La interfaz carga este manifiesto y después sus archivos GeoJSON y CSV.

| Campo común | Regla |
| --- | --- |
| reservoir_id | Identificador estable del embalse, amani en el piloto |
| date o acquired_at | Fecha ISO 8601 de la observación o del resultado |
| variable | Identificador de la magnitud representada |
| value | Número finito o valor ausente explícito |
| unit | Unidad de la variable, 1 para la serie adimensional de demostración |
| data_type | observed, simulated o demo en series; derived_provisional en el contorno |
| source | Procedencia verificable o generador de demostración |
| quality | Estado documentado, missing para un valor ausente |
| coverage | Campo por acordar para resultados reales, indicando su definición y unidad |
| model_version | Versión de modelo si existe, null o vacío cuando no corresponde |
| dataset_version | Versión del paquete, actualmente amani-j2-1.0 |

## Imagen

Se conserva un GeoTIFF con EPSG:32618 y píxel original de 10 m. La vista JPEG se reproyecta a EPSG:3857 y usa bounds expresados en EPSG:4326 con orden oeste, sur, este, norte. Los archivos JGW y PRJ conservan la ubicación de esa vista. El JPEG y el TIFF RGB son productos de visualización comprimidos. Para repetir el cálculo del índice se leen las bandas B03 y B08 originales del catálogo con el script incluido.

## Contorno

FeatureCollection GeoJSON conforme al orden longitud, latitud de EPSG:4326. Cada Feature incluye properties.reservoir_id, date, source, data_type, method y version. Se admiten Polygon y MultiPolygon. Los anillos deben cerrarse. El ejemplo usa NDWI mayor que 0,15, conserva el componente conectado más grande y simplifica la geometría 20 m. area_mask_ha se obtiene de los píxeles antes de simplificar y no se recalcula a partir del GeoJSON.

## Serie

CSV UTF-8 con cabecera `reservoir_id,date,variable,value,unit,data_type,source,quality,model_version`. Las fechas son válidas, únicas y ascendentes. Cada archivo conserva una sola variable, unidad y tipo de dato. Un value vacío exige quality=missing. El cero es un valor disponible. Los vacíos interrumpen la línea de la gráfica. El importador acepta hasta 5000 registros y 2 MB por archivo.

La serie de demostración contiene doce fechas de 2021, once valores ficticios y un vacío en mayo. La fecha seleccionada de la serie no cambia la imagen, cuya adquisición sigue siendo 6 de agosto de 2021. No hay correspondencia científica entre esa curva y la imagen.

## Interfaz de acceso

`loadJ2Dataset(manifestUrl, signal)` devuelve manifiesto, contorno, serie y URL base. El adaptador valida antes de entregar el conjunto a React. Un servicio Python puede exponer el mismo contrato en una etapa posterior. Los secretos y las credenciales se gestionan en el backend institucional.

## Campos por confirmar en la reunión

La pregunta central es qué variable entregará el modelo, en qué unidad y con qué representación espacial o temporal. Esa respuesta debe precisar su identificador, significado físico, unidades, fechas, escenarios, resolución, valores ausentes, calidad, cobertura, incertidumbre si existe y versión. El esquema permite ampliar el manifiesto manteniendo un adaptador separado de la interfaz.
