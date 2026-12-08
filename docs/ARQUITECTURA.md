# Arquitectura y servicios

Actualización: 6 de diciembre de 2026.

La web y Flutter son dos interfaces de la misma plataforma. Flutter se instala como APK y dibuja sus propias pantallas: no es una página web dentro de la app.

```mermaid
flowchart TB
  W[Web React] --> C[API Cloudflare Workers]
  M[Android Flutter] --> C
  C --> P[Catálogo público curado]
  C --> A[Supabase Auth y permisos]
  A --> D[PostgreSQL: perfiles, cuotas y auditoría]
  C --> R[Paquetes espaciales autorizados]
  O[Procesamiento de Óscar] -. Productos pendientes .-> R
```

## Qué consume Flutter

La APK incluye una muestra local de Amaní. Ese paquete permite abrir imagen, contorno y series sintéticas sin iniciar sesión y sin descargar datos privados. El mapa de OpenStreetMap necesita internet y puede desactivarse.

Al consultar en línea, Flutter usa **https://gesti-n-sedimentos.jloteror.workers.dev** como origen HTTPS. No necesita un servidor Flutter ni consulta directamente las tablas de Supabase.

| Solicitud | Uso | Autenticación |
| --- | --- | --- |
| `GET /api/public/v1/embalses` | Embalses publicados | No |
| `GET /api/public/v1/paquete?embalse=ID` | Muestra pública y metadatos | No |
| `POST /api/v1/login` | Obtener sesión del equipo | Correo y contraseña |
| `GET /api/v1/session` | Validar perfil activo y permisos | Bearer |
| `GET /api/v1/embalses` | Catálogo autorizado | Bearer |
| `GET /api/v1/series?embalse=ID&variable=VARIABLE` | Serie del embalse seleccionado | Bearer |
| Manifiesto, imagen y GeoJSON del catálogo | Productos del embalse seleccionado | Bearer en el espacio privado |
| `GET /api/v1/exportar?embalse=ID&variable=VARIABLE` | CSV autorizado, con cuota y auditoría | Bearer y permiso de exportación |

En la web, la sesión utiliza una cookie segura HttpOnly. En Android, el token se mantiene en memoria y se envía como `Authorization: Bearer …`. No se guarda la contraseña. El servidor comprueba el perfil y los permisos; el rol enviado por un cliente no concede acceso.

## Qué hace cada servicio

**Cloudflare** aloja la web, entrega la API y controla el acceso a los archivos. **Supabase** gestiona identidad, perfiles, cuotas y auditoría. Las credenciales administrativas solo están configuradas en el servidor.

**OpenStreetMap** aporta contexto cartográfico. No produce los indicadores ni el resultado científico. **Earth Search** es la fuente documentada de la imagen observada actual. La fuente de cada nuevo producto deberá acompañar sus metadatos.

**Python y el procesamiento de Óscar** generan los productos científicos fuera de la navegación de la app. Flutter no ejecuta ese procesamiento. No hay conexión activa con Google Cloud ni Google Earth Engine.

## Estado de los datos

La API actual sirve series sintéticas desde el registro de demostración y archivos empaquetados con el despliegue. Aunque el esquema de Supabase contempla observaciones, capas y almacenamiento privado, el lector científico definitivo todavía no está conectado a esas tablas ni al bucket. Recibir e importar los productos no basta: también debe cambiarse el adaptador del servidor y validarse la correspondencia por embalse, fecha y versión.

Los resultados privados recibidos se mantienen solo en memoria en Android; no existe caché privada para trabajar sin conexión. El catálogo público nunca devuelve el inventario privado ni sus archivos originales.

## Recepción y lectura de productos mensuales

```mermaid
flowchart TD
    A[Productos de procesamiento] --> B[Preparador Python]
    B --> C[Carga administrada]
    C --> D[Bucket privado]
    C --> E[Entregas y versiones]
    E --> F[API con permisos]
    D --> F
    F --> G[Web y Flutter]
```

El preparador valida formatos y genera vistas georreferenciadas ligeras; no ejecuta el modelo ni calibra índices. La recepción conserva borradores y requiere habilitación explícita para el equipo. La API consulta solo versiones activas y vuelve a verificar cuentas, embalses y cuotas. El catálogo de demostración público se mantiene independiente y no incorpora los productos privados automáticamente.

Los detalles de carga, validación y almacenamiento se describen en [recepción](RECEPCION_PRODUCTOS.md) y [API de productos](API_PRODUCTOS.md).
