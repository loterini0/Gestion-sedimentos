# Estado de la plataforma

Actualizado: 6 de diciembre de 2026.

La documentación vigente está organizada en [docs](../docs/README.md). El código validado de entrega se reúne en `main`; el repositorio permanece privado.

## Implementado

- Web institucional alojada en Cloudflare: portada y muestras públicas, catálogo para varios embalses y espacio privado del equipo.
- Autenticación y perfiles autorizados con Supabase; permisos por embalse, cuotas y auditoría del servidor.
- Cliente Flutter 0.2.0 con catálogo, muestra local, consulta de API, sesión nativa en memoria, mapas, series y guardado CSV según permisos.
- Modos claro/oscuro, controles de lectura y contraste de interfaz. Las imágenes científicas no se filtran ni se invierten.
- Pruebas de contratos y acceso; comprobaciones de navegador y Flutter en Actions. Las evidencias de un commit válido se conservan en sus artefactos.

La única muestra es Amaní: RGB Sentinel-2 del 6 de agosto de 2021, contorno provisional y 20 observaciones sintéticas. No son productos definitivos del procesamiento.

## Pendiente

1. Productos de Óscar e integración del lector del servidor con las tablas y almacenamiento científicos.
2. Ráster NDTI, leyenda y servicio/adaptador COG autorizado; polígonos e imágenes mensuales.
3. Consola para administrar usuarios y publicar productos; remitente SMTP para recuperación de todo el equipo.
4. Firma Android de producción, revisión TalkBack y pruebas físicas de actualización, descargas y redes.

La base de datos tiene un esquema inicial aplicado. No repetir `j3/supabase/001_access.sql` sobre la instancia existente. Los roles y las tablas no equivalen a una consola de administración ya implementada.

Objetivo de accesibilidad: WCAG 2.2 AA. Las comprobaciones automáticas no son certificación. Los indicadores NDTI/B04-B03 siguen siendo relativos sin calibrar.
