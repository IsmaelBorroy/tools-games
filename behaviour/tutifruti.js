/* =========================================================
   tutifruti.js — Juego "Tutti frutti"
   ========================================================= */
(async function () {
  const pConfig = TG.$("#pantallaConfig");
  const pJuego = TG.$("#pantallaJuego");
  const rango = TG.$("#cantCategorias");
  const inSeg = TG.$("#segundos");
  const chkAleatorias = TG.$("#chkAleatorias");
  const elLetra = TG.$("#letra");
  const btnSortear = TG.$("#btnSortear");
  const btnBasta = TG.$("#btnBasta");
  const elTiempo = TG.$("#tiempo");
  const barra = TG.$("#barra");
  const barraRelleno = TG.$("#barraRelleno");

  let datos = { letras: "ABCDEFGHIJLMNOPRSTUV", categorias: [], porDefecto: [] };
  try {
    datos = await TG.cargarJSON("../data/tutifruti.json");
  } catch (err) {
    TG.errorCarga(TG.$("#contenido"), err);
  }

  /* ---------- Configuración ---------- */
  const cfg = TG.leer("tutifruti_config", { cantidad: 7, segundos: 90, aleatorias: false });
  rango.max = Math.max(3, datos.categorias.length);
  rango.value = cfg.cantidad;
  inSeg.value = cfg.segundos;
  chkAleatorias.checked = cfg.aleatorias;
  const pintarRango = () => (TG.$("#valorCategorias").textContent = rango.value);
  rango.addEventListener("input", pintarRango);
  pintarRango();

  const jugadores = TG.listaJugadores({
    input: TG.$("#inJugador"),
    boton: TG.$("#btnAgregar"),
    lista: TG.$("#listaJugadores"),
    clave: "tutifruti_jugadores",
  });

  /* ---------- Estado de la partida ---------- */
  let partida = null;
  let reloj = null;

  function elegirCategorias(n) {
    if (chkAleatorias.checked) return TG.mezclar(datos.categorias).slice(0, n);
    // Primero las clásicas, luego completa con otras al azar
    const base = datos.porDefecto.slice(0, n);
    const resto = TG.mezclar(datos.categorias.filter((c) => !base.includes(c)));
    return base.concat(resto.slice(0, n - base.length));
  }

  function comenzar() {
    const n = +rango.value;
    const seg = Math.max(0, Math.round(+inSeg.value || 0));
    TG.guardar("tutifruti_config", { cantidad: n, segundos: seg, aleatorias: chkAleatorias.checked });

    partida = {
      jugadores: jugadores.obtener(),
      categorias: elegirCategorias(n),
      segundos: seg,
      usadas: [],
      ronda: 0,
      letra: null,
      historial: [], // [{letra, puntos: {nombre: n}}]
    };

    const ol = TG.$("#listaCategorias");
    ol.innerHTML = "";
    partida.categorias.forEach((c) => ol.append(TG.crear("li", {}, c)));

    TG.$("#seccionPuntos").classList.toggle("oculto", partida.jugadores.length === 0);
    construirFormularioPuntos();
    pintarTabla();

    elLetra.textContent = "?";
    TG.$("#ronda").textContent = "Ronda 1";
    btnSortear.disabled = false;
    detenerReloj();
    pConfig.classList.add("oculto");
    pJuego.classList.remove("oculto");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------- Letra aleatoria ---------- */
  function sortearLetra() {
    let disponibles = [...datos.letras].filter((l) => !partida.usadas.includes(l));
    if (disponibles.length === 0) {
      partida.usadas = [];
      disponibles = [...datos.letras];
    }
    const final = TG.aleatorio(disponibles);
    partida.usadas.push(final);
    partida.ronda++;
    partida.letra = final;
    TG.$("#ronda").textContent = `Ronda ${partida.ronda}`;

    btnSortear.disabled = true;
    TG.$("#btnGuardarRonda").disabled = true;
    elLetra.classList.add("girando");
    let pasos = 0;
    const anim = setInterval(() => {
      elLetra.textContent = TG.aleatorio([...datos.letras]);
      TG.sonido("tic");
      if (++pasos >= 14) {
        clearInterval(anim);
        elLetra.textContent = final;
        elLetra.classList.remove("girando");
        TG.sonido("campana");
        iniciarReloj();
        TG.$("#btnGuardarRonda").disabled = false;
      }
    }, 70);
  }

  /* ---------- Cronómetro ---------- */
  function iniciarReloj() {
    btnBasta.classList.remove("oculto");
    if (!partida.segundos) return;
    const fin = Date.now() + partida.segundos * 1000;
    barra.classList.remove("oculto");
    elTiempo.classList.remove("oculto");
    const actualizar = () => {
      const resta = (fin - Date.now()) / 1000;
      elTiempo.textContent = TG.formatoTiempo(resta);
      elTiempo.classList.toggle("urgente", resta <= 10);
      barraRelleno.style.width = `${Math.max(0, (resta / partida.segundos) * 100)}%`;
      if (resta <= 0) {
        TG.sonido("error");
        terminarRonda();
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
    btnBasta.classList.add("oculto");
  }

  function terminarRonda() {
    detenerReloj();
    btnSortear.disabled = false;
  }

  btnBasta.addEventListener("click", () => {
    TG.sonido("campana");
    terminarRonda();
  });

  /* ---------- Puntos ---------- */
  function construirFormularioPuntos() {
    const cont = TG.$("#puntosRonda");
    cont.innerHTML = "";
    partida.jugadores.forEach((nombre, i) => {
      const label = TG.crear("label", { class: "campo" }, nombre);
      label.append(TG.crear("input", { type: "number", min: "0", step: "5", value: "0", "data-i": i }));
      cont.append(label);
    });
  }

  TG.$("#formPuntos").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!partida.letra) return;
    const puntos = {};
    document.querySelectorAll("#puntosRonda input").forEach((inp) => {
      puntos[partida.jugadores[+inp.dataset.i]] = Math.max(0, +inp.value || 0);
      inp.value = 0;
    });
    partida.historial.push({ letra: partida.letra, puntos });
    partida.letra = null;
    TG.$("#btnGuardarRonda").disabled = true;
    pintarTabla();
  });

  function pintarTabla() {
    const tabla = TG.$("#tablaPuntos");
    tabla.innerHTML = "";
    if (!partida.jugadores.length) return;
    if (!partida.historial.length) {
      tabla.innerHTML = '<tbody><tr><td class="ayuda">Aún no hay rondas guardadas.</td></tr></tbody>';
      return;
    }
    const thead = TG.crear("thead");
    const trh = TG.crear("tr");
    trh.append(TG.crear("th", {}, "Jugador"));
    partida.historial.forEach((r) => trh.append(TG.crear("th", {}, r.letra)));
    trh.append(TG.crear("th", {}, "Total"));
    thead.append(trh);

    const totales = partida.jugadores.map((n) => ({
      nombre: n,
      total: partida.historial.reduce((s, r) => s + (r.puntos[n] || 0), 0),
    }));
    const max = Math.max(...totales.map((t) => t.total));

    const tbody = TG.crear("tbody");
    totales
      .sort((a, b) => b.total - a.total)
      .forEach(({ nombre, total }) => {
        const tr = TG.crear("tr", { class: total === max && max > 0 ? "lider" : "" });
        tr.append(TG.crear("td", {}, (total === max && max > 0 ? "👑 " : "") + nombre));
        partida.historial.forEach((r) => tr.append(TG.crear("td", {}, String(r.puntos[nombre] || 0))));
        tr.append(TG.crear("td", { class: "total" }, String(total)));
        tbody.append(tr);
      });
    tabla.append(thead, tbody);
  }

  /* ---------- Eventos ---------- */
  TG.$("#btnComenzar").addEventListener("click", comenzar);
  btnSortear.addEventListener("click", sortearLetra);
  TG.$("#btnTerminar").addEventListener("click", () => {
    if (partida && partida.historial.length && !confirm("¿Terminar la partida actual? Se perderán los puntos.")) return;
    detenerReloj();
    pJuego.classList.add("oculto");
    pConfig.classList.remove("oculto");
  });
})();
