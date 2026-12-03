# Plan de entrega: plataforma web y Android
Fecha de definición: 3 de diciembre de 2026.
Proyecto: Gestión de sedimentos en embalses.
Responsable del aplicativo: Juan Manuel Lotero Rojo.
Estado: alcance de trabajo; las funciones pendientes descritas aquí todavía no están implementadas.

## 1. Acuerdos y fechas
- El usuario confirmó que la entrega exige una APK para Android. Una PWA por sí sola no cumple este requisito.
- Conservar la web actual en React/TypeScript y desarrollar el cliente Android en Flutter.
- Compartir entre ambos clientes la API, los usuarios, los permisos y los resultados científicos. Flutter no ejecutará un segundo procesamiento de imágenes.
- Meta de versión candidata: 7 de diciembre en la mañana. El 8 queda para correcciones y validación; entrega prevista: 10 de diciembre.
- Según lo informado por el usuario, la solicitud del tercer pago se puede presentar hasta el 14. Confirmar con la tutora el trámite y las evidencias; esta fecha no reemplaza la aceptación técnica.
- El calendario es una meta condicionada a recibir datos utilizables, acceso al alojamiento y un entorno de compilación Android. No es una garantía de cierre sin esas dependencias.

## 2. Qué existe y qué falta
Revisión del código disponible el 3 de diciembre:
- Existe la web React/TypeScript con Leaflet, catálogo de tres escenas de Amaní de 2021, imagen georreferenciada, contornos provisionales y serie ficticia identificada.
- Existe una ruta /api/catalogo y una referencia Python independiente. La web no está integrada todavía con los nuevos productos de Óscar.
- Los archivos de demostración se sirven desde recursos estáticos y hay enlaces directos de descarga. El alojamiento actual es privado para su propietario, pero esto no equivale a disponer de roles internos.
- Faltan autenticación del equipo, autorización por rol, almacenamiento privado de originales, integración de productos científicos, capas de turbidez y cliente Flutter.
- La web actual no se declara PWA instalada ni APK. No se ha compilado ni probado una APK en esta revisión.

## 3. Alcance mínimo que se debe entregar
| Componente | Comportamiento verificable |
| --- | --- |
| Acceso | Inicio y cierre de sesión con cuentas autorizadas; sin registro abierto |
| Mapa | Selección de embalse disponible y fecha; imagen RGB, polígono y capa NDTI con leyenda |
| Capas | Activar/desactivar y modificar opacidad; mostrar fecha, fuente, unidad y calidad |
| Indicadores | Área de agua, cobertura válida y variables de turbidez relativa del paquete recibido |
| Series | Elegir variable y periodo; mostrar valores ausentes como ausencia, sin convertirlos en cero |
| Descargas | Exportaciones y originales autorizados por el servidor, según permisos |
| Android | APK de versión firmada que permita iniciar sesión y consultar el mismo catálogo, mapa y series |
| Entrega | URL privada para usuarios autorizados, APK, código, instrucciones, evidencias y limitaciones |

Amaní será el caso de aceptación. Otros embalses aparecerán únicamente si tienen productos disponibles. No se inventará cobertura nacional.
La carga de productos puede realizarse inicialmente mediante un importador administrativo documentado; no es imprescindible construir un editor completo de datos.
No se presupone publicación en Play Store, versión iOS, trabajo sin conexión, procesamiento satelital interactivo ni entrenamiento de un modelo durante una consulta.

## 4. Arquitectura propuesta
1. Óscar produce los archivos científicos en su entorno de procesamiento y documenta escenas, método y versiones.
2. Un importador valida esquema, fechas, unidades, geometrías, archivos y calidad. Publica una versión del paquete solamente cuando completa las comprobaciones.
3. Un almacenamiento privado conserva originales y productos. Una base guarda usuarios, roles, catálogo, series y metadatos.
4. Una API común verifica identidad y permisos, limita solicitudes y entrega catálogo, series y visualizaciones.
5. React presenta la web y Flutter presenta Android. Ambos consumen la misma API.

