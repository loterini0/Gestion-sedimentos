# HERMES 64400

Innovación en el Uso de Imágenes Satelitales y Simulación Numérica para la Gestión de Sedimentos en Represas de Colombia.

Universidad Nacional de Colombia, Sede Manizales. Entrega J2 de Juan Manuel Lotero Rojo. Este aplicativo funciona de manera independiente.

[Repositorio privado del proyecto](https://github.com/loterini0/Gesti-n-sedimentos) · [Demostración privada](https://hermes-64400-geoespacial.iridescentstarfish2.chatgpt.site)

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
