# Aplicación Android · Flutter

Cliente Android nativo de **Gestión de sedimentos en embalses**. La versión de prueba consulta los resultados científicos publicados por HERMES API v1 mediante el proxy HTTPS de Cloudflare.

## Consulta científica

- Catálogo de embalses: solo Amaní está habilitado.
- Visor nativo con seis capas: RGB, NDWI, NDTI, NDCI, SST estimado y clasificador RF.
- Selector de mes y capa, mapa base satelital Esri o mapa claro, opacidad y controles para contorno de agua, dominio JRC, cuenca y marcador de presa cuando están disponibles.
- Leyendas y metadatos tomados del manifiesto publicado.
- Indicadores, series, alertas y calidades disponibles en la fuente. Los registros `no_valido` no se interpretan como mediciones válidas.
- Tema claro/oscuro y opciones de accesibilidad.

NDTI y NDCI son indicadores relativos sin calibrar; no expresan mg/L ni NTU. SST se presenta como estimado sin calibrar. NDWI apoya la delimitación del agua. La aplicación no ejecuta el modelo científico en el teléfono ni inventa productos cuando faltan.

## Servicios y seguridad

La app consulta **https://gesti-n-sedimentos.jloteror.workers.dev**. Los resultados HERMES publicados son de consulta pública. Las funciones privadas del proyecto usan sesión y permisos por embalse. La app no se conecta directamente a PostgreSQL ni incluye claves Supabase. No hay registro público de usuarios.

La muestra local de Amaní se conserva como demostración independiente del catálogo y no sustituye resultados científicos publicados. Las exportaciones y los productos privados continúan sujetos a permisos del servidor.

## Compilar y probar

Requisitos: Flutter 3.50.1, Android SDK, Java 17 y Python 3.12.

Desde la raíz del repositorio:

```bash
python -m pip install -r mobile/requirements-build.txt
python3 mobile/build.py
```

El script crea un proyecto Android temporal, copia el código y el puente Kotlin, prepara las fuentes IBM Plex, ejecuta análisis y pruebas y genera `mobile/build/gestion-sedimentos-demo.apk`.

Para ejecutar análisis y pruebas sin generar APK:

```bash
python3 mobile/build.py --test-only
```

La compilación puede apuntar a otro origen HTTPS autorizado:

```bash
python3 mobile/build.py --api-base-url https://ORIGEN-API-AUTORIZADO
```

No se introducen credenciales ni claves de servicio en la compilación.

## Firma y distribución

Sin secretos de firma se produce una APK de prueba con firma debug. Para una firma estable se configuran en GitHub Actions `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEY_ALIAS`, `ANDROID_KEYSTORE_PASSWORD` y `ANDROID_KEY_PASSWORD`. El almacén debe ser creado y custodiado por el responsable institucional; no se debe subir al repositorio.

Los artefactos de GitHub Actions duran 14 días. La APK debug no debe confundirse con una versión institucional firmada. Si una instalación anterior tiene otra firma, Android puede exigir desinstalarla antes de instalar esta versión. La validación final requiere probar instalación, navegación y carga de capas en un teléfono físico.

[Arquitectura y rutas](../docs/ARQUITECTURA.md) · [Contrato de integración](../docs/INTEGRACION_DATOS.md) · [Integración HERMES v1](../docs/INTEGRACION_HERMES.md).