La fuente efectiva se registrará según lo que entregue Óscar; no se cambiará de Earth Search a otro procesamiento sin documentarlo.
Para la primera entrega, preparar previamente imágenes de visualización georreferenciadas y comprimidas. Conservar el COG original. Si se requieren teselas dinámicas, evaluar un servicio ráster separado después de revisar tamaño, proyección y cobertura.
No enviar COG completos al teléfono para cada movimiento del mapa. No repetir el procesamiento satelital por cada usuario.
El cliente Flutter deberá poder llamar a la API con autenticación de la aplicación; la sesión privada de ChatGPT del prototipo actual no constituye esa autenticación compartida.

## 5. Roles y permisos propuestos
| Acción | Consulta | Investigador | Administrador |
| --- | --- | --- | --- |
| Ver mapas, indicadores y series autorizados | Sí | Sí | Sí |
| Descargar CSV/GeoJSON o rásteres originales | No | Solo con permiso de exportación | Sí |
| Incorporar o publicar una versión de datos | No | No | Sí |
| Crear/desactivar usuarios y asignar permisos | No | No | Sí |

- Rechazar por defecto las operaciones no autorizadas.
- Asignar roles desde el servidor; un usuario no puede cambiar su propio rol.
- Conservar trazabilidad de quién publica datos y quién solicita exportaciones.
- Óscar puede seguir entregando productos por fuera de la aplicación; no necesita una pantalla de procesamiento para que funcione esta versión.
- La tutora debe confirmar quién tendrá cada rol y si las exportaciones se autorizan por usuario, embalse o ambos.

## 6. Seguridad y control de carga
- Aplicar permisos en API y almacenamiento. Ocultar un botón no protege un archivo.
- Mantener originales fuera del directorio de recursos públicos. No exponer claves administrativas en React ni en la APK.
- Usar HTTPS y sesiones verificadas. Desactivar altas libres y mantener acceso por invitación.
- Para descargas autorizadas, usar una ruta autenticada o enlaces de corta duración. Un enlace firmado puede usarse hasta vencer: no representa una cuota por sí mismo.
- Establecer límites de solicitudes por usuario e IP, límite de exportaciones, paginación y restricciones de tamaño de consulta. Calibrar los valores con pruebas; no prometer imposibilidad de saturación.
- Utilizar productos preparados, carga por fecha y caché que respete los permisos. No compartir respuestas privadas mediante una caché pública.
- Registrar errores y controlar almacenamiento y transferencia. Conservar una copia de respaldo exportable.
- El permiso de consulta implica que el dispositivo recibe la representación visible. No puede garantizarse impedir capturas o copias de esa representación; sí controlar los originales y las exportaciones.
- Si se revoca un usuario, impedir nuevas consultas y exportaciones; mantener cortos los vencimientos de accesos temporales y evitar persistir datos privados sin control en el dispositivo.

Pruebas de aceptación de seguridad:
1. Una petición sin sesión no devuelve información privada.
2. Un lector recibe rechazo al solicitar un original, incluso conociendo su URL.
3. Un usuario no puede asignarse el rol de administrador.
4. Un usuario desactivado no obtiene nuevos accesos.
5. Al superar el límite configurado, la API rechaza temporalmente nuevas peticiones.
6. Dos usuarios con permisos diferentes no comparten datos privados mediante caché.

## 7. Integración con Óscar
Recibir un paquete real, preferiblemente con dos fechas del mismo embalse para comprobar cambios:
- Polígonos: GeoJSON EPSG:4326.
- Series: CSV/JSON con embalse, fecha, variable, valor, unidad, tipo_dato, fuente, calidad, cobertura_pct y version.
- Variables: area_agua (km²), cobertura_valida (%), ndti_mediana (adimensional), razon_b04_b03 (adimensional), b04_mediana (reflectancia adimensional).
- Imágenes: RGB, NDTI y máscara de agua en COG, con proyección, límites, resolución y valor nodata.
- Inventario de escenas, número de escenas del compuesto y versión del método. Acordar el nombre y ubicación de esos campos complementarios.
- Confirmar si las imágenes llegan coloreadas o con valores por píxel. Un CSV de medianas no basta para dibujar una capa espacial de turbidez.
- Confirmar escala y leyenda comparables entre fechas; no recalibrar automáticamente cada imagen sin indicarlo.

