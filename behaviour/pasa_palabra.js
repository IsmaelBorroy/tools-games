/* =========================================================
   pasa_palabra.js — Juego "Pasa palabra" (eliminación por turnos)
   ========================================================= */
(async function () {
  const pantallas = {
    config: TG.$("#pantallaConfig"),
    juego: TG.$("#pantallaJuego"),
    ganador: TG.$("#pantallaGanador"),
  };
  const mostrar = (n) => Object.entries(pantallas).forEach(([k, el]) => el.classList.toggle("oculto", k !== n));

  const selCategoria = TG.$("#selCategoria");
  const inSeg = TG.$("#segundos");
  const chkCambiarLetra = TG.$("#chkCambiarLetra");
  const chkAcelerar = TG.$("#chkAcelerar");
  const btnComenzar = TG.$("#btnComenzar");
  const elLetra = TG.$("#letra");
  const crono = TG.$("#crono");
  const cronoArco = TG.$("#cronoArco");
  const cronoNum = TG.$("#cronoNum");
  const btnIniciarTurno = TG.$("#btnIniciarTurno");
  const btnCorrecto = TG.$("#btnCorrecto");
  const btnFallo = TG.$("#btnFallo");

  const CIRC = 2 * Math.PI * 52;
  cronoArco.style.strokeDasharray = CIRC;

  let datos = { letras: "ABCDEFGHILMNOPRSTV", categorias: [] };
  try {
    datos = await TG.cargarJSON("../data/pasa_palabra.json");
  } catch (err) {
    TG.errorCarga(TG.$("#contenido"), err);
  }

  /* ---------- Configuración ---------- */
  datos.categorias.forEach((c, i) =>
    selCategoria.append(TG.crear("option", { value: i }, `${c.icono || ""} ${c.nombre}`.trim()))
  );
  const cfg = TG.leer("pasapalabra_config", {});
  if (cfg.categoria != null && datos.categorias[cfg.categoria]) selCategoria.value = cfg.categoria;
  if (cfg.segundos) inSeg.value = cfg.segundos;
  if (cfg.cambiarLetra != null) chkCambiarLetra.checked = cfg.cambiarLetra;
  if (cfg.acelerar != null) chkAcelerar.checked = cfg.acelerar;

  const jugadores = TG.listaJugadores({
    input: TG.$("#inJugador"),
    boton: TG.$("#btnAgregar"),
    lista: TG.$("#listaJugadores"),
    clave: "pasapalabra_jugadores",
    alCambiar: (lista) => {
      btnComenzar.disabled = lista.length < 2 || datos.categorias.length === 0;
      TG.$("#ayudaJugadores").textContent =
        lista.length < 2 ? "Se necesitan al menos 2 jugadores." : `${lista.length} jugadores listos.`;
    },
  });

  /* ---------- Estado ---------- */
  let p = null; // partida
  let reloj = null;

  function comenzar() {
    const seg = Math.min(60, Math.max(3, Math.round(+inSeg.value || 10)));
    inSeg.value = seg;
    TG.guardar("pasapalabra_config", {
      categoria: +selCategoria.value,
      segundos: seg,
      cambiarLetra: chkCambiarLetra.checked,
      acelerar: chkAcelerar.checked,
    });
    const categoria = datos.categorias[+selCategoria.value];
    p = {
      categoria,
      jugadores: jugadores.obtener().map((nombre) => ({ nombre, vivo: true })),
      actual: 0,
      base: seg,
      segundos: seg,
      vuelta: 0,
      letrasUsadas: [],
    };
    p.actual = Math.floor(Math.random() * p.jugadores.length);
    TG.$("#categoriaActual").textContent = `${categoria.icono || ""} ${categoria.nombre}`;
    sortearLetra();
    prepararTurno();
    mostrar("juego");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------- Letra / palabra ---------- */
  function animarLetra(texto) {
    elLetra.textContent = texto;
    elLetra.classList.remove("salto");
    void elLetra.offsetWidth;
    elLetra.classList.add("salto");
  }

  function sortearLetra() {
    let disp = [...datos.letras].filter((l) => !p.letrasUsadas.includes(l) && l !== elLetra.textContent);
    if (!disp.length) {
      p.letrasUsadas = [];
      disp = [...datos.letras].filter((l) => l !== elLetra.textContent);
    }
    const l = TG.aleatorio(disp);
    p.letrasUsadas.push(l);
    TG.$("#letraEtiqueta").textContent = "Letra";
    TG.$("#palabraAzar").textContent = "";
    animarLetra(l);
  }

  /** Sortea una palabra de la categoría y se encadena con su última letra */
  function palabraAlAzar() {
    const palabra = TG.aleatorio(p.categoria.palabras);
    const limpia = palabra.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
    TG.$("#letraEtiqueta").textContent = "Encadena con la última letra";
    TG.$("#palabraAzar").textContent = `Palabra: ${palabra}`;
    animarLetra(limpia.slice(-1));
  }

  /* ---------- Turnos ---------- */
  const vivos = () => p.jugadores.filter((j) => j.vivo);

  function pintarJugadores() {
    const ul = TG.$("#estadoJugadores");
    ul.innerHTML = "";
    p.jugadores.forEach((j, i) => {
      const cls = !j.vivo ? "eliminado" : i === p.actual ? "actual" : "";
      ul.append(TG.crear("li", { class: cls }, j.nombre));
    });
  }

  function pintarCrono(resta) {
    cronoNum.textContent = Math.ceil(Math.max(0, resta));
    cronoArco.style.strokeDashoffset = CIRC * (1 - Math.max(0, resta) / p.segundos);
    crono.classList.toggle("urgente", resta <= 3 && resta > 0);
  }

  function prepararTurno() {
    detenerReloj();
    TG.$("#jugadorActual").textContent = p.jugadores[p.actual].nombre;
    pintarCrono(p.segundos);
    btnIniciarTurno.classList.remove("oculto");
    btnCorrecto.classList.add("oculto");
    btnFallo.classList.add("oculto");
    pintarJugadores();
  }

  function iniciarTurno() {
    detenerReloj();
    btnIniciarTurno.classList.add("oculto");
    btnCorrecto.classList.remove("oculto");
    btnFallo.classList.remove("oculto");
    TG.$("#jugadorActual").textContent = p.jugadores[p.actual].nombre;
    pintarJugadores();

    const fin = Date.now() + p.segundos * 1000;
    let ultimoSeg = p.segundos;
    const tic = () => {
      const resta = (fin - Date.now()) / 1000;
      pintarCrono(resta);
      const s = Math.ceil(resta);
      if (s !== ultimoSeg && s <= 3 && s > 0) TG.sonido("tic");
      ultimoSeg = s;
      if (resta <= 0) eliminarActual();
    };
    tic();
    reloj = setInterval(tic, 100);
  }

  function detenerReloj() {
    clearInterval(reloj);
    reloj = null;
  }

  /** Avanza al siguiente jugador vivo y controla las vueltas */
  function avanzar() {
    const n = p.jugadores.length;
    let i = p.actual;
    do {
      i = (i + 1) % n;
    } while (!p.jugadores[i].vivo);
    if (i <= p.actual) {
      p.vuelta++;
      if (chkAcelerar.checked) p.segundos = Math.max(3, p.base - p.vuelta);
    }
    p.actual = i;
  }

  function correcto() {
    TG.sonido("tic");
    avanzar();
    if (chkCambiarLetra.checked) sortearLetra();
    iniciarTurno(); // el turno siguiente arranca sin pausa
  }

  function eliminarActual() {
    detenerReloj();
    TG.sonido("error");
    p.jugadores[p.actual].vivo = false;
    if (vivos().length === 1) {
      terminar(vivos()[0].nombre);
      return;
    }
    avanzar();
    if (chkCambiarLetra.checked) sortearLetra();
    prepararTurno(); // pausa tras una eliminación
  }

  function terminar(nombre) {
    TG.$("#nombreGanador").textContent = nombre;
    TG.sonido("victoria");
    mostrar("ganador");
  }

  /* ---------- Eventos ---------- */
  btnComenzar.addEventListener("click", comenzar);
  btnIniciarTurno.addEventListener("click", iniciarTurno);
  btnCorrecto.addEventListener("click", correcto);
  btnFallo.addEventListener("click", eliminarActual);
  TG.$("#btnSortearLetra").addEventListener("click", sortearLetra);
  TG.$("#btnPalabraAzar").addEventListener("click", palabraAlAzar);
  TG.$("#btnRevancha").addEventListener("click", comenzar);
  TG.$("#btnConfigurar").addEventListener("click", () => mostrar("config"));
  TG.$("#btnSalir").addEventListener("click", () => {
    detenerReloj();
    mostrar("config");
  });
})();
