# Guía de entrega de la plataforma

Fecha: 8 de diciembre de 2026. Consulte los resultados de Actions del commit entregado; no confunda una compilación iniciada con una APK terminada.

## Elementos para entregar

- Enlace al repositorio privado, rama `main`, y SHA del commit validado.
- URL web: https://gesti-n-sedimentos.jloteror.workers.dev/
- APK `gestion-sedimentos-demo.apk`, ARM64, versión 0.3.0 de prueba, o release si se configuró la firma institucional. Descargarla desde el artefacto privado de **Plataforma web y Android** y conservar una copia: el artefacto dura 14 días.
- Este documento, [arquitectura](ARQUITECTURA.md), [contrato de integración](INTEGRACION_DATOS.md) y [compilación Android](../mobile/README.md).
- Evidencias automáticas: `revision-interfaz` para web y `build/review` dentro del artefacto Android.

El repositorio permanece privado. Compartir su acceso con el destinatario de la entrega es una decisión del propietario; no es necesario hacerlo público.

## Demostración recomendada

1. Abrir la portada sin cuenta, buscar Amaní en el catálogo y entrar en la muestra.
2. Activar/desactivar mapa base, RGB y contorno; variar opacidad y consultar coordenadas.
3. Elegir un mes y una variable. Mostrar los vacíos de calidad y la diferencia entre fecha de imagen y mes de la serie.
4. Mostrar los ajustes de accesibilidad y la vista en celular.
5. Entrar con una cuenta autorizada para mostrar el catálogo privado y CSV solo si tiene permiso.
6. Abrir Android: catálogo, muestra local, visor, serie, datos y acceso del equipo. El guardado CSV usa el selector de documentos del teléfono.
7. Mostrar **Productos recibidos**. Sin entregas reales debe verse el estado pendiente, sin utilizar imágenes de demostración como sustituto.
8. Como administrador, abrir **Administración** para mostrar usuarios, roles y embalses. Crear cuentas reales solo para personas autorizadas. Para la entrega basta explicar o mostrar el flujo sin compartir enlaces personales en una exposición.

## Límites que deben declararse

- Amaní es la única muestra. La imagen es observada, el contorno es provisional y las series son sintéticas.
- Faltan los productos reales de Óscar. El receptor privado y el lector de entregas ya están conectados a la base y al almacenamiento; las pruebas utilizan datos sintéticos.
- El visor admite NDTI con una leyenda relativa fija, pero su ráster real sigue pendiente de entrega. No hay estimaciones calibradas de concentración de sedimentos.
- La APK está firmada para pruebas. La firma de producción y la publicación en una tienda no forman parte de esta versión.
- La administración, recepción y habilitación privada de productos están disponibles en la web. Las altas y la recuperación administrada usan enlaces compartidos manualmente. El remitente SMTP para recuperación automática sigue pendiente.
- La accesibilidad automática y las pruebas de componentes no certifican WCAG ni reemplazan TalkBack, redes reales y dispositivos físicos.

## Instalación Android

Extraer la APK del ZIP privado e instalarla en un teléfono ARM64. La firma de la APK de pruebas se genera en el entorno de compilación: si Android rechaza actualizar una prueba anterior por firma diferente, desinstalar esa versión de prueba e instalar la nueva. La app no guarda resultados privados ni credenciales en disco. Para futuras actualizaciones de producción se debe usar una clave de firma estable bajo custodia del proyecto.

## Mantenimiento

Trabajar sobre ramas y revisar cambios antes de integrarlos a `main`. No subir contraseñas, tokens, archivos de entorno ni claves de firma. Mantener paquetes separados por embalse y documentar fuentes, calidad y versiones. Los planes de alojamiento deben revisarse antes de asumir continuidad institucional o capacidad ilimitada.

## Evidencia anterior de APK 0.2.0

Integración a `main`: `3036b9e651b4569427ed8e0213cf9c5c917936e3` (PR #1). La versión Android fue compilada desde `f117c9bc72626dc35a9f3416b5ffb99319d382c6`, incluido en esa integración; los cambios posteriores previos a integrar solo excluyen archivos generados del control de versiones.

- [APK y capturas de Flutter, descarga privada](https://github.com/loterini0/Gestion-sedimentos/actions/runs/47677245145/artifacts/15998369700).
- APK SHA-256: `b328a9fde3897a352e02f949d0753b322ca15aa4a20296a288435bc783545392`.
- 12 pruebas Flutter superadas, análisis sin errores y APK ARM64 compilada.
- 74 pruebas de contrato y acceso, TypeScript y build externo superados. [Comprobación web y artefacto de navegador](https://github.com/loterini0/Gestion-sedimentos/actions/runs/47676572750).

El enlace al artefacto Android requiere acceso al repositorio privado y vence el 20 de diciembre de 2026. Su contenido debe descargarse para conservar la entrega. La firma es de pruebas; falta validación de esta nueva versión en teléfono físico.

## Preparación para recibir los datos

La versión 0.3.0 incorpora [recepción de productos](RECEPCION_PRODUCTOS.md), [API privada](API_PRODUCTOS.md) y [plantillas vacías](../examples/recepcion/README.md). La muestra pública no cambia cuando se habilita una entrega privada. Para ensayar la recepción se usa la batería de pruebas con datos sintéticos; no se cargan resultados falsos en el proyecto alojado.

Antes de entregar, descargar el APK y su `entrega-android.json` del último artefacto exitoso de main, comprobar el SHA-256 y probarlo en un teléfono real. Definir la custodia de la firma estable y realizar la primera activación/recuperación con un integrante real. Estos pasos no se sustituyen por las pruebas automáticas.
