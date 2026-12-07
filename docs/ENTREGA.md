# Guía de entrega de la plataforma

Fecha: 7 de diciembre de 2026. Consulte los resultados de Actions del commit entregado; no confunda una compilación iniciada con una APK terminada.

## Elementos para entregar

- Enlace al repositorio privado, rama `main`, y SHA del commit validado.
- URL web: https://gesti-n-sedimentos.jloteror.workers.dev/
- APK `gestion-sedimentos-demo.apk`, ARM64, versión 0.2.0 de prueba. Descargarla desde el artefacto privado de **Plataforma web y Android** y conservar una copia: el artefacto dura 14 días.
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
7. Como administrador, abrir **Administración** para mostrar usuarios, roles y embalses. Crear cuentas reales solo para personas autorizadas. Para la entrega basta explicar o mostrar el flujo sin compartir enlaces personales en una exposición.

## Límites que deben declararse

- Amaní es la única muestra. La imagen es observada, el contorno es provisional y las series son sintéticas.
- Faltan los productos de Óscar y la integración del lector científico con base de datos/almacenamiento.
- La capa NDTI y su leyenda no están disponibles; no hay estimaciones calibradas de concentración de sedimentos.
- La APK está firmada para pruebas. La firma de producción y la publicación en una tienda no forman parte de esta versión.
- La administración de usuarios está disponible en la web: [guía de uso](ADMINISTRACION.md). La publicación de productos científicos y el remitente SMTP para recuperación automática siguen pendientes. Las nuevas cuentas se activan con un enlace que comparte manualmente el administrador.
- La accesibilidad automática y las pruebas de componentes no certifican WCAG ni reemplazan TalkBack, redes reales y dispositivos físicos.

## Instalación Android

Extraer la APK del ZIP privado e instalarla en un teléfono ARM64. La firma de la APK de pruebas se genera en el entorno de compilación: si Android rechaza actualizar una prueba anterior por firma diferente, desinstalar esa versión de prueba e instalar la nueva. La app no guarda resultados privados ni credenciales en disco. Para futuras actualizaciones de producción se debe usar una clave de firma estable bajo custodia del proyecto.

## Mantenimiento

Trabajar sobre ramas y revisar cambios antes de integrarlos a `main`. No subir contraseñas, tokens, archivos de entorno ni claves de firma. Mantener paquetes separados por embalse y documentar fuentes, calidad y versiones. Los planes de alojamiento deben revisarse antes de asumir continuidad institucional o capacidad ilimitada.
