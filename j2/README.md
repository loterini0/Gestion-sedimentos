> Referencia de una etapa anterior. Para el estado y operación actuales consulte [la documentación vigente](../docs/README.md) y [el despliegue Cloudflare](../deploy/cloudflare/README.md). La base existente no debe reinicializarse.

# Entregable J2 de Amaní

Este paquete prepara el diseño funcional y las pruebas de lectura geoespacial del plan individual de Juan Manuel Lotero Rojo, HERMES 64400. La vista de trabajo está en `/`.

## Ejecutar

Desde la raíz del repositorio, con Node.js 22.13 o superior y npm, ejecuta

```bash
npm run install:ci
npm run dev
```

Abre la dirección de la terminal y añade `/`. Los archivos de ejemplo ya están incluidos. La lectura local de la imagen, el contorno y la serie funciona con los recursos servidos por la app. El mapa de referencia OpenStreetMap requiere conexión. La adaptación de pantalla móvil se prueba desde el navegador.

## Qué mostrar

1. Abrir el visor de Amaní y comprobar la fecha de la imagen.
2. Alternar la imagen y el contorno, cambiar la opacidad y centrar el embalse.
3. Abrir Evolución temporal, seleccionar mayo y comprobar el estado Sin dato.
4. Filtrar a los últimos tres registros y descargar el CSV.
5. Abrir Datos y diseño para revisar las procedencias y la pregunta del modelo.

## Archivos

- `app/` y `components/j2/` contienen las pantallas y los componentes del visor.
- `lib/j2-data.ts` implementa el contrato, el lector y las validaciones.
- `public/j2-data/` contiene imagen, polígono, serie, metadatos y manifiesto.
- `j2/docs/` contiene arquitectura, requisitos, contrato y guion de exposición.
- `j2/docs/Informe_J2_Arquitectura.docx` y `public/j2-data/Informe_J2_Arquitectura.pdf` contienen el informe de cuatro páginas.
- `j2/docs/validacion.md` registra las comprobaciones y sus límites.
- `scripts/validate-j2.mjs` comprueba la lectura, los vacíos y los archivos de prueba.

## Comprobar

```bash
node --experimental-strip-types scripts/validate-j2.mjs
node node_modules/typescript/bin/tsc --noEmit
npm run build
```

## Repetir la preparación espacial

Es opcional para usar la demostración. Requiere Python con GDAL y NumPy, además de acceso al catálogo Earth Search y a sus COG públicos.

```bash
python j2/scripts/preparar_amani.py --output public/j2-data
```

El script recorta la escena S2B_18NWM_20210806_1_L2A, genera el contorno provisional, reproyecta la vista y actualiza las sumas SHA-256. La serie sintética se mantiene como archivo de prueba. La compresión y algunos metadatos binarios pueden variar con la versión de GDAL, por lo que se registran hashes nuevos al regenerar.

## Procedencia y alcance

Imagen real Copernicus Sentinel-2 L2A, adquirida el 06/08/2021 y obtenida del catálogo público Earth Search. Contorno derivado provisional con NDWI mayor que 0,15 y revisión pendiente. Serie ficticia adimensional. El área de máscara sirve como evidencia del procesamiento geométrico y no como resultado de un modelo de sedimentos. La variable del modelo queda para acordar con el investigador.

La arquitectura propone Flutter con MapLibre para el entorno móvil definitivo por su soporte Android e iOS y sus capas geoespaciales. Esta entrega ejecuta las pruebas en React y Leaflet, con formatos reutilizables por el cliente móvil. Las pruebas nativas y la integración institucional se realizan en sus etapas correspondientes.

Fuentes técnicas y atribución

- Copernicus Sentinel-2 y Earth Search https://element84.com/earth-search/
- Leaflet 1.9.4 https://leafletjs.com/reference-1.9.4.html
- MapLibre para Flutter https://maplibre.org/flutter-maplibre-gl/
- Mapa de referencia © OpenStreetMap contributors https://www.openstreetmap.org/copyright

## Catálogo temporal y repositorio

El visor permite elegir tres escenas reales de Amaní por fecha y filtrar su nubosidad. Cada escena tiene imagen, contorno provisional y metadatos propios. La serie ficticia permanece independiente. El contrato y el servicio Python de referencia se describen en `j2/docs/catalogo_api.md`.

Código del proyecto: https://github.com/loterini0/Gesti-n-sedimentos
