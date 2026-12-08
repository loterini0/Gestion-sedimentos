# API de productos recibidos

Prefijo HTTPS del mismo Worker: `/api/v1/procesamiento`. La web usa cookie HttpOnly y Android Bearer en memoria. No se envían claves de Supabase a los clientes. Todas las respuestas privadas usan `Cache-Control: private, no-store`.

| Método y ruta | Función |
| --- | --- |
| GET `/embalses` | Embalses registrados que la cuenta puede consultar |
| GET `/entregas?embalse=ID` | Hasta 240 entregas mensuales activas, de más reciente a más antigua |
| GET `/paquete?entrega=UUID` | Mes, versión, series del mes, contorno válido, vistas y procedencia de una entrega activa |
| GET `/series?embalse=ID` | Series completas del conjunto activo, leídas en una sola consulta; `variable` es opcional |
| GET `/exportar?embalse=ID&variable=VARIABLE` | CSV según permiso y cuota de exportación |
| GET `/archivo/UUID/CLAVE` | Vista PNG válida o archivo original autorizado; cada lectura verifica estado y embalse |

Prefijo administrativo: `/api/v1/admin/entregas`. Requiere administrador activo y permiso sobre el embalse, incluso para consultar borradores.

| Método y ruta | Función |
| --- | --- |
| GET `?pagina=N` | Lista paginada, veinte entregas por página |
| GET `/UUID` | Revisión de una entrega y su manifiesto |
| POST ruta base | Crea borrador desde `paquete.json`, hasta 2 MB |
| POST `/UUID/enlace-carga` | `{revision,key}`; enlace temporal para un archivo declarado, sin sobrescritura |
| POST `/UUID/comprobar` | `{revision}`; comprueba archivos y cambia borrador a listo |
| POST `/UUID/activar` | `{revision,confirmar:true}`; habilita para el equipo y archiva la versión activa anterior del mismo mes |
| POST `/UUID/retirar` | `{revision,confirmar:true}`; retira sin borrar ni activar otra versión |

La carga de bytes utiliza PUT al enlace temporal exacto recibido; no necesita claves de servicio y no permite leer el bucket. Un enlace de carga no publica datos. Los archivos declarados se identifican por nombre fijo, tamaño y SHA-256. La comprobación completa de COG se realiza en Python; el alcance de la comprobación del servidor se documenta en el informe técnico de cada entrega.

Un conflicto de revisión o versión responde 409. Sin sesión se responde 401; sin permisos, 403. Los fallos del proveedor se presentan como indisponibilidad, sin convertirlos en datos de demostración. Las rutas originales `/api/v1/series` y `/api/public/v1/*` conservan su contrato de demostración para clientes anteriores.
