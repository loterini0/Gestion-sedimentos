# Recibir e integrar productos de procesamiento

Actualizado el 8 de diciembre de 2026. La recepción está preparada aunque no se hayan recibido los archivos de Óscar. No se ha cargado una entrega científica ficticia para aparentar integración.

## Qué puede enviar Óscar primero

Puede comenzar con un solo mes de Amaní: una serie y su inventario de escenas. Los polígonos y COG se incorporan cuando estén disponibles, en una nueva versión. Una entrega incompleta se identifica y conserva sus ausencias; no se reutiliza la imagen de demostración.

| Producto | Formato y datos requeridos |
| --- | --- |
| Series | CSV o JSON con los diez campos del contrato y unidades correctas |
| Contorno mensual, si está disponible | GeoJSON FeatureCollection de Polygon/MultiPolygon válidos en EPSG:4326 |
| RGB, NDTI y máscara, si están disponibles | COG con EPSG, georreferenciación y NoData o máscara de validez documentados |
| Inventario | Fuente efectiva, IDs de escenas, número de escenas y fechas cuando se conozcan; conserve también colección, SCL y tratamiento radiométrico |
| Identificación | Embalse, mes del compuesto, versión, tipo de dato y calidad de cada producto |

Las columnas comunes son `embalse, fecha, variable, valor, unidad, tipo_dato, fuente, calidad, cobertura_pct, version`. Se admiten las cinco variables acordadas. NDTI y B04/B03 son indicadores relativos sin calibrar. No se aceptan unidades mg/L o NTU para ellos. Las variables nuevas del modelo requieren acordar su significado y ampliar el contrato, no renombrar un índice para que parezca una concentración.

## Preparar el paquete en su computador

Requisitos: Python 3.12 y Node.js 24. Desde la raíz del repositorio:

```bash
python -m venv .venv-recepcion
# Active el entorno según su sistema operativo.
python -m pip install -r scripts/requirements-recepcion.txt
python scripts/preparar_entrega.py /ruta/entrada/entrada.json /ruta/paquetes/amani-mes-version
```

La salida debe ser una carpeta nueva. Las rutas de entrada deben referirse a archivos dentro de la carpeta de `entrada.json`; no se abren URLs remotas ni archivos fuera de ella. Use las [plantillas vacías](../examples/recepcion/README.md).

El preparador realiza estas operaciones:

1. Selecciona el mes indicado, valida registros y conserva una representación de toda la serie de origen en `serie_origen.json`. Las columnas CSV adicionales también se conservan allí.
2. Normaliza el día del registro a la etiqueta `AAAA-MM-01` del compuesto mensual, conservando su fecha original en la serie de origen. Acepta nombres alternativos del embalse únicamente cuando se declaran en `alias_embalse`. No agrega varias escenas de una variable ni decide la calidad científica.
3. Conserva como vacíos los valores parciales y no válidos; los valores de origen siguen disponibles en `serie_origen.json`. No convierte celdas vacías en cero.
4. Revisa coordenadas y topología del GeoJSON. Rechaza polígonos inválidos sin repararlos automáticamente.
5. Revisa COG, bandas, EPSG, georreferenciación, NoData y dominio. El NDTI válido debe estar en [-1,1]; la máscara usa 0=fondo y 1=agua. Los COG originales se copian sin cambiar sus píxeles.
6. Genera PNG de hasta 1024 píxeles para visualización, con extensión WGS 84 y transparencia en NoData. RGB conserva uint8 o usa un estiramiento visual de percentiles 2–98 por banda. NDTI usa una leyenda relativa fija [-1,0,1], sin categorías calibradas de turbidez.
7. Emite `paquete.json`, tamaños y SHA-256. No carga archivos, ejecuta el modelo ni publica resultados.

Conserve aparte los archivos originales que recibió de Óscar. El JSON de la serie de origen es una representación del contenido de entrada, no una copia literal de sus bytes CSV.

## Cargar desde la plataforma

