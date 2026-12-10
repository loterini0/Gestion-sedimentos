# Despliegue en Cloudflare y Supabase

La plataforma se publica como Cloudflare Worker en **https://gesti-n-sedimentos.jloteror.workers.dev/**. La integración de resultados científicos consulta la API pública HERMES v1 de Óscar a través del proxy del Worker; no requiere claves HERMES ni secretos en el navegador o en Android.

## Configuración de entrega

| Opción | Valor |
| --- | --- |
| Repositorio | `loterini0/Gestion-sedimentos` |
| Rama de producción | `main` |
| Build | `npm run build:external` |
| Deploy | `npm run deploy:external` |
| Node | 24 |
| Worker | `gesti-n-sedimentos` |
| Configuración | `deploy/cloudflare/wrangler.jsonc` |

El nombre del Worker se conserva para mantener la URL existente. La configuración usa `keep_vars: true`, `keep_names: false` y `assets.run_worker_first: true`; no cambiar estos valores sin revisar primero las reglas de acceso a recursos privados.

## Secretos de GitHub Actions

En **GitHub → Settings → Secrets and variables → Actions → Repository secrets** deben existir:

- `CLOUDFLARE_API_TOKEN`: token de Cloudflare con permisos para desplegar Workers en la cuenta del proyecto.
- `CLOUDFLARE_ACCOUNT_ID`: identificador de la cuenta Cloudflare propietaria del Worker.

No pegar estos valores en el repositorio, en el chat, en variables públicas ni en archivos versionados. La clave de servicio de Supabase permanece como secreto del Worker; no se debe añadir a GitHub Actions ni a la APK.

El Worker ya utiliza `SUPABASE_URL`, `SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY` desde su configuración de entorno. `keep_vars: true` evita borrar variables existentes al publicar. Antes de desplegar, verificar en Cloudflare → Workers & Pages → `gesti-n-sedimentos` → Settings → Variables and Secrets que las tres variables estén configuradas; la clave de servicio debe ser tipo Secret.

## Validación antes de publicar

Desde la raíz del repositorio:

```bash
npm ci
npm test
npx tsc --noEmit --project tsconfig.external.json
npm run build:external
npx wrangler deploy --dry-run --config deploy/cloudflare/wrangler.jsonc
```

La acción **Publicación de producción Cloudflare** repite las pruebas de contrato, compilación, tipos y dry-run. Después de publicar verifica:

1. La portada y `/hermes`.
2. El catálogo y estado de la API pública.
3. Los resúmenes de Amaní y Betania (cualquier otro embalse no habilitado responde 404).
4. La disponibilidad de los seis tipos PNG por embalse: RGB, NDWI, NDTI, NDCI, SST y RF.
5. El índice de polígonos y al menos un GeoJSON mensual válido cuando exista.

El flujo solo publica desde `main`. Un `workflow_dispatch` ejecutado desde una rama distinta no publica, porque el trabajo comprueba explícitamente `refs/heads/main`. Para probar la nueva versión en el Worker real, primero integrar el PR validado en `main` y luego ejecutar **Actions → Publicación de producción Cloudflare → Run workflow**. También se ejecuta automáticamente al cambiar archivos de despliegue en `main`.

## Ejecución manual desde un equipo autorizado

```bash
npx wrangler login
npm run build:external
npm run deploy:external
```

Después de publicar, comprobar manualmente:

- `/` abre la portada.
- `/hermes` muestra el explorador de resultados publicados.
- `/plataforma` solicita autenticación cuando no existe sesión.
- `/api/public/v1/hermes/amani/resumen.json` y `/api/public/v1/hermes/betania/resumen.json` responden con JSON; `/api/public/v1/hermes/otro/resumen.json` responde 404.
- En el mapa se puede cambiar entre las seis capas y los meses publicados, y activar/desactivar los contornos disponibles.

## Variables privadas y permisos

Las variables de Supabase se administran en el entorno del Worker. Para desarrollo local se puede crear `deploy/cloudflare/.dev.vars`, que no debe versionarse. No copiar claves a documentación, capturas, incidencias ni archivos de prueba.

La raíz, `/explorar`, `/hermes` y los recursos científicos públicos no requieren sesión. `/plataforma`, `/api/v1/` y los paquetes originales permanecen sujetos a autenticación y permisos. Las exportaciones TIFF/COG conservan sus controles de autorización, cuota y auditoría.

## Interpretación de productos científicos

La API de Óscar es la fuente de los resultados publicados. Los indicadores NDTI y NDCI son relativos y no calibrados; no representan mg/L ni NTU. SST se presenta como estimado sin calibrar. NDWI apoya la delimitación del agua. Los valores con calidad `no_valido` no deben incorporarse a las series como mediciones válidas. Si la fuente informa una actualización pendiente, la interfaz conserva la última respuesta válida y comunica el estado sin mostrar errores técnicos.

La prueba de despliegue confirma disponibilidad HTTP y estructura básica de los recursos; no reemplaza la revisión científica de los resultados ni las pruebas en dispositivos Android físicos.

[Guía de entrega](../../docs/ENTREGA.md) · [Integración HERMES v1](../../docs/INTEGRACION_HERMES.md) · [Administración del equipo](../../docs/ADMINISTRACION.md).
