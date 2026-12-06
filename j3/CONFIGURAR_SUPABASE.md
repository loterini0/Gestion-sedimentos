> Referencia de una etapa anterior. Para el estado y operación actuales consulte [la documentación vigente](../docs/README.md) y [el despliegue Cloudflare](../deploy/cloudflare/README.md). La base existente no debe reinicializarse.

# Crear el proyecto de acceso y datos

Estado al 5 de diciembre de 2026: proyecto `gestion-sedimentos` creado y estructura inicial aplicada. Proyecto: `ovvgvwknkvxypmafpygs`. API: https://ovvgvwknkvxypmafpygs.supabase.co. Cuentas de la aplicación y alojamiento externo pendientes.

La migración `20261205142337_initialize_private_sedimentos_platform` ya está aplicada; no volver a ejecutar la inicialización. Véase [estado y criterios](../deploy/ESTADO_Y_CRITERIOS.md).

## Creación de una instalación nueva

1. Abrir https://supabase.com/dashboard y crear o iniciar sesión en una cuenta propia o autorizada por el proyecto. La creación de cuenta y aceptación de condiciones corresponde al titular.
2. Crear una organización en el plan Free, si no tiene una. No seleccionar un plan de pago para esta primera configuración.
3. Crear un proyecto llamado `gestion-sedimentos`. Elegir una región disponible cercana a Colombia y guardar la contraseña de la base en un gestor de contraseñas. No enviarla al chat ni subirla a GitHub.
4. Esperar a que el proyecto termine de aprovisionarse. Conservar el nombre y la URL del panel del proyecto para continuar con la configuración.

La URL del proyecto se puede compartir para identificarlo; no concede acceso administrativo por sí sola. No publique claves secretas, contraseña de base ni claves de servicio.

## Configuración técnica siguiente

- En una instalación nueva, revisar y ejecutar una sola vez `supabase/001_access.sql`. En el proyecto indicado ya se aplicó. Crea perfiles, cuotas, auditoría, embalses, series y catálogo de capas, con acceso de cliente denegado por defecto, además de un bucket privado para futuros originales.
- Desactivar las altas abiertas en Authentication. Configurar las invitaciones y recuperación de acceso del equipo, junto con el proveedor de correo correspondiente.
- Crear las cuentas autorizadas y sus perfiles. El perfil comienza desactivado y sin embalses; debe concederse acceso explícitamente.
- Configurar en el servidor las tres variables indicadas en `README.md`. La APK solo recibe el origen HTTPS de la API; nunca una clave administrativa.
- Probar con un usuario de consulta y uno con permiso de exportación. Comprobar rechazos sin sesión y con URL directa, revocación y cuotas contra la base real.
- Acordar quién será administrador y cómo se transferirá el proyecto a la institución.

## Sobre el alojamiento

El sitio actual sigue privado mediante ChatGPT. La APK no puede reutilizar automáticamente esa sesión. Para conectar Android habrá que desplegar la API en un origen accesible desde el teléfono, conservando autenticación y productos privados. No se cambiará la audiencia del sitio como atajo.

El plan gratuito tiene cuotas y puede pausarse por inactividad. Primero se medirán los productos reales de Óscar. No se promete costo cero para cualquier volumen ni disponibilidad institucional sin mantenimiento.

Referencia oficial de planes: https://supabase.com/pricing
