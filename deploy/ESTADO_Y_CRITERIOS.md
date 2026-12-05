# Plataforma de gestión de sedimentos

Estado comprobado el 5 de diciembre de 2026. La plataforma se presenta por su propósito institucional; J2 y J3 identifican entregas y carpetas técnicas, sin aparecer como secciones del producto.

## Qué está listo

- Web React con visor, indicadores, evolución temporal y procedencia. Demostración identificada; no hay resultados definitivos del procesamiento.
- Cliente Flutter Android con la misma muestra y contrato de diez campos. La imagen y el contorno están incluidos como ejemplo.
- API preparada con permisos de consulta, investigador y administrador, exportación autorizada, cuotas y auditoría.
- Supabase `gestion-sedimentos` (`ovvgvwknkvxypmafpygs`): estructura inicial aplicada el 5 de diciembre, migración `20261205142337_initialize_private_sedimentos_platform`.
- Seis tablas protegidas con RLS, sin acceso directo para clientes, y bucket `sedimentos-originales` privado. El único registro de catálogo describe Amaní; series, capas y cuentas siguen vacías.

La base contiene perfiles, cuotas, auditoría, embalses, observaciones y referencias a capas. `j3/supabase/001_access.sql` es la fuente de la inicialización **ya aplicada**; no repetirla sobre el proyecto existente. `verify_access.sql` comprueba permisos, calidad, unidades, duplicados y cuotas con escrituras que se revierten.

## Qué sigue pendiente

1. Configurar Supabase Auth para cuentas invitadas, cerrar las altas abiertas y crear los perfiles autorizados. La cuenta del panel de Supabase no es una cuenta de usuario de la aplicación.
2. Autorizar la cuenta Cloudflare, configurar secretos de servidor y desplegar web y API con la protección de sesión activa.
3. Probar sesiones y revocación reales, permisos por embalse, cuotas y URLs directas. La aplicación de demostración todavía usa su paquete sintético, no las tablas científicas.
4. Recibir productos de Óscar, validar/importar series y metadatos, y conectar los lectores a la base y al almacenamiento. Luego incorporar COG, polígonos mensuales y leyendas de turbidez.
5. Conectar Flutter al origen HTTPS definitivo, probar teléfono físico y lector de pantalla, y preparar firma Android de producción.

No se ha hecho un despliegue externo ni publicado un visor anónimo.

## Criterios de diseño y aceptación

Objetivo de accesibilidad: WCAG 2.2 AA. Es un objetivo de validación, no una certificación. Referencia: https://www.w3.org/WAI/WCAG22/quickref/

- Navegación estable: visor, evolución y datos; ninguna etiqueta de entregable académico en pantalla.
- Encabezados y regiones semánticas, salto al contenido, foco visible y cambio de sección anunciado mediante el foco del título.
- Controles de 44 px cuando son diseñados por la aplicación; contraste y estados comprensibles sin depender solo del color.
- Reflujo a 320 px; tablas y mapa conservan su desplazamiento propio. Probar zoom, teclado, lector de pantalla y tamaño de texto Android antes de aceptar.
- Gráfica acompañada de tabla accesible; se conservan fechas sin valores válidos. Fuente, fecha, unidad, calidad y versión deben mantenerse al integrar datos reales.
- Mapa en carga diferida; imagen de visualización comprimida y procesamiento científico fuera de la navegación. Medir LCP/INP/CLS y latencia con usuarios y red reales tras el despliegue; no afirmar tiempos a partir del build.
- Pruebas del navegador: `scripts/check-platform-ui.py` usa exclusivamente sesiones y datos sintéticos en localhost. No añade rutas ni bypass al producto.

## Revisión de Supabase

Las pruebas transaccionales pasaron y no dejaron registros de prueba. Los revisores de seguridad, desempeño y salud completaron sus comprobaciones sin avisos críticos ni advertencias. Quedaron avisos informativos esperados: tablas RLS sin políticas cliente (se accede por la API de servidor) e índices sin uso por ausencia de datos.

Referencias: https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy y https://supabase.com/docs/guides/database/database-linter?lint=0005_unused_index

Los planes gratuitos sirven para validar dentro de sus cuotas. Supabase puede pausar proyectos con poca actividad: https://supabase.com/docs/guides/platform/free-project-pausing. Revisar capacidad y mantenimiento antes de comprometer operación institucional permanente.
