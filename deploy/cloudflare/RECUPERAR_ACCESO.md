# Botón de acceso deshabilitado

El botón se deshabilita si el Worker no tiene las tres variables de ejecución: `SUPABASE_URL`, `SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY`. El perfil del usuario y su contraseña son independientes de este estado.

Wrangler elimina por defecto las variables de texto creadas en el panel que no estén declaradas en su configuración. Por eso `deploy/cloudflare/wrangler.jsonc` debe conservar `keep_vars: true`. Una prueba comprueba esta condición antes de las siguientes entregas. Las credenciales nunca se escriben en Git, la web ni la APK.

Si faltan las variables después de un despliegue, se puede recuperar una versión anterior que ya tuviera la conexión configurada y después volver a desplegar el código actual con `keep_vars: true`. Hay que comprobar en el panel que esa versión corresponde al mismo Worker y proyecto, y confirmar después que la pantalla de acceso permite iniciar sesión. No se desactiva el control de permisos para solucionar el problema.

Si no existe una versión recuperable, el titular debe volver a introducir las variables directamente en Cloudflare, en **Settings → Runtime variables and secrets → Production**. Las claves deben guardarse como **Secret**, no como texto ni como variables de compilación. No compartir sus valores por chat, capturas o archivos del repositorio.

Referencia oficial: https://developers.cloudflare.com/workers/wrangler/configuration/#source-of-truth
