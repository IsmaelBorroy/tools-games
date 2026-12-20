# Introducción
Esta carpeta contiene exclusivamente los archivos CSS encargados de la implementación visual de las páginas estáticas del proyecto (alojadas en `pages`). Cada archivo corresponde a un único HTML específico, a excepción de la hoja de estilos global que se comparte en todo el sitio.

# Aspectos visuales

* **Estilo general**: Minimalista y con carácter, de inspiración japonesa (papel, tinta y sello bermellón), alejado de lo tecnológico. Alto contraste entre negro y rojo sobre fondos crema; patrón *seigaiha* (olas) muy tenue de fondo.
* **Paleta de colores**: Inspirada en el koi **Taishō Sanke** (cuerpo blanco con manchas rojas y negras). Todas las variables se definen en `global.css`:

| Variable | Color | Uso |
|---|---|---|
| `--papel` / `--papel-2` / `--blanco` | `#f6f0e6` / `#efe6d8` / `#fffdf9` | Fondos y tarjetas |
| `--borde` | `#e2d5c2` | Bordes suaves y campos |
| `--rojo` / `--rojo-oscuro` / `--rojo-claro` / `--rojo-suave` | `#c62d24` / `#9b1c17` / `#e0574b` / `#f6dcd6` | Acción principal, acentos, títulos destacados |
| `--sumi` / `--sumi-2` / `--sumi-suave` | `#1b1918` / `#2e2a27` / `#5e5752` | Texto, bordes fuertes, pie de página, estados seleccionados |
| `--dorado` / `--dorado-suave` | `#b48a4a` / `#efe3cc` | Acento secundario (descansos, aciertos) |

* **Tipografía**:
  * **Shippori Mincho** (serif de estilo japonés, peso 800) para títulos y nombres destacados.
  * **Zen Kaku Gothic New** para textos, botones y formularios.
* **Componentes base** (en `global.css`):
  * Franja bermellón en el borde superior de la página y pie de página en negro.
  * Títulos en negro con una pincelada roja debajo.
  * Tarjetas blancas con borde superior negro.
  * Botones: `.btn` (rojo), `.btn-secundario` (contorno negro), `.btn-sumi` (negro), `.btn-dorado` (dorado).
  * Opciones seleccionadas y chips de jugadores en negro con texto crema.* **Diseño adaptable (celular primero)**: el sitio se usa sobre todo desde el celular, así que cada página debe verse bien desde 320 px de ancho.
  * Punto de corte principal: `max-width: 600px` (celular). En `index.css` hay uno extra de `360px` para celulares muy angostos.
  * En la página principal, las dos opciones son cuadradas en computadora y en el celular pasan a ser filas apiladas (ícono a la izquierda, nombre y descripción a la derecha y una flecha ➜).
  * En el celular, un campo y su botón (por ejemplo, "Nombre del jugador" + "Agregar") siempre quedan en la misma línea.
  * Los efectos al pasar el mouse solo se aplican en dispositivos con mouse (`@media (hover: hover)`); en pantallas táctiles se usa un leve achique al tocar.
  * Los botones y enlaces usan `touch-action: manipulation` para evitar el zoom por doble toque.
  * Todas las páginas incluyen `<meta name="theme-color" content="#c62d24">` para teñir la barra del navegador en el celular.
