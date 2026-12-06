# Aplicación Android · Flutter

Cliente nativo de Gestión de sedimentos en embalses. Versión 0.2.0 de prueba para Android ARM64.

## Qué permite

- Catálogo general y búsqueda de embalses. Solo Amaní está publicado por ahora.
- Muestra local sin cuenta ni conexión: imagen observada, contorno provisional y series sintéticas.
- Catálogo público en línea y espacio del equipo con permisos por embalse.
- Mapa RGB/contorno con controles de capas, opacidad, centrado y coordenadas. OpenStreetMap es opcional y requiere internet.
- Evolución con vacíos de calidad, tabla, fuentes y unidades.
- Modo claro/oscuro, tamaño de texto de 100 a 200 %, contraste de interfaz y movimiento reducido. Se respeta la escala mayor de Android; estos ajustes duran la sesión.
- CSV autorizado, cuota del servidor y selector de guardado Android. No requiere permiso general de almacenamiento.

## Qué servicio consume

La API HTTPS de **https://gesti-n-sedimentos.jloteror.workers.dev**. La app no se conecta directamente a PostgreSQL ni incluye claves Supabase. Cloudflare valida las cuentas y permisos mediante Supabase. Los datos científicos todavía son de demostración; los productos reales siguen pendientes.

El token se mantiene en memoria. Al reiniciar se requiere ingresar nuevamente. La sesión web y la de Android son independientes. Las respuestas privadas no se guardan para uso sin conexión.

[Arquitectura y rutas](../docs/ARQUITECTURA.md) · [Contrato de integración](../docs/INTEGRACION_DATOS.md).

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
| `lib/export.dart`, `android/MainActivity.kt` | Guardado CSV mediante documentos Android |
| `test` | Datos, API simulada, geometría y componentes |
| `assets` | Muestra local de Amaní |

Las fuentes se generan durante la compilación desde `public/fonts/`, con su licencia SIL OFL; no se descargan al iniciar la aplicación.

La acción **Plataforma web y Android** conserva APK, lockfile y capturas durante 14 días. La APK usa firma de pruebas; para distribución institucional faltan una firma estable y pruebas de instalación/actualización en dispositivos. Si una prueba anterior tiene otra firma, es necesario desinstalarla antes de instalar esta.
