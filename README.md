# Introducción
Este proyecto trata sobre la implementación de una página estatica, con archivos html, css y js. Esta página estará alojada en un github pages.

# Sobre el proyecto
La idea del mismo, es implementar un sitio web donde poder implementar diversas herramientas y juegos que ayudan en mi vida diaria. 

La página inicial constara de dos opciónes, por un lado la de herramientas y por otro de juegos.

1. **Herramientas** : Todas aquellas aplicaciónes y utilidades que puedan ayudar en mi vida estudiantil y laboral. Dentro de ellas, se ha pensado en implementar un método pomodoro.
2. **Juegos** : Implementaciónes interactivas para jugar en familia, de los cuales se ha planteado recrear :  El impostor, tutifruti, ruleta, adivina la imagen, palabra cronomentrada.

# Indigando
### Herramientas
**Pomodoro**: Implementación del método Pomodoro con un temporizador y botón de inicio, que incluye:

1. **Música de fondo**: Enlace de YouTube (solo reproducción de audio, sin video).
2. **Presets de tiempo**: Opciones rápidas predefinidas (`25/5`, `30/5`, `45/15`, `50/10`).
3. **Tiempos personalizados**: Configuración manual de los intervalos de estudio y descanso.

### Juegos
**El impostor**: A un grupo de jugadores registrados por nombre se les asigna el rol de **civil** o **impostor**. Los civiles reciben una palabra clave y, por turnos, cada participante dice una pista relacionada con ella. El impostor debe intentar adivinar la palabra para pasar desapercibido y evitar ser descubierto.

**Configuración de partida (El impostor)**:

1. **Jugadores**: Registrar los nombres de todos los integrantes al inicio.
2. **Cantidad de impostores**: Definir cuántos impostores participarán.
3. **Modo de juego / Temática**:
* **Con temática**: Elegir una categoría cargada desde un JSON con sus palabras asociadas.
* **Sin temática**: Palabras libres, sin categoría fija.
* **Modo "familia"**: Lista privada de palabras internas o códigos que solo el grupo conoce.
4. **Pista para el impostor**: Activar o desactivar una palabra pista de apoyo para el impostor. La pista es una asociación indirecta (no una definición), para que no pueda adivinar la palabra con ella.

**Desarrollo de la partida (El impostor)**:

1. **Reparto**: El celular pasa de mano en mano. Cada jugador ve su rol solo mientras mantiene presionado un botón, y luego pulsa **Siguiente** para pasarlo al próximo.
2. **Votación**: Al terminar la ronda de pistas se vota a quien se cree que es el impostor y la página indica si lo era o no. Máximo **2 intentos** fallidos.

**Tutti frutti**: Juego de palabras en el que los participantes deben completar distintas categorías con términos que comiencen por una misma letra dentro de un tiempo límite, sumando puntos por respuestas válidas y originales.

1. **Jugadores**: Listar cada integrante escribiendo su nombre. Se puede saltear y no escribir ninguno.
2. **Cantidad de categorías**: Elegir cuántas categorías tendrá la ronda.
3. **Puntuación por ronda**: Al iniciar y sortearse una letra, habilitar un apartado para registrar los puntos obtenidos por cada integrante (sin necesidad de anotar las palabras). En caso de haber salteado la lista de jugadores, no se mostrara esta opcion.
4. **Letra aleatoria**: Botón para sortear al azar la letra inicial de la partida.

**La Ruleta**: Rueda giratoria dividida en secciones con emojis. La ruleta comienza vacía: al inicio se arma una lista de palabras (o nombres) junto con un emoji que las represente, se hace girar la ruleta y, al detenerse, muestra el emoji ganador y su nombre.

1. **Lista editable**: Agregar o quitar palabras/integrantes y su emoji correspondiente en cualquier momento.
2. **Controles de giro**: Botón para girar la ruleta y otro para repetir el sorteo.

**Adivina la foto**: Juego de deducción donde se elige una temática y se pulsa comenzar para mostrar una imagen aleatoria (celebridades, lugares, comidas, etc.). Un jugador no debe ver la pantalla mientras el resto sí; esa persona hace preguntas hasta adivinar qué es.

**Pasa palabra**: Juego por turnos donde se elige una temática y cada jugador debe decir una palabra que comience con la letra correspondiente antes de que se agote el tiempo; el último en pie gana.

1. **Categoría**: Apartado para elegir la temática de la partida.
2. **Palabra al azar**: Botón para sortear una palabra o letra inicial.
3. **Cronómetro**: Indicador del tiempo restante antes de perder el turno.

# Estructuración

El proyecto se organiza en 4 carpetas principales, cada una con un archivo Markdown (`.md`) introductorio para facilitar la comprensión de su propósito:

1. **behaviour**: Toda la lógica e implementación técnica en JavaScript.
2. **data**: Información estática y recursos almacenados en formato JSON.
4. **pages**: Páginas HTML secundarias del proyecto.
5. **visual**: Estilos y diseño visual en CSS.

En la raíz se encuentra `index.html`, la página principal desde donde se accede a las opciones de **herramientas** y **juegos**.