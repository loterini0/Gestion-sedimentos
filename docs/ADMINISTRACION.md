# Administración del equipo

La plataforma no tiene registro público. Las altas abiertas y los accesos anónimos de Supabase están desactivados. Un visitante puede ver la muestra publicada; los resultados privados y las descargas requieren una cuenta autorizada. El administrador gestiona el equipo desde la web, también en una pantalla de celular. Android utiliza las mismas cuentas y permisos.

## Crear una cuenta

1. Entrar con su cuenta administradora y abrir **Administración** en el menú.
2. Pulsar **Crear usuario**. Escribir el correo, elegir el rol y marcar los embalses autorizados.
3. Para un investigador, habilitar CSV solo si corresponde. Conceder administración requiere una confirmación adicional.
4. Pulsar **Crear cuenta y obtener enlace**. La cuenta queda pendiente, sin acceso privado.
5. Copiar el enlace y compartirlo únicamente con su titular, por el canal habitual del proyecto. La plataforma no envía un correo automático.
6. La persona abre el enlace, define y confirma una contraseña de entre 12 y 128 caracteres y luego inicia sesión con su correo. Esa contraseña sirve tanto en web como en Android.

No debe escribir ni conocer la contraseña de otra persona. El enlace es una credencial temporal: no se publica ni se incluye en capturas de la entrega. Se muestra para copiar y desaparece al ocultarlo o salir del apartado; no se guarda en el almacenamiento del navegador.

Si el enlace vence o se pierde, usar **Nuevo enlace** en una cuenta pendiente y habilitada. Un enlace regenerado puede mostrar el título «Restablecer contraseña»; al guardarla se completa igualmente la activación pendiente. Si Auth ya preparó la identidad pero falló el alta de permisos, se puede reintentar **Crear usuario** con el mismo correo: la API prepara un enlace de recuperación para esa identidad, sin duplicarla ni activar la cuenta de inmediato.

## Roles

| Rol | Permisos |
| --- | --- |
| Consulta | Visualiza los resultados de sus embalses autorizados. |
| Investigador | Consulta y, con permiso explícito, descarga CSV sujeto a cuota. |
| Administrador | Consulta, exporta y gestiona cuentas dentro de los embalses que tiene asignados. |

Para cambiar permisos, elegir **Editar permisos**. En una cuenta activa se puede desmarcar **Cuenta activa**; el servidor rechazará sus siguientes consultas aunque conserve una sesión abierta. En una cuenta pendiente se puede desmarcar **Permitir que esta persona active su cuenta con el enlace**; así un enlace anterior no habilitará el acceso. No se eliminan identidades ni registros históricos.

Su propia cuenta está protegida frente a cambios desde este panel. La API y la base de datos comprueban el administrador, los embalses, el estado y la versión del registro; conservan al menos un administrador activo. Si dos personas editan el mismo registro, el segundo cambio se rechaza y se debe actualizar la lista. Los cambios de permisos y las activaciones se registran en auditoría sin guardar enlaces ni contraseñas.

## Operación técnica

Los endpoints `/api/v1/admin/usuarios` y `/api/v1/admin/usuarios/:id` requieren administración activa. El servidor limita lecturas y cambios; los datos de usuarios y enlaces llevan `Cache-Control: private, no-store`. Las claves de servicio permanecen en el Worker. Las cuentas de consulta e investigador no pueden obtener la lista ni invocar sus operaciones.

En el proyecto existente se aplicaron, en orden, `admin_console.sql` y `admin_scope_guard.sql` después de la migración inicial. No volver a ejecutar la inicialización. En una instalación nueva se necesita primero un administrador autorizado, creado por el responsable de infraestructura, y configurar el retorno de Auth a la URL exacta `/login` de su despliegue.

El alta manual por enlace no depende de SMTP. Para una cuenta activa de otra persona, **Recuperar acceso** solicita confirmación y prepara un enlace personal para que su titular elija una contraseña nueva. El administrador no escribe esa contraseña y no se envía un correo automático. La propia cuenta y las cuentas desactivadas quedan excluidas de esta operación. Generar el enlace no cambia permisos ni modifica de inmediato la contraseña.

La recuperación automática «Olvidé mi contraseña» sí depende del proveedor de correo; su configuración general sigue pendiente. La [recepción privada de archivos científicos](RECEPCION_PRODUCTOS.md) aparece en la misma sección de Administración, después de los usuarios.

Las pruebas de API y navegador usan identidades y enlaces ficticios; no crean usuarios reales ni envían correos. Comprueban rechazos por rol, alta pendiente, activación, bloqueo, conflictos de edición, reflujo y accesibilidad automática. Esto no sustituye la prueba de activación que realizará cada destinatario con su propio enlace.
