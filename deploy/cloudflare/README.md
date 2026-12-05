# Alojamiento externo: Cloudflare y Supabase

Este es el despliegue de entrega fuera de ChatGPT Sites. La web React y la API se alojan en un mismo Worker de una cuenta del proyecto. La aplicación Android usa ese mismo origen HTTPS. Supabase proporciona usuarios, perfiles, cuotas, auditoría y almacenamiento privado.

Estado: compilación y empaquetado verificados; **todavía no desplegado**. Faltan las cuentas del titular y las variables de conexión. No se ha publicado ningún contenido sin autenticación.

## 1. Crear las cuentas

Juan Manuel debe crear o usar cuentas autorizadas del proyecto:

1. Cloudflare: https://dash.cloudflare.com/sign-up
2. Supabase: https://supabase.com/dashboard

Empezar con los planes gratuitos disponibles y revisar las cuotas. El titular realiza el registro, verifica su correo y acepta las condiciones de cada proveedor. No hace falta compartir contraseñas ni claves por el chat. La primera dirección puede ser el subdominio que asigne Cloudflare; no es necesario comprar un dominio para probar.

En Supabase, crear `gestion-sedimentos` y completar `j3/CONFIGURAR_SUPABASE.md`: migración SQL, altas cerradas, cuentas invitadas y perfiles activos con embalses concedidos explícitamente.

## 2. Comprobar el paquete

Desde la raíz del repositorio, con Node 24 y las dependencias instaladas:

```bash
npm ci
node --experimental-strip-types --test scripts/test-platform.mts scripts/test-external-host.mts
npm run build:external
npx wrangler deploy --dry-run --config deploy/cloudflare/wrangler.jsonc
```

El build no usa el plugin de ChatGPT Sites, sus conectores, `.openai/hosting.json` ni el inicio de sesión de ChatGPT. Solo genera el portal actual. El prototipo J2 se conserva en el repositorio y no se convierte en la portada del despliegue externo.

Se copian cuatro recursos de demostración necesarios para el mapa: manifiesto, JPEG, GeoJSON y CSV de ejemplo. No se copia toda la carpeta pública, informes ni GeoTIFF originales. Los productos científicos futuros se incorporarán al almacenamiento privado y a la API; no al JavaScript ni a la carpeta de archivos estáticos.

## 3. Desplegar en la cuenta del proyecto

Puede utilizar la integración Git de Cloudflare con el repositorio privado `loterini0/Gesti-n-sedimentos`. Elegir la rama que contiene estos cambios (`feat/plataforma-web-android` hasta su integración a main).

- Comando de construcción: `npm run build:external`
- Comando de despliegue: `npm run deploy:external`
- Nombre del Worker: `gesti-n-sedimentos`, igual que en el panel y en la configuración.
- Directorio raíz: raíz del repositorio.
- Versión de Node: 24.
- Archivo de configuración: `deploy/cloudflare/wrangler.jsonc`.

Si el asistente detecta el prototipo anterior como un proyecto Next.js y propone autoconfigurarlo, conservar la configuración manual indicada aquí. No usar el despliegue de ChatGPT ni reemplazar estos comandos por los del prototipo.

Con CLI, desde un equipo ya autorizado en Cloudflare:

```bash
npx wrangler login
npm run build:external
npm run deploy:external
```

No ejecutar un despliegue real hasta seleccionar la cuenta autorizada. El registro o vínculo Git se completa en el proveedor por el titular. Esta preparación no crea una cuenta ni obtiene permisos sobre ella.

En el Worker, configurar de forma privada las variables `SUPABASE_URL`, `SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY`. La clave de servicio debe ser un secreto de servidor; nunca una variable del build del navegador, un archivo en Git ni una clave dentro de la APK. Sin configuración, el portal no entrega datos privados y el acceso queda en preparación.

Si un registro indica `Missing script: "build:external"`, comprobar que la ejecución utilice `feat/plataforma-web-android`: `main` conserva el prototipo anterior mientras este cambio siga en revisión. En Settings > Build > Branch control, seleccionar esa rama. El comando de despliegue debe ser `npm run deploy:external`, que apunta a `deploy/cloudflare/wrangler.jsonc`. Un fallo durante inicialización o clonación, antes de ejecutar npm, requiere revisar el mensaje de infraestructura completo; no demuestra un error del código de la aplicación.\n\n## 4. Cómo se mantiene privado

- El código del Worker se ejecuta antes de servir cualquier archivo (`run_worker_first: true`).
- La pantalla de acceso es visible; mapas, código del portal y datos requieren una sesión verificada y un perfil activo con acceso a Amaní.
- No se aceptan cabeceras de identidad de ChatGPT ni roles enviados por el cliente.
- La cookie de sesión es HttpOnly, Secure y SameSite=Strict, con alcance al origen completo para proteger también los archivos.
- Las respuestas de la aplicación no se guardan en cachés públicas.
- Las exportaciones se autorizan y limitan en el servidor; conocer la URL de un original no concede acceso.
- Ver una representación implica recibirla en el dispositivo; no se garantiza impedir capturas o copias de lo que el usuario tiene permiso para visualizar.

Un subdominio accesible por Internet con inicio de sesión no convierte los datos en públicos. No se publicará un visor de acceso anónimo como parte de esta configuración.

## 5. Conectar Android y validar

Después de obtener la URL real de Cloudflare:

```bash
python3 mobile/build.py --api-base-url https://ORIGEN-REAL-DEL-PROYECTO
```

No se inventa una URL ni se incluye un token de bypass. Las mismas cuentas y permisos se comprueban en web y Android.

Antes de declarar terminada la migración: comprobar una sesión real, revocación de usuario, acceso directo denegado a archivos, restricciones por rol, límites de descarga y conexión de la APK. Aplicar después los productos validados de Óscar y medir tamaño/tráfico frente a las cuotas del plan elegido.
