# Documentación de la plataforma

Documentación vigente de la web y la aplicación Android. La rama `main` reúne el código de entrega; los cambios futuros se preparan en ramas y se incorporan después de validarlos.

1. [Arquitectura y servicios](ARQUITECTURA.md): cómo se comunican web, Flutter, Cloudflare y Supabase.
2. [Integración de datos](INTEGRACION_DATOS.md): qué debe entregar el procesamiento y cómo incorporarlo.
3. [Guía de entrega](ENTREGA.md): qué mostrar, cómo ejecutar y qué falta.
4. [Cliente Android](../mobile/README.md): APK, compilación y límites.
5. [Despliegue](../deploy/cloudflare/README.md): configuración del alojamiento.
6. [Diseño y accesibilidad](../deploy/DISENO_Y_ACCESIBILIDAD.md): criterios y comprobaciones de la web.
7. [Administración del equipo](ADMINISTRACION.md): altas por enlace, permisos y desactivación sin registro público.
8. [Recepción de productos](RECEPCION_PRODUCTOS.md): preparación en Python, carga privada, comprobación, versiones y consulta mensual.
9. [Solicitud para Óscar](SOLICITUD_DATOS_OSCAR.md): mensaje listo para copiar; no se ha enviado.

`j2/` conserva los documentos y archivos de la segunda entrega. `j3/supabase/` conserva el esquema de acceso. `api/` y `j3/worker/` son referencias anteriores; el Worker que se despliega actualmente es `deploy/cloudflare/worker.ts`.