Reglas científicas:
- NDTI y B04/B03 son indicadores relativos de turbidez sin calibrar; no expresan mg/L ni NTU ni cantidad de sedimento.
- NDWI se usa para delimitar agua, no como concentración de sedimentos.
- Mostrar resultados científicos utilizables solo con calidad = valido. Para parcial/no_valido, señalar la indisponibilidad o calidad sin presentar el valor como validado.
- Separar observado, simulado y demo. Los datos ficticios no sustituyen la integración científica.
- Mostrar cobertura dentro del embalse; no confundirla con nubosidad de la escena completa.
- Cualquier cálculo adicional de la app requiere fórmula, unidades, tratamiento de nodata y validación acordada con Óscar.

## 8. Alojamiento de bajo costo
Candidato inicial: Cloudflare para web/API ligera y Supabase para autenticación, base y archivos privados.
Es una propuesta; falta verificar cuentas disponibles, tamaño del paquete y tráfico esperado antes del despliegue.
Al 3 de diciembre de 2026:
- Workers Free ofrece 100.000 solicitudes diarias y 10 ms de CPU por invocación. No está previsto usar esa cuota para procesamiento ráster pesado.
- Supabase Free incluye 500 MB de base, 1 GB de archivos y cuotas de transferencia de 5 GB no cacheados y 5 GB cacheados. Sus proyectos gratuitos pueden pausarse después de una semana de inactividad.
- La viabilidad gratuita debe medirse con los archivos y consultas reales. No se garantiza disponibilidad institucional ni costo cero para cualquier volumen.
- Mantener datos privados y acceso por cuentas autorizadas. No cambiar la audiencia del sitio existente sin instrucción del usuario.
- Usar cuentas del proyecto o de la institución cuando estén disponibles y documentar la transferencia de administración.

## 9. Orden de trabajo y cierre
| Fecha objetivo | Resultado |
| --- | --- |
| 3 de diciembre | Fijar APK, alcance, roles propuestos y pedir muestra completa y accesos |
| 4 de diciembre | API/almacenamiento privado y primer paquete validado; primer flujo de acceso Android |
| 5 de diciembre | Mapa y series reales en web y Android; visualización de NDTI |
| 6 de diciembre | Pruebas conjuntas, permisos, descargas, carga y correcciones |
| 7 de diciembre, mañana | Versión candidata, URL, APK firmada y comprobación en teléfono físico |
| 8 de diciembre | Reserva de corrección y aceptación; documentación y evidencias cerradas |
| 10 de diciembre | Entrega conjunta prevista |
| Antes del 14, según trámite confirmado | Preparar y presentar los documentos de pago que corresponda |

Si los productos científicos no llegan a tiempo, registrar la dependencia y acordar con la tutora qué evidencia se acepta. No declarar integrada la aplicación usando únicamente datos demo.

## 10. Condiciones para declarar terminada la versión
- Web y APK consultan el mismo paquete y coinciden en fecha, variable, valor y unidad.
- El mapa muestra RGB, polígono y NDTI alineados; respeta nodata y conserva una leyenda documentada.
- Se prueba al menos una serie real y los estados sin datos.
- Se demuestra acceso permitido y denegado por rol en servidor y archivos.
- Se miden tiempos de carga y transferencia en un teléfono real, dejando dispositivo, red y resultado registrados.
- La APK es de versión, está firmada y se instala en el teléfono de prueba. La clave de firma se entrega por un canal privado y se excluye de Git.
- Se conserva código, instrucciones de despliegue/importación, respaldo y evidencias.
- Se identifican claramente limitaciones y pendientes aceptados.

Referencias oficiales consultadas:
- Flutter Android: https://docs.flutter.dev/deployment/android
- Flutter iOS: https://docs.flutter.dev/deployment/ios
- Cloudflare Workers: https://developers.cloudflare.com/workers/platform/pricing/
- Supabase planes: https://supabase.com/pricing
- Supabase almacenamiento privado: https://supabase.com/docs/guides/storage/buckets/fundamentals
