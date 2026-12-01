# Diseño funcional y arquitectura de J2

Autor Juan Manuel Lotero Rojo. Proyecto HERMES 64400. Versión amani-j2-1.0, preparada el 30 de noviembre de 2026. La propuesta se presenta a la tutora Ingrid Milena Cholo Camargo para revisión.

## Objetivo y alcance

J2 consolida requisitos, pantallas y navegación y demuestra la lectura de una imagen georreferenciada, un polígono y una serie temporal de Amaní. El usuario inicial propuesto es un integrante del equipo investigador que necesita consultar la procedencia y la fecha de los datos antes de interpretar un resultado. El acceso se conserva privado.

El recorrido abre Amaní, permite alternar sus capas y consultar una serie en otra pestaña. La vista Datos y diseño permite revisar los archivos y su contrato. La primera versión funcional web y móvil se desarrolla en J3. Los modelos matemáticos y su validación científica corresponden al equipo investigador, según el plan individual.

## Requisitos funcionales propuestos

| ID | Comportamiento | Criterio verificable |
| --- | --- | --- |
| RF1 | Abrir la consulta de Amaní | Muestra nombre, ubicación y versión del paquete |
| RF2 | Visualizar una imagen georreferenciada | Imagen y coordenadas se sitúan según su CRS y límites |
| RF3 | Consultar el contorno | Activar, ocultar, centrar e importar un polígono GeoJSON |
| RF4 | Consultar la evolución | Elegir periodo y fecha y descargar la serie CSV |
| RF5 | Conservar la procedencia | Distinguir observado, derivado provisional y demostración |
| RF6 | Mostrar valores ausentes | Un vacío aparece como Sin dato e interrumpe la línea |
| RF7 | Rechazar entradas inválidas | Conserva el conjunto activo si falla la validación del archivo local |
| RF8 | Revisar metadatos | Fecha, variable, unidad, fuente, calidad y versiones disponibles |

## Requisitos de calidad

La maqueta adapta sus tres vistas a un ancho de 390 píxeles y a escritorio. Usa controles con etiquetas, teclado y estados visibles. La lectura se separa de los componentes para poder cambiar el origen de archivos por un servicio. Cada paquete conserva una versión y sumas SHA-256. Las importaciones locales permanecen en memoria de la sesión. El mapa base OpenStreetMap requiere internet y su uso sigue las condiciones de su proveedor. Los archivos espaciales del piloto se incluyen en el proyecto.

Para contener la transferencia, el visor usa una vista JPEG georreferenciada de aproximadamente 528 kB y GeoJSON simplificado. El GeoTIFF de aproximadamente 1,41 MB se ofrece como archivo de prueba. Las mediciones de rendimiento nativo se realizarán con el cliente móvil y datos representativos.

## Pantallas y navegación

- Visor geográfico muestra la escena del 06/08/2021 y el contorno provisional, con capas, opacidad, escala, coordenadas y descarga de GeoTIFF.
- Evolución temporal muestra una gráfica, selector de mes, filtro de registros, tabla y lectura o descarga de CSV. Los valores faltantes permanecen vacíos.
- Datos y diseño explica las tres procedencias, permite descargar archivos y registra la pregunta del modelo.

La fecha de la serie pertenece al registro seleccionado. La fecha de la imagen sigue asociada a su escena. El catálogo relaciona los identificadores y las fechas de tres escenas reales; el selector actualiza la imagen y el contorno de la adquisición elegida. La API del prototipo y una referencia Python comparten el contrato descrito en catalogo_api.md.

## Arquitectura

El procesamiento científico produce campos espaciales y tablas. Un paquete describe los archivos y sus metadatos. El adaptador valida el manifiesto, el GeoJSON y el CSV. Los componentes de interfaz reciben esas estructuras validadas.

La implementación J2 está en `app`, `components/j2` y `lib/j2-data.ts`. El lector no calcula el modelo. El script geoespacial es una herramienta de preparación de archivos y se ejecuta fuera del flujo del usuario.

La propuesta web usa React y TypeScript para la navegación y el contrato, Leaflet 1.9.4 para el mapa y una gráfica SVG para representar series con vacíos. Se aprovecha la base de componentes de consulta y se comprueba la compatibilidad con los formatos. Para el cliente móvil definitivo se propone Flutter con MapLibre por el soporte Android e iOS y la lectura de capas GeoJSON y ráster. La decisión queda sujeta a la revisión de interfaces, licencias de proveedores y disponibilidad de equipos iOS.

El backend futuro puede ser Python en la infraestructura acordada con BIOS, Google Cloud o un entorno de referencia. Sus respuestas conservarán identificador de embalse, fecha, variable, valor, unidad, tipo de dato, fuente, calidad, cobertura y versión del modelo cuando proceda. La interfaz web y la móvil consumirán la misma especificación. Los accesos institucionales se documentan cuando sean suministrados.

## Preparación de Amaní

La escena pública S2B_18NWM_20210806_1_L2A se recuperó del catálogo Earth Search. Fue adquirida por Sentinel-2B el 06/08/2021 a las 15:31:31.677 UTC. Se leen TCI, B03 y B08 como COG remotos y se recorta la ventana oeste -74,99, norte 5,60, este -74,84 y sur 5,35 grados.

El GeoTIFF RGB conserva EPSG:32618 y un píxel original de 10 m. Para el navegador se genera una vista en EPSG:3857, de 1100 por 1841 píxeles y tamaño de píxel aproximado de 15,19 m. El manifiesto expresa sus límites geográficos en EPSG:4326. La nubosidad de 3,761046 % corresponde a la escena completa según el catálogo.

El polígono se obtiene con NDWI=(B03-B08)/(B03+B08), umbral 0,15, mayor componente conectado y simplificación topológica de 20 m. El área de los píxeles seleccionados antes de simplificar es 1048,01 ha. La máscara usa solo el umbral y validez de bandas, sin una máscara de nubes específica del recorte. Su delimitación y sus errores requieren revisión científica. El NDWI y el área no se interpretan como concentración o deposición de sedimentos.

La serie sintética contiene doce fechas de 2021 con once valores adimensionales y un vacío en mayo. Su finalidad es comprobar la carga y el comportamiento de los componentes. La variable de salida del modelo está pendiente.

## Aceptación y coordinación

La evidencia de J2 comprende informe de arquitectura, maqueta, código, imagen georreferenciada, contorno, serie, metadatos, instrucciones y registro de pruebas. Se verifica la apertura en navegador, la adaptación a pantalla móvil y el tratamiento de vacíos y archivos inválidos. La aceptación corresponde a la tutora. El plan prevé exposición el 3 de diciembre y entrega el 10 de diciembre, con confirmación de fechas según el avance.

La pregunta central para la reunión es qué variable entregará el modelo, su unidad y representación espacial o temporal. La respuesta debe precisar fechas, escenarios, calidad, cobertura, incertidumbre si existe y versión. El contrato actual conserva esos campos ampliables y usa valores nulos donde todavía no hay información.

## Referencias técnicas

- Plan de trabajo individual de Juan Manuel Lotero Rojo, J2 y coordinación técnica, páginas 2 y 4.
- Earth Search https://element84.com/earth-search/
- Escena pública https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_18NWM_20210806_1_L2A
- Leaflet 1.9.4 https://leafletjs.com/reference-1.9.4.html
- MapLibre para Flutter https://maplibre.org/flutter-maplibre-gl/
