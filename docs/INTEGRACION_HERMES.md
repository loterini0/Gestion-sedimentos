# Integración de HERMES API v1

## Propósito

HERMES es una fuente pública adicional para consultar los resultados publicados del embalse Amaní. Aunque HERMES también publica Betania, la plataforma solo habilita Amaní (`lib/platform/reservoir-policy.ts`): el proxy responde 404 para otros embalses y los retira del catálogo. No reemplaza la API privada del proyecto, el control de usuarios de Supabase ni la recepción de productos científicos.

## Fuente y rutas

- Origen: `https://ojaco12.github.io/hermes-monitor/api/v1/`
- Estado: `estado.json`
- Catálogo: `catalogo.json`
- Por embalse: `resumen.json`, `serie_mensual.json`, `serie_escena.json`, `alertas.json`, `bitacora.json`, `clasificador.json`, `cuenca_bosque.json`, `dominio.geojson` y `capas.json`.
- Dashboard de origen: `https://ojaco12.github.io/hermes-monitor/?embalse=amani&embed=1#panorama`

La plataforma consume HERMES mediante el proxy público `/api/public/v1/hermes/`; las pantallas no llaman directamente al dominio de terceros. La vista web está en `/hermes`. Flutter usa el mismo proxy.

## Caché y disponibilidad

- El proxy aplica una caché de una hora y coalesce consultas simultáneas por recurso.
- Las respuestas permiten caché de borde durante una hora (`s-maxage=3600`) y caché breve del navegador.
- Si la fuente falla, el proxy puede servir una respuesta anterior mientras siga dentro de su ventana de respaldo en memoria.
- Flutter guarda las respuestas JSON públicas localmente y evita volver a consultar cada recurso antes de una hora. Si no puede actualizar, conserva y etiqueta los datos guardados.
- El campo `generado_utc` se muestra como fecha de generación; el estado `exito=false` se presenta como actualización pendiente.

## Reglas científicas obligatorias

1. Excluir `calidad=no_valido` de las gráficas.
2. Mostrar `calidad=parcial` con un marcador visual diferente y conservar la fila en tablas.
3. Si `tipo_dato=estimado_no_calibrado`, rotular «estimado, sin calibrar». No presentar mg/L o FNU como mediciones calibradas.
4. Mostrar fecha y fuente de los valores cuando estén disponibles.
5. Usar `nivel` publicado por HERMES; no recalcular umbrales en la interfaz.
6. Distinguir última escena de última escena válida.
7. NDTI y otros índices espectrales son indicadores relativos; no equivalen a concentración de sedimentos.

## Organización del visor web (`/explorar`)

- Usa la plantilla institucional del sitio público: cabecera, pie, tema claro u oscuro y panel de lectura.
- Filtros globales: embalse (`?embalse=amani`) y año (`?anio=AAAA`; sin el parámetro se muestran todos los años).
- El año filtra las series y sus tablas, los meses de capas, los contornos mensuales, el historial de alertas, la bitácora y las alertas de deforestación. Los indicadores del resumen muestran siempre el último valor publicado.
- Secciones como pestañas enlazables: `#resumen`, `#series`, `#mapa`, `#alertas`, `#bitacora` y `#cuenca`. El enlace antiguo `#panorama` abre el resumen.
- `?embed=1` oculta la cabecera y el pie para insertar el visor en otra página.

## Acceso y permisos

- La consulta de resultados HERMES publicados es pública y no requiere iniciar sesión.
- Esta vista no habilita descarga de archivos.
- Las exportaciones de la plataforma y la recepción de productos privados siguen pasando por la API autenticada, los permisos por embalse y las cuotas existentes.
- HERMES es público en su origen; el proxy no puede impedir que un tercero acceda directamente a los archivos publicados por el proveedor.

## Validación

Las pruebas de `scripts/test-hermes.mts` verifican recursos permitidos, métodos, caché, rutas de capas y presencia de las reglas científicas en el dashboard. Los workflows de PR validan el Worker, TypeScript y el cliente Android mediante `flutter analyze` y pruebas automatizadas.
