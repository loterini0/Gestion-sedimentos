# Mapa base y continuidad del visor

El portal usa el servicio estándar de OpenStreetMap únicamente para el mapa de referencia en la vista activa. La imagen Sentinel-2 y el contorno de Amaní son recursos independientes del proyecto.

El despliegue inicial enviaba `Referrer-Policy: same-origin`, que suprimía la referencia del sitio al solicitar teselas externas. Esto contradice la política de OpenStreetMap y puede producir imágenes de bloqueo 403. Se corrige con `strict-origin-when-cross-origin` en las respuestas y en las imágenes de teselas de Leaflet: el servicio recibe el origen verdadero del sitio, sin rutas privadas ni parámetros. Se conserva la atribución visible, la URL oficial y la caché normal del navegador.

Si una tesela falla, se retira el mapa de referencia para esta sesión del visor y se informa al usuario. La imagen satelital, el polígono, las coordenadas, el zoom y el centrado siguen disponibles sobre fondo neutro. No hay reintentos automáticos, proxy, precarga, descarga masiva ni cambio de identidad o de servidores para sortear bloqueos. Un bloqueo persistente del proveedor requiere gestionar el caso con él o contratar/configurar un servicio adecuado; no se garantiza disponibilidad del servicio comunitario.

La integración continua simula respuestas de teselas correctas y denegadas, comprueba el origen enviado y la continuidad de las capas locales, sin consultar servidores de teselas reales. Las pruebas de servidor siguen comprobando autenticación, permisos y respuestas privadas sin caché pública.

Política oficial: https://operations.osmfoundation.org/policies/tiles/

Esta corrección corresponde al portal web. La APK de demostración mantiene su mapa base en línea desactivado por defecto; la validación de la conexión móvil y su distribución definitiva siguen pendientes.
