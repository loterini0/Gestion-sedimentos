# Validación del primer incremento

Fecha: 3 de diciembre de 2026. Datos científicos de Óscar: todavía no recibidos.

## Web y API

- 31 pruebas locales aprobadas: contrato, fechas imposibles, unidades, dominios, duplicados, CSV y vacíos, igualdad de la muestra web/Flutter, permisos, sesión, cuotas y redacción de valores no utilizables.
- TypeScript y compilación web aprobados.
- En navegador: mapa RGB/contorno alineados con la base, selección de mes, desactivación del contorno, cambio de variable y descarga deshabilitada sin permisos. Los meses de calidad parcial/no válida muestran ausencia de valor.
- Despliegue privado confirmado. La URL de producción exige iniciar sesión mediante la frontera privada de ChatGPT. Las cuentas internas de Supabase siguen sin configurar.
- Empaquetado de la API portable de Cloudflare aprobado en dry-run. No está desplegada ni tiene claves configuradas.
- Migración SQL preparada, pendiente de aplicar y probar contra un proyecto Supabase real. Las comprobaciones de autorización usan adaptadores simulados; no sustituyen las pruebas reales de base, usuarios y cuotas.

## Android

- Flutter 3.50.1: análisis sin errores ni advertencias bloqueantes; cuatro avisos informativos de APIs deprecadas.
- Cinco pruebas Flutter aprobadas: contrato/unidades/calidad y navegación de la interfaz con tamaño de teléfono de 390 × 844.
- APK optimizada ARM64 compilada correctamente en GitHub Actions: https://github.com/loterini0/Gesti-n-sedimentos/actions/runs/47156334349
- Compilación del cliente: commit b145d38651a2d34c4c3cb1ff11455076658ad6ce. Los cambios posteriores de CSV y API portable no modifican el código Flutter ni su muestra.
- APK: 18.870.520 bytes, SHA-256 `84ac2f8183a9844cd0761c23f23648a23e6b444576695a60581d542be3e31059`.
- ZIP/APK comprobados por CRC; manifiesto presente, biblioteca Flutter ARM64 presente y muestra incorporada idéntica a la de la web.
- Es una aplicación de demostración con firma de pruebas, sin cuenta preincluida ni claves administrativas. No es la APK con firma de producción.
- Instalación, interacción y mediciones en teléfono físico: pendientes. Las pruebas de widgets y compilación no equivalen a esa validación.

## Dependencias que siguen abiertas

Proyecto Supabase y cuentas; origen HTTPS de la API para Android; productos de Óscar, leyenda y visualización espacial NDTI; versiones de datos reales; capas remotas y exportaciones móviles; firma de producción y aceptación en dispositivo.
