# Integración de productos de procesamiento

El responsable del procesamiento entrega productos; la plataforma los valida y visualiza. No se estiman concentraciones de sedimentos a partir de indicadores sin calibración.

## Productos previstos por embalse y mes

Puede comenzar con una serie de un mes y su inventario; los productos espaciales se añaden cuando estén disponibles, en una nueva versión. El preparador genera el manifiesto y las vistas de consulta.

| Producto | Formato | Comprobación |
| --- | --- | --- |
| Polígonos de agua | GeoJSON EPSG:4326 | Polygon/MultiPolygon válidos; identidad del embalse; fecha; calidad y método |
| Series | CSV y JSON | Contrato de diez campos, dominios, unidades, duplicados y versiones |
| RGB, NDTI y máscara | COG | Georreferenciación, extensión, bandas, NoData y leyenda |
| Inventario | JSON/CSV | Escenas usadas, fuente, máscara SCL, número de escenas y tratamiento radiométrico |
| Manifiesto de visualización | JSON | Embalse, rutas, extensión geográfica, fecha de imagen, procedencia y versión |

Campos de las series: `embalse, fecha, variable, valor, unidad, tipo_dato, fuente, calidad, cobertura_pct, version`.

| Variable | Unidad |
| --- | --- |
| `area_agua` | `km²` |
| `cobertura_valida` | `%` |
| `ndti_mediana` | `adimensional` |
| `razon_b04_b03` | `adimensional` |
| `b04_mediana` | `adimensional` |

`tipo_dato`: `observado / simulado / demo`. `calidad`: `valido / parcial / no_valido`. Solo `valido` puede mostrarse con valor numérico; los demás conservan fecha y calidad, con valor de presentación nulo. No se interpolan vacíos.

## Pasos de incorporación

1. Recibir al menos la serie de un mes y su inventario, y verificar sus metadatos con Óscar. Documentar los productos espaciales ausentes.
2. Validar dominio, unidades, identidad, geometría, referencias y calidad. Mantener un inventario de archivos y versiones.
3. Preparar un paquete independiente por embalse, mes y versión. Los archivos privados nuevos se guardan en `sedimentos-originales/entregas/EMBALSE/UUID/`, sin incorporarlos al catálogo de muestras. No copiar productos privados a `/muestra/`.
4. Usar el [preparador y receptor privado](RECEPCION_PRODUCTOS.md): ya existe un adaptador del Worker a las entregas, tablas científicas y almacenamiento privado de Supabase. Las políticas y autorizaciones se siguen comprobando en el servidor.
5. Publicar una muestra únicamente cuando se autorice expresamente. El catálogo público se mantiene separado de los permisos del equipo.
6. Verificar el mismo embalse, fecha, calidad y versión en web y Android, y comprobar CSV y originales según permisos.

La demostración conserva su recorte JPEG fijo de referencia. En **Productos recibidos**, el preparador revisa los COG y genera PNG georreferenciados ligeros con NoData; el visor consulta las vistas de cada entrega mensual y su leyenda. Los originales permanecen privados. No se ha desplegado un servidor de teselas ni se afirma haber integrado el ráster real de Óscar mientras no sea entregado y comprobado.

## Reglas científicas

NDWI se utiliza para delimitar el agua. NDTI y B04/B03 se rotulan como indicadores relativos de turbidez sin calibrar, nunca como mg/L, NTU, masa o volumen de sedimentos. Cobertura válida se calcula dentro del polígono del embalse; no equivale a nubosidad de la escena completa. El inventario debe indicar número de escenas, compuestos mensuales y tratamiento de offsets.
