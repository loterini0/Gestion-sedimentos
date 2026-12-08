# Despliegue en Cloudflare y Supabase

La plataforma está alojada fuera de ChatGPT en **https://gesti-n-sedimentos.jloteror.workers.dev/**. El Worker entrega páginas públicas y un espacio privado, con autenticación y permisos de Supabase. No se debe recrear el proyecto existente ni repetir la migración inicial.

## Configuración de entrega

| Opción | Valor |
| --- | --- |
| Repositorio privado | `loterini0/Gestion-sedimentos` |
| Rama de producción | `main`, después de integrar y validar los cambios |
| Build | `npm run build:external` |
| Deploy | `npm run deploy:external` |
| Raíz | `/` |
| Node | 24 |
| Worker | `gesti-n-sedimentos` |
| Configuración | `deploy/cloudflare/wrangler.jsonc` |

El nombre del Worker se conserva para mantener la URL y la configuración existentes, aunque el repositorio tenga el nombre corregido.

Cloudflare debe mantener `keep_vars: true`, `keep_names: false` y `assets.run_worker_first: true`. El primer ajuste conserva las variables configuradas en el panel; el último obliga a pasar por los permisos antes de entregar recursos privados.

## Variables de servidor

`SUPABASE_URL`, `SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY` ya se gestionan en el entorno del Worker. La clave de servicio es un secreto del servidor: no se necesita en Flutter ni en el navegador. Un entorno sin estas variables permite la muestra pública, pero no el acceso del equipo.

Para desarrollo local puede crear `deploy/cloudflare/.dev.vars`, que no debe versionarse. No copie claves a documentación, capturas, incidencias ni archivos de prueba.

## Ejecutar y comprobar

```bash
npm ci
npm test
npx tsc --noEmit --project tsconfig.external.json
npm run build:external
npx wrangler deploy --dry-run --config deploy/cloudflare/wrangler.jsonc
npm run start
```

`npm run dev` compila y abre Wrangler local. `npm run dev:prototype` conserva la referencia anterior para consultar evidencias; no es el despliegue de entrega.

Para desplegar desde un equipo autorizado:

```bash
npx wrangler login
npm run build:external
npm run deploy:external
```

Con la integración Git, Cloudflare ejecuta los comandos al cambiar la rama de producción. La compilación del repositorio y la selección de rama en Cloudflare son ajustes independientes: comprobar ambos al integrar a `main`.

## Público y privado

La raíz, `/explorar`, las fuentes, los recursos curados de `/muestra/` y dos rutas de API pública permiten consultar la demostración. El catálogo público contiene solo muestras expresamente publicadas, sin perfiles ni rutas internas del equipo.

`/plataforma`, `/api/v1/` y los paquetes originales requieren sesión y permisos. Los archivos TIFF/COG requieren autorización de exportación y cuota. Se controla el embalse propietario de cada paquete. No se publican automáticamente los nuevos archivos de `public/`.

La demostración usa el registro de muestras. **Productos recibidos** consulta las versiones habilitadas en PostgreSQL y el almacenamiento privado de Supabase mediante el adaptador del Worker. El preparador genera vistas PNG ligeras de los COG y conserva los originales según permisos. No se necesita un servidor de teselas para esta versión. El primer paquete real de Óscar sigue pendiente; consulte la [guía de recepción](../../docs/RECEPCION_PRODUCTOS.md).

## Verificación del despliegue

1. La portada y catálogo abren sin iniciar sesión.
2. `/plataforma` sin sesión lleva al acceso del equipo; las API privadas rechazan consultas sin autorización.
3. La cuenta autorizada solo ve sus embalses y descarga CSV según permisos.
4. Flutter consulta la misma API y no utiliza el inicio de sesión de ChatGPT.
5. Los valores parciales/no válidos permanecen nulos y la fecha de imagen es independiente del mes de la serie.

La acción **Alojamiento externo privado** conserva capturas y auditoría automática de la web. [Guía de entrega](../../docs/ENTREGA.md).
