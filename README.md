# Gestión de sedimentos en embalses

Plataforma de investigación de la Universidad Nacional de Colombia, Sede Manizales, para consultar imágenes satelitales, contornos de agua e indicadores temporales de embalses.

**Web:** https://gesti-n-sedimentos.jloteror.workers.dev/ · **Repositorio:** `loterini0/Gestion-sedimentos`

## Qué contiene

- Portal institucional y explorador de resultados científicos.
- Visor web integrado con los productos publicados por Óscar mediante HERMES API v1.
- Cliente Android nativo que consume la misma API pública a través del proxy de Cloudflare.
- Consulta del embalse Amaní (único embalse habilitado por la política del proyecto), con selector de seis capas: RGB, NDWI, NDTI, NDCI, SST estimado y clasificador RF.
- Mapas base satelital y claro, control de opacidad, contorno de agua, dominio JRC, cuenca y marcador de presa cuando están publicados.
- Series mensuales y por escena, alertas, bitácora, clasificación y metadatos de calidad cuando existen en la fuente.
- Espacio privado del equipo con autenticación, permisos por embalse y administración de usuarios; no existe registro público.
- Recepción privada de productos propios por embalse, mes y versión.

## Fuente científica e interpretación

Los resultados consultados en el explorador proceden de HERMES API v1. La plataforma no sustituye ni recalcula los productos publicados por la fuente. La capa NDTI y NDCI son indicadores relativos sin calibrar; no expresan mg/L ni NTU. SST se presenta como estimado sin calibrar. NDWI apoya la delimitación del agua. Los registros marcados como `no_valido` no se deben tratar como mediciones válidas. La interfaz conserva fechas, unidades, fuente y calidad disponibles en los metadatos.

La muestra local de Amaní se conserva en el catálogo como **demostración independiente**; no se utiliza como reemplazo silencioso de datos científicos publicados. Los productos recibidos por el espacio privado también se mantienen separados de la API pública.

## Ejecutar la web

Requiere Node.js 24 y npm:

```bash
npm ci
npm run dev
```

Para compilar y desplegar el Worker:

```bash
npm run build:external
npm run deploy:external
```

El despliegue requiere acceso autorizado a Cloudflare. Consulte [configuración, secretos y pruebas de producción](deploy/cloudflare/README.md).

## Android

La aplicación Flutter es un cliente nativo. Consulte [instalación, compilación y servicios](mobile/README.md). La compilación de prueba genera una APK ARM64; la firma estable para distribución institucional requiere un almacén de claves custodiado por el equipo.

```bash
python -m pip install -r mobile/requirements-build.txt
python3 mobile/build.py
```

## Validación

```bash
npm test
npx tsc --noEmit --project tsconfig.external.json
npm run build:external
```

Las acciones de GitHub ejecutan pruebas de contrato, comprobaciones de interfaz web y compilación Android. La acción de despliegue en Cloudflare comprueba después de publicar la portada, los resúmenes de ambos embalses, los seis tipos de imagen y el GeoJSON mensual. Estas verificaciones técnicas no reemplazan la revisión científica ni las pruebas de instalación en dispositivos físicos.

## Organización

| Carpeta | Contenido |
| --- | --- |
| `app/plataforma`, `components/j3` | Interfaz web del equipo |
| `lib/platform` | Contratos, API, permisos, proxy HERMES y páginas públicas |
| `mobile` | Aplicación Android Flutter |
| `deploy/cloudflare` | Worker y configuración del alojamiento |
| `public` | Fuentes y muestras públicas seleccionadas |
| `j3/supabase` | Esquema y comprobaciones de base de datos |
| `docs` | Arquitectura, integración y guía de entrega |

[Guía de entrega](docs/ENTREGA.md) · [Administración](docs/ADMINISTRACION.md) · [Arquitectura](docs/ARQUITECTURA.md) · [Integración HERMES](docs/INTEGRACION_HERMES.md).
