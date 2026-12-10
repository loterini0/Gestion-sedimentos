# Guía de entrega de la plataforma

Fecha: 10 de diciembre de 2026. Versión 0.3.0. Consulte los resultados de Actions del commit entregado; no confunda una compilación iniciada con una APK terminada.

## Elementos para entregar

- Repositorio `loterini0/Gestion-sedimentos`, rama `main`, y SHA del commit validado.
- URL web: https://gesti-n-sedimentos.jloteror.workers.dev/
- APK `gestion-sedimentos-demo.apk` (ARM64, firma de pruebas), descargada del artefacto `gestion-sedimentos-android-demo` de la acción **Plataforma web y Android**. El artefacto dura 14 días: conserve una copia.
- Manual preliminar, presentación, este documento, [arquitectura](ARQUITECTURA.md), [integración HERMES](INTEGRACION_HERMES.md) y [compilación Android](../mobile/README.md).

## Puesta en marcha de la base de datos

Ejecutar una vez en el editor SQL de Supabase `j3/supabase/20261210180000_amani_betania.sql`. Registra Betania, reemplaza la restricción anterior de solo Amaní y concede Betania a los administradores activos. Después, desde **Administración**, asignar los embalses a cada cuenta.

## Demostración recomendada

1. Abrir la portada sin cuenta: estado publicado de Amaní y Betania.
2. Abrir el visor (`/explorar`), cambiar de embalse y de año; recorrer Resumen, Series, Mapa y capas y Alertas.
3. En el mapa, alternar las seis capas (RGB, NDWI, NDTI, NDCI, SST estimado, clasificador RF), el mes, la opacidad y los contornos.
4. Mostrar el panel de accesibilidad y la vista en celular.
5. Iniciar sesión con una cuenta autorizada: pronóstico, bitácora, cuenca, descargas CSV y entregas privadas según permisos. Con sesión, la portada muestra «Ir a mi espacio» en lugar de «Acceso del equipo».
6. Como administrador, abrir **Administración** para mostrar cuentas, roles y embalses, sin compartir enlaces personales en la exposición.
7. Abrir la APK: selector de embalse, visor, series, alertas y acceso del equipo.

## Límites que deben declararse

- Los resultados provienen de HERMES API v1 y se muestran sin recalcular. NDTI y NDCI son indicadores relativos sin calibrar; SST es estimado. No hay concentraciones calibradas de sedimentos.
- Los registros `no_valido` no se tratan como mediciones.
- Las entregas privadas de procesamiento dependen de que el equipo científico cargue productos; sin ellas se muestra el estado pendiente.
- La APK está firmada para pruebas; la firma de producción y la publicación en tienda no forman parte de esta versión.
- La recuperación de contraseña automática requiere configurar el remitente SMTP; mientras tanto se usan enlaces administrados.
- Las pruebas automáticas de accesibilidad no certifican WCAG ni reemplazan pruebas en dispositivos físicos.

## Instalación Android

Extraer la APK del ZIP privado e instalarla en un teléfono ARM64. La firma de la APK de pruebas se genera en el entorno de compilación: si Android rechaza actualizar una prueba anterior por firma diferente, desinstalar esa versión de prueba e instalar la nueva. La app no guarda resultados privados ni credenciales en disco. Para futuras actualizaciones de producción se debe usar una clave de firma estable bajo custodia del proyecto.

## Mantenimiento

Trabajar sobre ramas y revisar cambios antes de integrarlos a `main`. No subir contraseñas, tokens, archivos de entorno ni claves de firma. Mantener paquetes separados por embalse y documentar fuentes, calidad y versiones. Los planes de alojamiento deben revisarse antes de asumir continuidad institucional o capacidad ilimitada.

## Preparación para recibir los datos

La versión 0.3.0 incorpora [recepción de productos](RECEPCION_PRODUCTOS.md), [API privada](API_PRODUCTOS.md) y [plantillas vacías](../examples/recepcion/README.md). La muestra pública no cambia cuando se habilita una entrega privada. Para ensayar la recepción se usa la batería de pruebas con datos sintéticos; no se cargan resultados falsos en el proyecto alojado.

Antes de entregar, descargar el APK y su `entrega-android.json` del último artefacto exitoso de main, comprobar el SHA-256 y probarlo en un teléfono real. Definir la custodia de la firma estable y realizar la primera activación/recuperación con un integrante real. Estos pasos no se sustituyen por las pruebas automáticas.
