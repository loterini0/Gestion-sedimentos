# Cliente Android

Flutter, separado de la web React. Ambos usan el contrato de diez campos y las cinco variables acordadas con Óscar.

La muestra incluye 20 registros ficticios, la imagen RGB observada de Amaní de agosto de 2021 y el contorno provisional de J2. La capa espacial NDTI sigue pendiente. El mapa de referencia en línea es opcional; los recursos de demostración están incluidos en la aplicación.

## Compilar

Instale Flutter estable compatible con `pubspec.yaml`, Android SDK y Java. Luego, desde la raíz:

```bash
python3 mobile/build.py
```

El script genera el proyecto Android en un directorio temporal, ejecuta análisis y pruebas y crea `mobile/build/gestion-sedimentos-demo.apk`. Es una APK optimizada para teléfonos **Android ARM64**, firmada con una **clave de pruebas** del proyecto generado. No es la versión con firma de producción. No hace falta generar manualmente el proyecto de Android. Se conserva `pubspec.lock` para fijar las dependencias de la compilación verificada.

Para ejecutar solamente análisis y pruebas: `python3 mobile/build.py --test-only`.

La acción `Plataforma web y Android` hace las mismas comprobaciones y conserva la APK como artefacto privado durante 14 días. La existencia del workflow no certifica que la compilación haya terminado: revise su resultado.

## Conectar al servicio real

```bash
python3 mobile/build.py --api-base-url https://ORIGEN-API-AUTORIZADO
```

Configure primero las cuentas y la API siguiendo `j3/README.md`. El origen tiene que ser accesible desde Android con la autenticación de la aplicación; el inicio de sesión de ChatGPT del prototipo privado no sustituye ese acceso. No incluya tokens de servicio ni claves administrativas en la APK.

La sesión se conserva en memoria y requiere iniciar sesión nuevamente al cerrar la aplicación. El acceso conectado consulta las series con el mismo control de permisos del servidor. El mapa de esta primera versión sigue usando la imagen y el contorno incluidos. La descarga móvil de archivos y la firma de producción están pendientes.
