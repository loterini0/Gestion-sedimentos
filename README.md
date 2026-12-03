# Gestión de sedimentos en embalses

Innovación en el Uso de Imágenes Satelitales y Simulación Numérica para la Gestión de Sedimentos en Represas de Colombia.

Universidad Nacional de Colombia, Sede Manizales. Entrega J2 de Juan Manuel Lotero Rojo. Este aplicativo funciona de manera independiente.

[Repositorio privado del proyecto](https://github.com/loterini0/Gesti-n-sedimentos)

## Ejecutar

Necesitas Node.js 22.13 o superior y npm.

```bash
npm run install:ci
npm run dev
```

Abre la dirección indicada en la terminal. El visor está en la página principal.

Imagen real de Sentinel-2, contorno provisional y serie ficticia identificada. La variable y unidad del modelo siguen pendientes de confirmación.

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

La nueva vista está en `/plataforma`. Usa cinco variables y datos de demostración identificados. El acceso del equipo y la integración científica siguen pendientes de configuración.

- [Estado, API y configuración](j3/README.md)
- [Cliente Flutter y APK de prueba](mobile/README.md)
- [Crear el proyecto Supabase](j3/CONFIGURAR_SUPABASE.md)

Pruebas de datos y permisos: `node --experimental-strip-types --test scripts/test-platform.mts`.
