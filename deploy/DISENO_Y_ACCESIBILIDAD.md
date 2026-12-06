# Diseño y accesibilidad del portal

La identidad usa azul oscuro, verde agua, tipografía del sistema y espacios amplios. No descarga fuentes ni imágenes externas para el inicio de sesión. La ilustración del acceso es decorativa y se identifica como un esquema, sin presentarla como un resultado científico. La web abre en modo oscuro y permite elegir modo claro. Solo se guarda esta preferencia en el dispositivo; las credenciales no se guardan en localStorage.

## Referencia y comprobaciones

WCAG 2.2, niveles A y AA, orienta el diseño. Una batería automatizada y pruebas de teclado ayudan a detectar problemas; no constituyen una certificación completa.

| Aspecto | Implementación y comprobación |
| --- | --- |
| Contraste | Paletas independientes para claro y oscuro; contraste de texto comprobado con axe-core. El contenido cartográfico conserva sus colores. |
| Teclado y foco | Salto al contenido, botones nativos, foco visible, foco del título al navegar y foco del error al fallar el ingreso. Leaflet permite desplazar el mapa con flechas; botones de zoom y centrado tienen nombres accesibles. |
| Formularios | Etiquetas visibles, autocomplete, pegado permitido, mostrar/ocultar contraseña, indicación de campo inválido y mensajes de estado. Sin pruebas cognitivas ni bloqueo del gestor de contraseñas. |
| Reflujo y táctil | Pantallas de 320, 390, 768 y 1366 píxeles; controles de ingreso de al menos 44 píxeles. Tabla y gráfica conservan un desplazamiento propio. |
| Movimiento y alto contraste | Respeto de prefers-reduced-motion y reglas para forced-colors. No hay animaciones necesarias para operar. |
| Gráficas y calidad | Tabla equivalente a la serie; calidad y vacíos expresados con texto. Datos sintéticos rotulados; sin asignar unidades de concentración a indicadores sin calibrar. |
| Estado del acceso | Carga anunciada, error de autorización, error de red y espera limitada a 20 segundos con posibilidad de volver a intentar. |
| Privacidad | Se mantienen las sesiones y permisos del servidor, las exportaciones autorizadas, el cifrado de secretos y keep_vars en los despliegues. |

La integración continua genera capturas de los temas y tamaños, y un informe de axe-core con violaciones detectadas y resultados que requieren revisión manual. Las solicitudes de ingreso y del proveedor de mapa se simulan dentro de las pruebas; no se usan contraseñas reales ni servidores de teselas comunitarios para las pruebas automatizadas.

La primera revisión del rediseño comprobó diez vistas y estados, sin violaciones detectadas automáticamente. La herramienta no pudo resolver algunos contrastes sobre degradados, texto SVG y controles superpuestos al mapa. Las combinaciones de la paleta pasan además un cálculo de contraste independiente. Los enlaces de atribución cartográfica están subrayados para distinguirlos sin depender solo del color. Estos resultados no sustituyen la revisión con personas y tecnologías de apoyo.

## Validación que debe continuar

Revisar con usuarios, lector de pantalla (NVDA/TalkBack), aumento de texto y zoom del navegador, alto contraste del sistema y un teléfono físico. Validar las leyendas, escala de colores y alternativas textuales de las futuras capas científicas. Los resultados que axe marca como incompletos requieren revisión humana.

La recuperación automática de contraseñas y la administración de usuarios desde la interfaz siguen fuera de este cambio; la ayuda del acceso remite a la administración del proyecto. Flutter conserva por ahora su diseño anterior y requiere una revisión de accesibilidad propia; este cambio cubre el portal web adaptable.

Referencia: https://www.w3.org/WAI/WCAG22/quickref/
