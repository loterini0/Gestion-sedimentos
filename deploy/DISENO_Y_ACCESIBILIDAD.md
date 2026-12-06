# Interfaz cartográfica e institucional

La plataforma adopta una interfaz de trabajo compacta para consultar Amaní. No se cambian las observaciones, unidades, filtros de calidad, exportación CSV ni procesamiento espacial.

## Sistema visual

- Modo claro por defecto: fondo #FAFAFA, superficie #FFFFFF, bordes #E2E8F0, texto #0F172A y secundario #475569. Acciones primarias #1B4332 y controles secundarios #334155.
- Modo oscuro separado, con contraste calculado. Se respeta la preferencia guardada por el usuario; no se borran sus preferencias para imponer un tema.
- Sin degradados, sombras difuminadas ni contenedores con radios mayores de 4 px en el portal. Los puntos de calidad son círculos de 5 px, acompañados de texto.
- IBM Plex Sans para interfaz; IBM Plex Mono y cifras tabulares para valores, unidades, fechas, versiones, coordenadas y calidad. Fuentes originales de IBM con licencia SIL OFL 1.1 en public/fonts; no se consultan servidores tipográficos externos.

## Distribución

La barra lateral fija reúne identidad, navegación y cuenta; en pantallas pequeñas pasa a una cabecera compacta con acceso desplegable a cuenta y apariencia. La barra de herramientas reúne localización, embalse, mes y fuente. Una cinta técnica de una línea identifica la demostración y permite desplazamiento horizontal con teclado en pantallas estrechas.

Los cinco KPI forman una sola franja dividida por líneas verticales. El visor ocupa al menos el 65 % de la altura del viewport. Capas, opacidad y centrado están en un panel de borde nítido sobre el mapa. Zoom y coordenadas mantienen los mismos manejadores de Leaflet; los controles de presentación se reubican sin modificar cálculos ni geometrías.

La gráfica conserva los vacíos sin interpolar registros parciales o no válidos. La tabla tiene cuatro columnas (mes, valor, unidad y calidad), números a la derecha y calidad con punto y texto. Se retira el tipo repetido por fila, ya identificado por el aviso de demostración. La estructura del CSV sigue intacta.

Datos y acceso usa dos columnas editoriales con divisores; el pie institucional se mantiene en una línea desplazable cuando es necesario. El inicio de sesión adopta la misma tipografía, paleta y bordes, conservando verificación, mensajes, mostrar contraseña y límite de espera.

## Accesibilidad y privacidad

WCAG 2.2 A/AA orienta las pruebas de contraste, teclado, etiquetas, foco, reflujo y mensajes. CI utiliza axe-core y capturas a 320, 390, 768 y 1366 px. Revisa ambos temas, carga de fuentes, jerarquía, altura del mapa, controles, vacíos de calidad y permisos. Las credenciales y solicitudes cartográficas se simulan en las pruebas de navegador.

Las fuentes y su licencia son los únicos recursos adicionales permitidos antes de iniciar sesión, mediante una lista exacta de cuatro rutas. Mapas, datos, código del portal, originales y exportaciones siguen sujetos al control de acceso del servidor. No se modifica la configuración de secretos ni keep_vars.

Las pruebas automáticas no certifican cumplimiento completo. Continúa la revisión con NVDA/TalkBack, alto contraste del sistema, zoom y usuarios en dispositivos físicos, además de las leyendas de futuras capas científicas. Flutter conserva su diseño anterior y requiere su propia adaptación.

Referencias: https://www.w3.org/WAI/WCAG22/quickref/ y https://github.com/IBM/plex

## Panel de lectura e inicio de sesión

El botón «Accesibilidad» abre un panel lateral modal nativo. Incluye tamaño de texto de 100 % a 200 % en pasos de 10, tema claro/oscuro, mayor contraste de la interfaz, espaciado cómodo, subrayado de enlaces y reducción de movimiento. Las preferencias se conservan localmente en este navegador; no se guardan identidad, contraseñas ni observaciones. Restablecer devuelve los ajustes de lectura a sus valores iniciales y conserva el tema.

El panel admite Tab, Mayús + Tab y Esc; al cerrarse devuelve el foco al botón que lo abrió. La reducción de movimiento del sistema se respeta también sin activar el control. El contraste actúa sobre los controles y textos: nunca invierte ni recolorea la imagen satelital o las capas científicas. No sustituye las etiquetas, contraste, semántica, teclado y reflujo de la interfaz base.

El acceso utiliza una composición editorial con localización de Amaní y tres descripciones funcionales acompañadas de iconos. No muestra imágenes, geometrías o resultados privados antes de autenticar. En móvil se simplifica para priorizar el formulario. Incluye mostrar/ocultar contraseña, aviso de Bloq Mayús, aviso de desconexión, ayuda desplegable y mensajes de validación y espera. No se agrega registro abierto. La recuperación real se describe más adelante; la ayuda permite contactar a la administración cuando el servicio de correo no está disponible.

Las pruebas de navegador revisan persistencia del panel entre acceso y visor, aislamiento del foco, cierre con Esc, tamaño al 200 %, ambos temas, reflujo a 320 px, desconexión y errores de acceso. Se conservan capturas y resultados de axe como evidencia. La comprobación con lector de pantalla y dispositivos físicos sigue pendiente.

## Consulta científica y contexto temporal

