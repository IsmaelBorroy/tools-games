/* =========================================================
   adivina_foto.js — Juego "Adivina la foto"
   ========================================================= */
(async function () {
  const pConfig = TG.$("#pantallaConfig");
  const pJuego = TG.$("#pantallaJuego");
  const contTematicas = TG.$("#tematicas");
  const btnComenzar = TG.$("#btnComenzar");
  const inSeg = TG.$("#segundos");
  const cortina = TG.$("#cortina");
  const contenidoFoto = TG.$("#contenidoFoto");
  const img = TG.$("#fotoImg");
  const elTiempo = TG.$("#tiempo");
  const barra = TG.$("#barra");
  const barraRelleno = TG.$("#barraRelleno");

  let datos = { tematicas: [] };
  try {
    datos = await TG.cargarJSON("../data/adivina_foto.json");
  } catch (err) {
    TG.errorCarga(TG.$("#contenido"), err);
  }

  /* ---------- Temáticas ---------- */
  const guardado = TG.leer("adivina_config", { tematica: null, segundos: 0 });
  inSeg.value = guardado.segundos;

  datos.tematicas.forEach((t, i) => {
    const label = TG.crear("label", { class: "tematica" });
    const radio = TG.crear("input", { type: "radio", name: "tematica", value: i });
    if (guardado.tematica === i) radio.checked = true;
    radio.addEventListener("change", () => (btnComenzar.disabled = false));
    const caja = TG.crear("span");
    caja.append(TG.crear("b", {}, t.icono || "🖼️"), document.createTextNode(t.nombre));
    label.append(radio, caja);
    contTematicas.append(label);
  });
  btnComenzar.disabled = !TG.$('input[name="tematica"]:checked');

  /* ---------- Estado ---------- */
  let juego = null;
  let reloj = null;

  function comenzar() {
    const idx = +TG.$('input[name="tematica"]:checked').value;
    const seg = Math.max(0, Math.round(+inSeg.value || 0));
    TG.guardar("adivina_config", { tematica: idx, segundos: seg });
    const t = datos.tematicas[idx];
    juego = {
      tematica: t,
      mazo: TG.mezclar(t.elementos),
      actual: null,
      aciertos: 0,
      saltadas: 0,
      segundos: seg,
    };
    TG.$("#tematicaActual").textContent = `${t.icono || ""} ${t.nombre}`;
    pintarMarcador();
    siguiente(true);
    pConfig.classList.add("oculto");
    pJuego.classList.remove("oculto");
  }

  /** Saca la siguiente carta del mazo (se rebaraja al agotarse) */
  function siguiente(conCortina) {
    detenerReloj();
    if (juego.mazo.length === 0) juego.mazo = TG.mezclar(juego.tematica.elementos);
    juego.actual = juego.mazo.pop();
    const el = juego.actual;

    TG.$("#fotoNombre").textContent = el.nombre;
    if (el.imagen) {
      img.src = el.imagen;
      img.alt = el.nombre;
      img.classList.remove("oculto");
      TG.$("#fotoEmoji").textContent = "";
      img.onerror = () => {
        img.classList.add("oculto");
        TG.$("#fotoEmoji").textContent = el.emoji || "❓";
      };
    } else {
      img.classList.add("oculto");
      img.removeAttribute("src");
      TG.$("#fotoEmoji").textContent = el.emoji || "❓";
    }

    if (conCortina) ocultar();
    else revelar();
  }

  function ocultar() {
    detenerReloj();
    cortina.classList.remove("oculto");
    contenidoFoto.classList.add("oculto");
  }

  function revelar() {
    cortina.classList.add("oculto");
    contenidoFoto.classList.remove("oculto");
    contenidoFoto.classList.remove("aparecer");
    void contenidoFoto.offsetWidth; // reinicia la animación
    contenidoFoto.classList.add("aparecer");
    iniciarReloj();
  }

  function pintarMarcador() {
    TG.$("#aciertos").textContent = juego.aciertos;
    TG.$("#saltadas").textContent = juego.saltadas;
  }

  /* ---------- Cronómetro opcional ---------- */
  function iniciarReloj() {
    detenerReloj();
    if (!juego.segundos) return;
    const fin = Date.now() + juego.segundos * 1000;
    barra.classList.remove("oculto");
    elTiempo.classList.remove("oculto");
    const actualizar = () => {
      const resta = (fin - Date.now()) / 1000;
      barraRelleno.style.width = `${Math.max(0, (resta / juego.segundos) * 100)}%`;
      elTiempo.textContent = resta > 0 ? TG.formatoTiempo(resta) : "¡Tiempo!";
      elTiempo.classList.toggle("urgente", resta <= 10);
      if (resta <= 0) {
        clearInterval(reloj);
        reloj = null;
        TG.sonido("error");
      }
    };
    actualizar();
    reloj = setInterval(actualizar, 250);
  }

  function detenerReloj() {
    clearInterval(reloj);
    reloj = null;
    barra.classList.add("oculto");
    elTiempo.classList.add("oculto");
  }

  /* ---------- Eventos ---------- */
  btnComenzar.addEventListener("click", comenzar);
  TG.$("#btnMostrar").addEventListener("click", revelar);
  TG.$("#btnOcultar").addEventListener("click", ocultar);

  // Acierto: suele cambiar quien adivina, así que se vuelve a tapar
  TG.$("#btnAcierto").addEventListener("click", () => {
    juego.aciertos++;
    pintarMarcador();
    TG.sonido("victoria");
    siguiente(true);
  });

  // Saltar: mismo jugador, se muestra directamente la siguiente
  TG.$("#btnSaltar").addEventListener("click", () => {
    juego.saltadas++;
    pintarMarcador();
    siguiente(cortina.classList.contains("oculto") === false);
  });

  TG.$("#btnTemas").addEventListener("click", () => {
    detenerReloj();
    pJuego.classList.add("oculto");
    pConfig.classList.remove("oculto");
  });
})();
