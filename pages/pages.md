# Introducción
Esta carpeta contiene exclusivamente los archivos HTML que representan cada una de las páginas de un sitio web estático. Cada archivo corresponde a una vista o sección independiente del proyecto y puede abrirse o servirse directamente.

# Distribución de las páginas

* **`index.html`** *(ubicado en la raíz)*: Contiene el título principal del proyecto, dos cuadros, por dedbajo del titulo, uno al lado del otro para acceder a las secciones de **herramientas** y **juegos**, y un pie de página con el nombre del autor y el año actual.
* **`page_lista_herramientas.html`**: Cuadrícula (grid) de botones cuadrados, cada uno con un ícono o imagen representativa (alojada en `data`) para ingresar a cada herramienta.
* **`page_lista_juegos.html`**: Mismo formato de cuadrícula que la lista de herramientas, adaptado para acceder a los juegos.

Las listas pueden ser el mismo html pero con una logica en javascript para su reutilizacion.

* **`page_pomodoro.html`**: Contador central de gran tamaño, con los botones de presets de tiempo alineados horizontalmente debajo. Más abajo, los campos y el botón para configurar un tiempo personalizado, además de un apartado para ingresar un enlace de YouTube y reproducir música.
* **`page_impostor.html` y resto de juegos**: Vistas individuales que siguen las definiciones y dinámicas especificadas en el `README.md`.