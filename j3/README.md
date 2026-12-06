> Referencia de una etapa anterior. Para el estado y operación actuales consulte [la documentación vigente](../docs/README.md) y [el despliegue Cloudflare](../deploy/cloudflare/README.md). La base existente no debe reinicializarse.

# Plataforma web y Android: primer incremento

La web de desarrollo está en `/plataforma`; el visor J2 sigue en `/`.

## Implementado

- Vista React de mapa, cinco indicadores y cinco series seleccionables.
- Contrato común de diez campos, validación de dominios, fechas, unidades y duplicados; importador CSV/JSON.
- API `/api/v1` con controles de lectura, autorización de exportaciones y cuota distribuida preparada para Supabase.
- Roles consulta, investigador y administrador; concesiones por embalse. No se acepta el rol enviado por el cliente.
- Cliente Flutter con mapa, controles de RGB/contorno, indicadores, series con vacíos y procedencia. Sin WebView.
- Muestra compartida de 20 registros sintéticos, cuatro meses y cinco variables.
- Preparación de compilación y pruebas Android en GitHub Actions.

Los registros parciales o no válidos conservan fecha, cobertura y calidad, pero su valor se oculta en la presentación y la API. La palabra `valido` de la muestra describe un caso ficticio de prueba, no una aprobación científica.

## Configurar acceso

La configuración NO está activa por defecto. Las rutas privadas devuelven 503 hasta completar estos pasos. `/api/v1/status` solo informa disponibilidad y modo de demostración.

1. En una cuenta Supabase autorizada, aplicar una vez `supabase/001_access.sql`. Revisar previamente si ya existen objetos con esos nombres; no repetir la migración a ciegas.
2. Desactivar el registro abierto en Auth. Crear/invitar las cuentas desde el panel y activar los perfiles de forma administrativa. No hay autoasignación de roles ni panel de gestión de usuarios todavía.
3. Por cada cuenta, insertar en `platform_profiles` su UUID, rol, estado activo, permiso de exportación y lista de embalses. Una lista vacía no concede acceso, ni siquiera a administradores.
4. Configurar, solo en el servidor, `SUPABASE_URL`, `SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY`. No incluir valores en Git ni en Flutter. La clave administrativa se usa para leer perfiles y cuotas después de verificar el token con Supabase Auth.
5. Configurar correo de invitación/recuperación y probar con cuentas reales. Esto no se considera verificado por las pruebas con adaptadores de simulación.

El sitio actual conserva su frontera privada de ChatGPT. Para que la APK conecte, desplegar la API en un origen autorizado accesible desde Android o configurar una integración soportada; nunca incluir un bypass de Sites en la aplicación. Cambiar el alojamiento no debe convertir los productos científicos en archivos públicos.

La entrada portable está en `worker/index.ts`, con configuración en `worker/wrangler.jsonc`. Se comprobó su empaquetado con `wrangler deploy --dry-run`; no está desplegada. Reutiliza los mismos permisos y las cuotas en Supabase. Primero se requiere una cuenta Cloudflare autorizada y configurar sus tres secretos de servidor. La ruta de capas de esta primera API portable identifica RGB/contorno como recursos locales de la demostración, sin anunciar URLs remotas inexistentes. Web y Android consultarán las mismas cuentas y datos; los contadores de cuotas se comparten en la base.

La migración reserva `sedimentos-originales` como bucket privado sin políticas de lectura del cliente. Los originales científicos aún no se importan ni sirven. Los recursos estáticos actuales son únicamente los ejemplos y productos provisionales ya usados en J2; la API nueva no convierte los enlaces antiguos en un sistema completo de exportación por roles.

## Rutas de API

| Método/ruta | Función |
| --- | --- |
| GET `/api/v1/status` | Estado de configuración, sin datos privados |
| POST `/api/v1/login` | Verifica contraseña y perfil; cookie HttpOnly en web y token para Android |
| POST `/api/v1/logout` | Elimina la cookie web; los clientes descartan su token |
| GET `/api/v1/session` | Perfil autorizado del usuario |
| GET `/api/v1/embalses` | Embalses permitidos |
| GET `/api/v1/series?embalse=amani&variable=ndti_mediana` | Serie con valores utilizables y vacíos por calidad |
| GET `/api/v1/capas?embalse=amani` | Metadatos de RGB y disponibilidad de capas |
| GET `/api/v1/exportar?embalse=amani&variable=ndti_mediana` | CSV autorizado y auditado |

Las series admiten `desde` y `hasta` en YYYY-MM-DD. Todas las respuestas privadas usan `Cache-Control: private, no-store`. No se habilita CORS abierto. Las cuotas iniciales son 60 consultas/minuto por usuario y 5 exportaciones/día; deben calibrarse con uso real. El contador reside en PostgreSQL, no en memoria de una instancia. Supabase mantiene también sus propias restricciones de Auth.

Cerrar sesión descarta el acceso local; un token copiado podría seguir vigente hasta su expiración. Desactivar el perfil bloquea las nuevas consultas porque el servidor verifica el perfil en cada petición. El cliente Android conserva el token solo en memoria. La APK de demostración no tiene claves ni sesiones preincluidas.

## Validar e importar

```bash
node --experimental-strip-types --test scripts/test-platform.mts
node node_modules/typescript/bin/tsc --noEmit
node --experimental-strip-types scripts/import-platform.mts muestra.csv salida-validada.json
python3 mobile/build.py
```

CSV UTF-8, delimitado por comas, con cabecera `embalse,fecha,variable,valor,unidad,tipo_dato,fuente,calidad,cobertura_pct,version`. Admite campos entre comillas y valores ausentes vacíos. JSON: lista de registros. Unidades canónicas: `km²`, `%`, `adimensional`. El importador no sobrescribe salidas ni publica automáticamente; valida estructura, no radiometría, calibración ni calidad científica.

## Pendiente antes de la entrega

- Recibir y validar la muestra de Óscar; integrar polígonos/rásteres por fecha, leyenda NDTI y series reales.
- Configurar y probar cuentas, permisos, cuotas y almacenamiento en el servicio elegido. Aplicar la migración a una base real.
- Construir el flujo administrativo de publicación o documentar una carga controlada; agregar recuperación de acceso y mantenimiento de cuentas.
- Reemplazar los datos incorporados en la API por un repositorio de versiones validadas. Actualmente la API devuelve únicamente la muestra demo.
- Conectar el mapa Android a las capas remotas y completar exportación móvil.
- Validar compilación Android, instalación y funcionamiento en teléfono físico. Crear y custodiar la firma de producción antes de generar la APK final.
- Medir carga, transferencia y cuotas con datos reales. No se garantiza costo cero para cualquier volumen.

NDTI y B04/B03 son indicadores relativos sin calibrar. No se muestran como mg/L, NTU, masa ni volumen de sedimentos. La capa NDTI pendiente se identifica como ausente; no se genera una imagen científica ficticia.
