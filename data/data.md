# Introducción
Esta carpeta contiene exclusivamente los archivos JSON que representan la información requerida para cada herramienta o juego correspondiente.

# Imágenes
Las imágenes no se almacenan en esta carpeta: se referencian desde los JSON mediante enlaces (URL absolutas, p. ej. `https://...`). Cada elemento que admite imagen sigue la misma lógica:

* **`imagen`**: enlace a la imagen. Si está vacío o el enlace falla, se usa el respaldo.
* **`icono`** / **`emoji`**: emoji de respaldo que se muestra cuando no hay imagen disponible.

Esta lógica se aplica en:

* **`catalogo.json`**: íconos de los botones de las listas de herramientas y juegos (`imagen` + `icono`).
* **`adivina_foto.json`**: imágenes de cada elemento a adivinar (`imagen` + `emoji`).

# Reglas por archivo

* **`impostor.json`**: cada palabra lleva una `pista` para el impostor. La pista debe ser una **asociación indirecta** que encaje con varias palabras de la misma categoría, nunca una definición ni el uso directo del objeto, para que el impostor no pueda deducir la palabra.
  * ✅ Escoba → *Rincón* · Perro → *Cola* · Dentista → *Miedo*
  * ❌ Escoba → *Barrer* · Canguro → *Bolsillo* · Bombero → *Manguera*
* **`ruleta.json`**: solo define los `colores` de los sectores y los `emojisSugeridos`. La ruleta **empieza vacía**: las opciones las agrega cada usuario y se guardan en su navegador.