La disponibilidad mensual se calcula desde las observaciones recibidas: solo cuenta variables válidas y con valor. La selección conserva los registros parciales o no válidos como vacíos. El mes consultado se muestra junto a un aviso explícito de que la imagen observada permanece en agosto de 2021; no se generan imágenes mensuales ficticias.

La ficha técnica lee fecha, escena, bandas, resolución original, nubosidad de escena, sistemas de referencia, método del contorno y versión desde el manifiesto espacial. La serie muestra su propia fuente, versión, tipo, calidad y cobertura. No se presenta la nubosidad de la escena como cobertura válida del embalse. Número de escenas del compuesto y versión del modelo quedan pendientes, porque no se han recibido esos productos.

Una guía explica cada indicador, unidad y limitación. La capa NDTI aparece pendiente y deshabilitada hasta recibir el ráster y la leyenda científica. Los controles de capas se pliegan inicialmente en celular. Accesibilidad está en la cabecera y no flota sobre textos ni controles.

Los enlaces de consulta conservan sección, variable y mes mediante parámetros permitidos. No contienen credenciales, tokens ni observaciones y no conceden permisos; las páginas y activos siguen pasando por el control de acceso. No guardan todavía el encuadre del mapa.

## Recuperación de contraseña

El acceso admite solicitar un enlace con correo, límite distribuido por IP/correo, validación y mensajes de error. Usa Supabase Auth y una URL de retorno exacta al acceso de Cloudflare. No registra cuentas nuevas. La pantalla de recuperación elimina los tokens del fragmento inmediatamente y los conserva solo en memoria hasta completar el cambio. La API valida el token y la membresía activa del proyecto antes de actualizar la contraseña, registra el intento y elimina la cookie del portal al completar; después se requiere iniciar sesión de nuevo.

El formulario exige confirmación y entre 12 y 128 caracteres. Los tests usan cuentas y tokens sintéticos; no envían correos reales ni cambian contraseñas de usuarios. La configuración inicial del proyecto no tenía SMTP propio y su Site URL apuntaba a localhost. La Site URL se corrigió y Supabase confirmó el guardado del acceso de Cloudflare el 6 de diciembre de 2026; el servicio de correo predeterminado tiene restricciones y no garantiza entrega a todo el equipo. Para envío general se necesita un remitente SMTP del proyecto. La app muestra el error del servicio de forma segura y no afirma que un correo fue entregado.

Pendientes de datos: productos mensuales de Óscar, comparador entre fechas y leyenda NDTI. La consola de administración de cuentas/publicación es una función posterior; estas mejoras no cambian los perfiles ni permisos existentes.

## Entrada pública y plataforma para varios embalses

El 6 de diciembre de 2026 se cambia la entrada a petición del usuario: la portada y el catálogo/muestras públicas pueden abrirse sin cuenta. El espacio del equipo, sus API, archivos originales y exportaciones conservan la autenticación y los permisos. Esta autorización se limita a las muestras seleccionadas y no publica automáticamente productos científicos futuros.

La raíz presenta el proyecto de gestión de sedimentos en embalses. La fotografía de Amaní es un caso de demostración identificado, no la identidad ni el límite de la plataforma. El catálogo /explorar permite buscar por nombre/región y seleccionar por lista o mapa. /explorar?embalse=ID carga la muestra del embalse elegido. Un ID no publicado devuelve una página 404 sin sustituirlo por Amaní. Actualmente existe una sola muestra publicada, Amaní; no se inventan ubicaciones ni productos de otros embalses.

Cada entrada en lib/platform/reservoir-catalog.ts reúne ID, nombre, región, centro, imagen/fecha/fuente, geometría, manifiesto y observaciones. El build copia únicamente las muestras seleccionadas y la librería Leaflet con licencia. Una lista exacta de rutas permite servirlas públicamente. Los directorios del portal, manifiestos privados y originales no se hacen públicos. Las observaciones de la muestra son sintéticas y sus valores parciales/no válidos se publican como nulos. El catálogo público serializa solo datos descriptivos y enlaces, no rutas internas ni identidades del equipo.

El visor público no consulta las API privadas ni consume sus cuotas de base de datos. La portada no carga Leaflet; el catálogo y las muestras lo cargan al abrirse. La fotografía, el contorno y la fecha observada se distinguen de las series ficticias. El mapa del catálogo usa teselas de referencia con Referer de origen real; si fallan, se retiran y la lista continúa funcionando. Las pruebas de navegador simulan las teselas y nunca descargan masivamente del proveedor.

El espacio del equipo obtiene sus opciones desde /api/v1/embalses, filtradas por permisos. Seleccionar un embalse carga sus propias series y manifiesto, cancela solicitudes anteriores, reinicia el mapa y rechaza paquetes/series con un ID diferente. Los enlaces guardan también el ID del embalse. Los archivos privados nuevos se organizan bajo /reservoirs/:id/; los archivos heredados de /j2-data/ pertenecen explícitamente a Amaní y siguen restringidos a sus usuarios autorizados, incluso en rutas codificadas. La recuperación de contraseña valida membresía activa con al menos un embalse asignado, sin exigir que sea Amaní.

Para incorporar otro embalse se necesita su paquete identificado, metadatos y datos validados, además de la configuración de permisos. Las muestras públicas requieren selección explícita. La interfaz no crea una segunda colección ficticia para aparentar cobertura. El segundo embalse utilizado en CI existe únicamente como fixture de pruebas para comprobar selección e impedir mezclar productos.
