# Guion de exposición de J2

Duración orientativa de 4 a 5 minutos. Exposición prevista en el plan para el 3 de diciembre, sujeta a confirmación con la tutora.

## Inicio durante 40 segundos

Mi avance corresponde a J2, diseño funcional y adaptación de datos geoespaciales. Preparé una consulta de Amaní que permite mostrar una imagen georreferenciada, un contorno y una serie temporal. También dejé separado el lector de datos de las pantallas para poder conectar después los resultados del modelo.

## Visor durante 70 segundos

Mostrar Visor geográfico. Esta es una escena real de Sentinel-2 adquirida el 6 de agosto de 2021. La fecha y la procedencia aparecen en la pantalla. El contorno se derivó con un índice de agua y está identificado como provisional. Elegir septiembre y noviembre para comprobar que la imagen, el contorno, las descargas y los metadatos cambian con la adquisición. Filtrar por nubosidad y volver a agosto. Alternar el contorno, cambiar la opacidad y centrar el mapa. El área mostrada pertenece a la máscara de esta fecha y todavía requiere revisión científica.

## Serie durante 60 segundos

Abrir Evolución temporal. Esta serie contiene valores ficticios adimensionales para probar la lectura y la gráfica mientras se define la variable del modelo. Seleccionar mayo. Aquí hay un valor ausente, por eso se ve Sin dato y la línea se interrumpe. Cambiar el periodo a los últimos tres registros. La imagen conserva su fecha de adquisición y no cambia por seleccionar un mes de esta serie de ejemplo.

## Diseño durante 60 segundos

Abrir Datos y diseño. El procesamiento genera un paquete con imagen, geometría, serie y metadatos. El lector valida ese paquete y lo entrega a la interfaz. La propuesta contempla web y móvil con formatos comunes. El candidato para el cliente móvil es Flutter con MapLibre, incluyendo compatibilidad futura con iOS. En esta etapa se demuestra la lectura en navegador y una maqueta adaptable al celular.

## Cierre durante 40 segundos

La demostración y el código permiten revisar los tres componentes exigidos por J2. Los archivos conservan fechas, unidades, procedencia y versión del paquete. Queda por acordar qué variable entregará el modelo, en qué unidad y si llegará como campo espacial, serie o ambos. Con esa definición se ajusta el adaptador para avanzar a la primera versión funcional de J3.

## Pregunta al investigador

¿Qué variable entregará el modelo, en qué unidades y con qué representación espacial o temporal? ¿Cómo identificaremos sus fechas, escenarios, valores ausentes, calidad, cobertura y versión?
