# Gestión de sedimentos en embalses

Plataforma de investigación de la Universidad Nacional de Colombia, Sede Manizales, para consultar imágenes satelitales, contornos de agua e indicadores temporales de varios embalses.

**Web:** https://gesti-n-sedimentos.jloteror.workers.dev/ · **Código de entrega:** rama `main`.

## Qué contiene

- Web institucional con catálogo público, visor, series y espacio privado del equipo.
- Aplicación Android en Flutter con muestra local, catálogo del servicio, acceso autorizado y exportación CSV según permisos.
- API en Cloudflare Workers. Supabase valida identidad, permisos, cuotas y auditoría.
- Panel web de administración para crear cuentas por enlace de activación, asignar embalses y revocar permisos, sin registro público.
- Recepción privada de productos por embalse, mes y versión; preparación Python, comprobación de archivos y consulta de las entregas habilitadas en web y Android.

Amaní es la única muestra disponible. La imagen Sentinel-2 del 6 de agosto de 2021 es observada, el contorno es provisional y las series son ficticias. Los productos de Óscar siguen pendientes. NDTI y B04/B03 son indicadores relativos sin calibrar; no expresan mg/L, NTU ni cantidad de sedimentos.

## Cuando lleguen los datos

Use las [plantillas vacías](examples/recepcion/README.md) y la [guía de recepción](docs/RECEPCION_PRODUCTOS.md). Puede comenzar con un solo mes y una serie, sin esperar todas las capas. Desde **Administración → Recepción de productos** se cargan los archivos, se comprueban y se habilita su consulta privada. **Productos recibidos** mantiene un estado pendiente hasta que exista una entrega habilitada; no cambia la demostración pública.

## Ejecutar la web

Node.js 24 y npm:

```bash
npm ci
npm run dev
```

Abra la URL local que indique Wrangler. La consulta pública funciona sin Supabase. El acceso privado requiere las variables de servidor descritas en [despliegue](deploy/cloudflare/README.md).

```bash
npm run build
npm run deploy:external
```

El último comando despliega en su cuenta de Cloudflare; requiere acceso autorizado. El sitio funciona fuera de ChatGPT.

## Android

[Instalación, compilación y servicios de Flutter](mobile/README.md). La acción **Plataforma web y Android** genera una APK ARM64 de prueba y capturas de revisión. Los artefactos privados duran 14 días; descargue la APK para conservar la entrega. La firma de producción sigue pendiente.

## Organización

| Carpeta | Contenido |
| --- | --- |
| `app/plataforma`, `components/j3` | Interfaz web del equipo |
| `lib/platform` | Contratos, API, permisos y páginas públicas |
| `mobile` | Aplicación Flutter, pruebas y puente Android |
| `deploy/cloudflare` | Worker y configuración del alojamiento actual |
| `public` | Fuentes y datos de demostración seleccionados |
| `j3/supabase` | Esquema y comprobaciones de la base de datos |
| `docs` | Arquitectura, integración y guía de entrega actuales |
| `j2`, `api`, `j3/worker` | Evidencias y referencias de etapas anteriores |

Los nombres J2/J3 se conservan para trazabilidad técnica; no son apartados del producto. Las referencias anteriores no sustituyen el despliegue de `deploy/cloudflare`.

## Validar

```bash
npm test
npx tsc --noEmit --project tsconfig.external.json
npm run build
```

La integración continua también prueba la web en navegador, accesibilidad automática y Flutter. Estas comprobaciones no equivalen a certificación de accesibilidad ni reemplazan las pruebas en teléfonos físicos.

[Guía de entrega](docs/ENTREGA.md) · [Administración del equipo](docs/ADMINISTRACION.md) · [Arquitectura y servicios](docs/ARQUITECTURA.md) · [Integración con Óscar](docs/INTEGRACION_DATOS.md).
