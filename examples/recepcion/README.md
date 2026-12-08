# Plantillas de recepción

Son plantillas vacías, no resultados científicos ni una nueva demostración.

Copie esta carpeta fuera del repositorio, reemplace los campos `POR_CONFIRMAR`, `AAAA-MM-01` y la versión, e incorpore los archivos de Óscar. `serie.csv` contiene solo la cabecera. El inventario observado no es válido hasta completar sus escenas reales.

Si únicamente llega una serie, quite `poligono` de `entrada.json` y use `"rasters": {}`. La plataforma mostrará la serie y avisará que faltan productos espaciales. Conserve el inventario y documente la fuente. No marque `valido` un producto cuya calidad no esté confirmada por el responsable del procesamiento.

`alias_embalse` es un mapeo explícito para nombres equivalentes de la columna de series; no permite mezclar distintos embalses. El GeoJSON debe identificar el embalse con su ID canónico, si incluye la propiedad `embalse`.

Ejecute los pasos de [recepción de productos](../../docs/RECEPCION_PRODUCTOS.md). No suba los archivos reales a GitHub ni a la carpeta pública de la aplicación.
