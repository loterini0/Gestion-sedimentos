# Catálogo temporal de imágenes de Amaní

Ampliación del prototipo HERMES 64400. El catálogo contiene tres escenas públicas reales de Sentinel-2B adquiridas el 6 de agosto, 15 de septiembre y 14 de noviembre de 2021. Las fechas son ejemplos disponibles, sin restricción de año en el contrato.

Cada registro identifica escena, embalse, fecha UTC, nubosidad de la escena completa, ruta del manifiesto y disponibilidad de resultados. El selector cambia la imagen, el contorno provisional, el área de máscara, la procedencia y las descargas. El estado de carga conserva la escena anterior hasta completar la nueva imagen y sus datos; una lectura fallida muestra el error.

La serie sintética es independiente. Cambiar una escena no convierte esos valores en resultados científicos. Todas las escenas muestran “Sin resultado del modelo para esta escena”. Las máscaras NDWI pueden ser parciales por nubes o por el umbral heurístico y requieren revisión científica. Sus áreas no permiten inferir cambios reales del embalse ni sedimentación.

## API del prototipo

`GET /api/catalogo?reservoir_id=amani`

Filtros opcionales: `date_from=2021-09-01`, `date_to=2021-12-31`, `max_cloud_cover=20`. Fechas inclusivas YYYY-MM-DD; nubosidad entre 0 y 100. Devuelve escenas ordenadas, `count`, `schema_version=catalog-1.0` y fuente. Un filtro válido sin coincidencias devuelve una lista vacía. Filtros inválidos: HTTP 400. Embalse desconocido: HTTP 404.

El JSON se conserva en `public/j2-data/catalog.json`. Cada `manifest_url` apunta a un paquete con los formatos de J2 y límites geográficos propios. Añadir escenas requiere publicar sus archivos y añadir un registro al catálogo; no es necesario cambiar los componentes de pantalla. El límite actual del lector es 1000 escenas y admite el embalse Amaní.

## Referencia Python

```bash
python api/catalogo.py
```

Entrega el mismo catálogo y sirve sus archivos de prueba en localhost:8080. La web desplegada utiliza la API del prototipo en su propio servidor; no consulta este proceso Python todavía. `api/Dockerfile` permite construir el servicio de referencia desde la raíz con `docker build -f api/Dockerfile -t hermes-catalogo .`.

## Conexión futura con Google Cloud y Earth Engine

El servicio Python podrá leer el catálogo, imágenes y resultados de un bucket privado en Cloud Storage. Earth Engine podrá preparar las imágenes o teselas antes de publicarlas. La API de la web se adaptará para consultar ese servicio usando identidad de servicio y acceso autorizado a archivos. No se incluyen cuentas, claves, tokens ni acceso público al bucket. El despliegue en Cloud Run debe conservar autenticación IAM; la entrega actual no crea recursos facturables ni conexiones institucionales.

Para conectarlo se necesitan el proyecto de Google Cloud autorizado, ubicación de datos y política de acceso; para resultados científicos, la variable, unidad, fechas y versión del modelo. El catálogo de imágenes funciona mientras se acuerdan esos elementos.

## Reproducción de una escena

Crear una carpeta del paquete con una copia de `manifest.json` y de `serie_demostracion.csv`, y ejecutar:

```bash
python j2/scripts/preparar_amani.py --scene S2B_18NWM_20210915_0_L2A --output public/j2-data/scenes/2021-09-15
```

El script actualiza fecha, escena, nubosidad, geometría, georreferenciación y hashes. Requiere GDAL, NumPy y conexión a Earth Search y sus COG. El porcentaje de nubes corresponde a la escena completa, no a cobertura útil del embalse.
