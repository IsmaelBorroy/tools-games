/* =========================================================
   lista.js — Cuadrícula reutilizable para herramientas y juegos
   Uso: page_lista.html?tipo=herramientas | page_lista.html?tipo=juegos
   ========================================================= */
(async function () {
  const params = new URLSearchParams(location.search);
  const tipo = params.get("tipo") === "juegos" ? "juegos" : "herramientas";
  const cuadricula = TG.$("#cuadricula");

  try {
    const catalogo = await TG.cargarJSON("../data/catalogo.json");
    const seccion = catalogo[tipo];

    document.title = `${seccion.titulo} · Tools & Games`;
    TG.$("#titulo").textContent = seccion.titulo;
    TG.$("#subtitulo").textContent = seccion.subtitulo || "";

    seccion.items.forEach((item, i) => {
      const enlace = TG.crear("a", { class: "boton-cuadro aparecer", href: item.pagina });
      enlace.style.animationDelay = `${i * 60}ms`;

      // Si hay enlace de imagen se usa; si falta o falla, se muestra el emoji de respaldo
      const emoji = TG.crear("span", { class: "boton-cuadro-icono", "aria-hidden": "true" }, item.icono || "⭐");
      if (item.imagen) {
        const img = TG.crear("img", { class: "boton-cuadro-img", src: item.imagen, alt: "", loading: "lazy" });
        img.addEventListener("error", () => img.replaceWith(emoji));
        enlace.append(img);
      } else {
        enlace.append(emoji);
      }
      enlace.append(TG.crear("span", { class: "boton-cuadro-nombre" }, item.nombre));
      if (item.descripcion) {
        enlace.append(TG.crear("span", { class: "boton-cuadro-desc" }, item.descripcion));
      }
      cuadricula.append(enlace);
    });
  } catch (err) {
    TG.errorCarga(TG.$("#contenido"), err);
  }
})();
