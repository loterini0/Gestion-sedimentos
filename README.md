# Gestión de sedimentos en embalses

Innovación en el Uso de Imágenes Satelitales y Simulación Numérica para la Gestión de Sedimentos en Represas de Colombia.

Universidad Nacional de Colombia, Sede Manizales. Plataforma de investigación para consultar imágenes satelitales, indicadores relativos y series temporales de embalses.

[Estado y criterios de la plataforma](deploy/ESTADO_Y_CRITERIOS.md). La interfaz institucional está en `/plataforma`; las entregas académicas se conservan como documentación técnica.

[Repositorio privado del proyecto](https://github.com/loterini0/Gesti-n-sedimentos)

## Ejecutar

Necesitas Node.js 22.13 o superior y npm.

```bash
npm run install:ci
npm run dev
```

Abre la dirección indicada en la terminal y entra en `/plataforma`. La raíz conserva el prototipo académico anterior; el despliegue externo usa únicamente el portal institucional.

Imagen real de Sentinel-2, contorno provisional y serie ficticia identificada. Las cinco variables y sus unidades están acordadas; los productos definitivos del procesamiento siguen pendientes.

Requisitos, arquitectura, contrato, informe y guion de exposición: `j2/`. Datos de prueba: `public/j2-data/`.

## Validar

```bash
node --experimental-strip-types scripts/validate-j2.mjs
node node_modules/typescript/bin/tsc --noEmit
npm run build
```

## Catálogo temporal

El visor permite elegir entre tres imágenes reales de Amaní y filtrar por nubosidad de escena. Cada fecha tiene sus archivos y metadatos. La serie de ejemplo es independiente y no hay resultados del modelo asociados.

La web consume `/api/catalogo`. El contrato y la referencia Python para la futura integración con Google Cloud están en `j2/docs/catalogo_api.md` y `api/`. La conexión institucional aún no está activa.

Comprobar catálogo y recursos: `node --experimental-strip-types scripts/validate-catalog.mjs`.

## Desarrollo web y Android

**Alojamiento de entrega fuera de ChatGPT:** [configuración Cloudflare y Supabase](deploy/cloudflare/README.md). El sitio de ChatGPT es únicamente el prototipo de revisión. El despliegue externo requiere cuentas autorizadas y mantiene los datos detrás de inicio de sesión.

La nueva vista está en `/plataforma`. Usa cinco variables y datos de demostración identificados. La estructura privada de Supabase está creada; faltan las cuentas de la aplicación, el despliegue externo y la integración científica.

- [Estado, API y configuración](j3/README.md)
- [Cliente Flutter y APK de prueba](mobile/README.md)
- [Crear el proyecto Supabase](j3/CONFIGURAR_SUPABASE.md)

Pruebas de datos y permisos: `node --experimental-strip-types --test scripts/test-platform.mts`.
