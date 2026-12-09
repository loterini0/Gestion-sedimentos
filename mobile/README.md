# Aplicación Android · Flutter

Cliente nativo de Gestión de sedimentos en embalses. Versión 0.2.0 de prueba para Android ARM64.

## Qué permite

- Catálogo general y búsqueda de embalses. Solo Amaní está publicado por ahora.
- Muestra local sin cuenta ni conexión: imagen observada, contorno provisional y series sintéticas.
- Consulta pública de resultados HERMES para Amaní y Betania desde el botón «Resultados HERMES», con indicadores, series mensuales y por escena, alertas, pronóstico, bitácora, métricas del clasificador, bosque y capas geográficas.
- Catálogo público del proyecto y espacio del equipo con permisos por embalse.
- Mapa RGB/contorno con controles de capas, opacidad, centrado y coordenadas. OpenStreetMap es opcional y requiere internet.
- Evolución con vacíos de calidad, tabla, fuentes y unidades.
- Modo claro/oscuro, tamaño de texto de 100 a 200 %, contraste de interfaz y movimiento reducido. Se respeta la escala mayor de Android; estos ajustes duran la sesión.
- CSV autorizado, cuota del servidor y selector de guardado Android. No requiere permiso general de almacenamiento.

## Qué servicio consume

La app consulta dos servicios a través de **https://gesti-n-sedimentos.jloteror.workers.dev**: la API pública HERMES v1 para resultados observados y la API privada del proyecto para cuentas, productos recibidos y exportaciones. La app no se conecta directamente a PostgreSQL ni incluye claves Supabase. Cloudflare valida las cuentas y permisos mediante Supabase. Los resultados HERMES son públicos; las exportaciones y los productos privados continúan restringidos. La muestra local sin conexión sigue siendo una demostración.

El token se mantiene en memoria. Al reiniciar se requiere ingresar nuevamente. La sesión web y la de Android son independientes. Las respuestas privadas no se guardan para uso sin conexión.

[Arquitectura y rutas](../docs/ARQUITECTURA.md) · [Contrato de integración](../docs/INTEGRACION_DATOS.md) · [Integración HERMES v1](../docs/INTEGRACION_HERMES.md).

## Compilar

Flutter 3.50.1, Android SDK, Java 17 y Python 3.12. Desde la raíz del repositorio:

```bash
python -m pip install -r mobile/requirements-build.txt
python3 mobile/build.py
```

El script crea un proyecto Android temporal, copia el código y el puente Kotlin, convierte las fuentes IBM Plex ya incluidas en el repositorio, ejecuta análisis y pruebas y genera `mobile/build/gestion-sedimentos-demo.apk`. No es necesario generar manualmente otra carpeta Android.

Para análisis y pruebas sin APK:

```bash
python3 mobile/build.py --test-only
```

Para otro servicio compatible:

```bash
python3 mobile/build.py --api-base-url https://ORIGEN-API-AUTORIZADO
```

Solo se configura el origen HTTPS. No se introducen credenciales ni claves de servicio en la compilación.

## Archivos

| Ruta | Responsabilidad |
| --- | --- |
| `lib/main.dart` | Navegación, catálogo, acceso y ajustes |
| `lib/data.dart` | Contrato, API, selección, validación y sesión |
| `lib/map_panel.dart` | Mapa y capas |
| `lib/series_panel.dart` | Gráfica y tabla temporal |
| `lib/theme.dart` | Paleta, tipografía y estilos técnicos |
| `lib/hermes_api.dart` | Cliente público HERMES, caché local y control de consultas |
| `lib/hermes_dashboard.dart` | Resultados HERMES, gráficas, alertas y mapa nativo |
| `lib/export.dart`, `android/MainActivity.kt` | Guardado CSV mediante documentos Android |
| `test` | Datos, API simulada, geometría y componentes |
| `assets` | Muestra local de Amaní |

Las fuentes se generan durante la compilación desde `public/fonts/`, con su licencia SIL OFL; no se descargan al iniciar la aplicación.

La acción **Plataforma web y Android** conserva APK, lockfile y capturas durante 14 días. La APK usa firma de pruebas; para distribución institucional faltan una firma estable y pruebas de instalación/actualización en dispositivos. Si una prueba anterior tiene otra firma, es necesario desinstalarla antes de instalar esta.

## Productos recibidos (0.3.0)

En una sesión autorizada puede elegir **Productos recibidos**. El cliente consulta entregas activas por embalse y mes, obtiene series de una única lectura y descarga únicamente la vista seleccionada. Cambiar mes consulta su propia imagen. Los productos ausentes no usan una imagen local de sustitución. Las capas NDTI y máscara disponen de leyenda relativa y NoData; no se ejecuta el modelo en el teléfono.

El adaptador y la gestión de entregas se documentan en [recepción](../docs/RECEPCION_PRODUCTOS.md). El catálogo de resultados HERMES consulta datos publicados. El catálogo del proyecto y la muestra local siguen identificados por separado como demostración.

### Firma y custodia

El proceso admite firma estable mediante `ANDROID_KEYSTORE_PATH`, `ANDROID_KEY_ALIAS`, `ANDROID_KEYSTORE_PASSWORD` y `ANDROID_KEY_PASSWORD`. En GitHub se configura el almacén como `ANDROID_KEYSTORE_BASE64` y las otras tres variables como secretos. Si se configura una parte incompleta, la compilación falla. No se generan ni suben claves privadas al repositorio.

Sin esos secretos se produce una APK de prueba con firma debug; no debe confundirse con firma institucional. El artefacto incluye `entrega-android.json` con versión, origen de API, modo de firma y SHA-256. El responsable de la entrega debe crear/custodiar su almacén estable y conservar una copia segura antes de distribuir actualizaciones de producción. La prueba física del APK corresponde al equipo.