1. Entre con una cuenta administradora y abra **Administración → Recepción de productos**.
2. Seleccione `paquete.json` y todos los archivos de la carpeta preparada.
3. Pulse **Cargar y comprobar paquete**. Primero se revisan los tamaños y hashes locales; luego se crea un borrador y se suben los archivos al bucket privado.
4. Revise el embalse, mes, versión, fuente, calidad, inventario y productos ausentes.
5. Marque la confirmación y pulse **Habilitar para el equipo**. La entrega pasa a ser consultable por las cuentas con permiso sobre ese embalse. El catálogo público no cambia.

La carga interrumpida se puede reanudar seleccionando el mismo paquete y sus archivos. No se sobrescribe una versión existente. Si el contenido cambia, prepare una versión nueva. Actualmente la reanudación automática busca entre las veinte entregas más recientes; para un borrador antiguo use una versión nueva o asistencia de mantenimiento.

## Consulta web y Android

Seleccione **Productos recibidos** como origen de los datos. Cada mes tiene una versión activa por embalse. Cambiar el mes consulta su paquete espacial propio. Las series usan un único conjunto de versiones activas y verifican que la versión del mes seleccionado siga siendo la misma; si cambia durante la consulta, se pide actualizar.

Sin entregas habilitadas se muestra un estado pendiente. Sin ráster o contorno válido se conserva el aviso y se permite consultar las series. Los meses sin entrega y los registros parciales/no válidos interrumpen la gráfica. No se interpolan observaciones ni se exportan filas inventadas para los vacíos de calendario.

Las vistas PNG se entregan mediante la API autenticada. Los originales y CSV necesitan permiso de exportación y comparten una cuota de cinco exportaciones diarias. Las cuentas de consulta no descargan originales.

## Versiones y controles

| Estado | Significado |
| --- | --- |
| Borrador | Metadatos recibidos; archivos por cargar/comprobar |
| Listo | Archivos comprobados; todavía no consultable por el equipo |
| Activo | Versión habilitada para un embalse y mes |
| Archivado | Versión anterior conservada al activar otra del mismo mes |
| Retirado | Consulta deshabilitada por un administrador; historial conservado |

Se puede retirar una versión y volver a habilitar una anterior comprobada. Retirar la actual no activa otra automáticamente. Una revisión de registro evita guardar cambios sobre un estado que otra persona modificó.

La base guarda el paquete y sus estados en `platform_deliveries`. Al habilitarlo, registra las observaciones y capas originales en las tablas científicas existentes, conservando las versiones. El bucket `sedimentos-originales` permanece privado, con rutas por embalse y UUID de entrega. Las funciones y tablas no conceden acceso directo a `anon` ni `authenticated`; el Worker verifica los permisos.

Los enlaces temporales sirven solo para cargar un archivo concreto de un borrador y no permiten sobrescribirlo. No se devuelven enlaces públicos de lectura ni claves administrativas. La consulta vuelve a verificar la autorización en cada solicitud.

## Límites de esta versión

- Hasta 50 MB por COG, 5 MB por PNG, 2 MB por archivo de texto y 150 MB por paquete. No se contrató un plan de pago. Archivos mayores requieren acordar otro almacenamiento o recorte de procesamiento.
- La API comprueba tamaño/cabecera TIFF y hashes/contenido de CSV, JSON, GeoJSON y PNG. La revisión completa del COG, NoData y georreferenciación se realiza en el preparador Python. Es una comprobación técnica y no una certificación científica ni calibración de turbidez.
- La visualización usa PNG georreferenciados ligeros; no se despliega un servidor de teselas COG. Los originales siguen disponibles según permisos y el adaptador puede ampliarse posteriormente.
- Por ahora, los nuevos embalses deben ser registrados y asignados por el responsable de infraestructura. El receptor admite varios embalses registrados; no concede automáticamente permisos por el nombre de un archivo.
- La disponibilidad y las cuotas del alojamiento requieren seguimiento. Archivar o retirar una entrega no borra archivos ni libera almacenamiento automáticamente.

## Verificación

```bash
npm test
npx tsc --noEmit --project tsconfig.external.json
python -m unittest discover -s tests/recepcion -v
```

Las pruebas usan COG y cuentas sintéticos. La verificación SQL de estados se ejecuta dentro de una transacción con rollback y no deja resultados ni usuarios de prueba en el proyecto. La comprobación en un teléfono físico y la primera recepción de un paquete real requieren la participación del equipo.
