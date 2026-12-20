/* =========================================================
   impostor.js — Juego "El impostor"
   ========================================================= */
(async function () {
  const pantallas = {
    config: TG.$("#pantallaConfig"),
    reparto: TG.$("#pantallaReparto"),
    juego: TG.$("#pantallaJuego"),
  };
  const mostrar = (nombre) => {
    Object.entries(pantallas).forEach(([k, el]) => el.classList.toggle("oculto", k !== nombre));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const inCant = TG.$("#cantImpostores");
  const selCategoria = TG.$("#selCategoria");
  const txtFamilia = TG.$("#txtFamilia");
  const chkPista = TG.$("#chkPista");
  const btnComenzar = TG.$("#btnComenzar");

  let datos = { categorias: [] };
  try {
    datos = await TG.cargarJSON("../data/impostor.json");
  } catch (err) {
    TG.errorCarga(TG.$("#contenido"), err);
  }

  /* ---------- Configuración ---------- */
  datos.categorias.forEach((c, i) => {
    selCategoria.append(TG.crear("option", { value: i }, `${c.icono || ""} ${c.nombre}`.trim()));
  });

  const guardada = TG.leer("impostor_config", {});
  if (guardada.cantidad) inCant.value = guardada.cantidad;
  if (guardada.categoria != null && datos.categorias[guardada.categoria]) selCategoria.value = guardada.categoria;
  if (guardada.modo) TG.$(`input[name="modo"][value="${guardada.modo}"]`).checked = true;
  if (guardada.pista != null) chkPista.checked = guardada.pista;
  txtFamilia.value = TG.leer("impostor_familia", "");

  const modoActual = () => TG.$('input[name="modo"]:checked').value;

  function actualizarModo() {
    const m = modoActual();
    TG.$("#detalleTematica").classList.toggle("oculto", m !== "tematica");
    TG.$("#detalleLibre").classList.toggle("oculto", m !== "libre");
    TG.$("#detalleFamilia").classList.toggle("oculto", m !== "familia");
    validar();
  }
  document.querySelectorAll('input[name="modo"]').forEach((r) => r.addEventListener("change", actualizarModo));
  txtFamilia.addEventListener("input", () => {
    TG.guardar("impostor_familia", txtFamilia.value);
    validar();
  });

  let jugadores = null;
  jugadores = TG.listaJugadores({
    input: TG.$("#inJugador"),
    boton: TG.$("#btnAgregar"),
    lista: TG.$("#listaJugadores"),
    clave: "impostor_jugadores",
    alCambiar: () => validar(),
  });

  function palabrasFamilia() {
    return txtFamilia.value
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => {
        const [palabra, pista] = l.split("|").map((s) => s.trim());
        return { palabra, pista: pista || "" };
      })
      .filter((p) => p.palabra);
  }

  function validar() {
    if (!jugadores) return;
    const n = jugadores.obtener().length;
    const maxImp = Math.max(1, Math.floor((n - 1) / 2));
    inCant.max = maxImp;
    if (+inCant.value > maxImp) inCant.value = maxImp;
    if (+inCant.value < 1) inCant.value = 1;

    let ok = n >= 3;
    let ayuda = ok ? `${n} jugadores · máximo ${maxImp} impostor${maxImp > 1 ? "es" : ""}` : "Se necesitan al menos 3 jugadores.";
    if (modoActual() === "familia" && palabrasFamilia().length === 0) {
      ok = false;
      ayuda += " · Añade palabras para el modo familia.";
    }
    if (modoActual() !== "familia" && datos.categorias.length === 0) ok = false;
    TG.$("#ayudaJugadores").textContent = ayuda;
    btnComenzar.disabled = !ok;
  }
  inCant.addEventListener("change", validar);

  /* ---------- Partida ---------- */
  let partida = null;
  const usadas = new Set(); // evita repetir palabras en la misma sesión

  function elegirPalabra() {
    const modo = modoActual();
    let pool;
    let categoria = "";
    if (modo === "tematica") {
      const c = datos.categorias[+selCategoria.value];
      pool = c.palabras;
      categoria = c.nombre;
    } else if (modo === "libre") {
      pool = datos.categorias.flatMap((c) => c.palabras);
    } else {
      pool = palabrasFamilia();
      categoria = "Familia";
    }
    let disponibles = pool.filter((p) => !usadas.has(p.palabra));
    if (disponibles.length === 0) {
      pool.forEach((p) => usadas.delete(p.palabra));
      disponibles = pool;
    }
    const elegida = TG.aleatorio(disponibles);
    usadas.add(elegida.palabra);
    return { ...elegida, categoria };
  }

  function nuevaPartida() {
    const lista = jugadores.obtener();
    const cant = +inCant.value;
    TG.guardar("impostor_config", {
      cantidad: cant,
      categoria: +selCategoria.value,
      modo: modoActual(),
      pista: chkPista.checked,
    });

    const palabra = elegirPalabra();
    const impostores = new Set(TG.mezclar(lista.map((_, i) => i)).slice(0, cant));
    partida = {
      jugadores: lista,
      impostores,
      palabra,
      pista: chkPista.checked,
      turno: 0,
      votados: new Set(), // índices ya votados
      descubiertos: 0, // impostores acertados
      fallos: 0, // votos a civiles
      terminada: false,
    };
    TG.$("#resultado").classList.add("oculto");
    TG.$("#votacion").classList.add("oculto");
    TG.$("#btnIrVotar").classList.remove("oculto");
    mostrarTurnoReparto();
    mostrar("reparto");
  }

  /* ---------- Reparto: mantener presionado para ver ---------- */
  const carta = TG.$("#cartaRol");
  const cartaTapada = TG.$("#cartaTapada");
  const btnMantener = TG.$("#btnMantener");
  const btnSiguiente = TG.$("#btnSiguiente");

  function mostrarTurnoReparto() {
    const { jugadores: lista, turno } = partida;
    TG.$("#repartoProgreso").textContent = `Jugador ${turno + 1} de ${lista.length}`;
    TG.$("#repartoNombre").textContent = lista[turno];
    ocultarCarta();
    carta.innerHTML = ""; // se vacía para que no quede nada del jugador anterior
    btnSiguiente.disabled = true; // se habilita cuando el jugador vio su rol
    btnSiguiente.textContent = turno === lista.length - 1 ? "Comenzar ronda ➜" : "Siguiente jugador ➜";
  }

  function mostrarCarta() {
    if (!partida) return;
    rellenarCarta();
    carta.classList.remove("oculto");
    cartaTapada.classList.add("oculto");
    btnMantener.classList.add("presionado");
    btnSiguiente.disabled = false;
  }

  function ocultarCarta() {
    carta.classList.add("oculto");
    cartaTapada.classList.remove("oculto");
    btnMantener.classList.remove("presionado");
  }

  // Ratón y táctil
  btnMantener.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    btnMantener.setPointerCapture?.(e.pointerId);
    mostrarCarta();
  });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach((ev) => btnMantener.addEventListener(ev, ocultarCarta));
  btnMantener.addEventListener("contextmenu", (e) => e.preventDefault());
  // Teclado (espacio / enter)
  btnMantener.addEventListener("keydown", (e) => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      mostrarCarta();
    }
  });
  btnMantener.addEventListener("keyup", ocultarCarta);
  btnMantener.addEventListener("blur", ocultarCarta);
  // Si la app pasa a segundo plano, se oculta por seguridad
  document.addEventListener("visibilitychange", ocultarCarta);

  function rellenarCarta() {
    const esImpostor = partida.impostores.has(partida.turno);
    carta.className = "carta-rol" + (esImpostor ? " impostor" : "");
    carta.innerHTML = "";
    if (esImpostor) {
      carta.append(TG.crear("span", { class: "rol" }, "Eres el"));
      carta.append(TG.crear("span", { class: "palabra" }, "🕵️ IMPOSTOR"));
      if (partida.pista) {
        const pista = partida.palabra.pista;
        carta.append(TG.crear("span", { class: "pista" }, pista ? `Pista: ${pista}` : "Esta palabra no tiene pista"));
      }
      if (partida.palabra.categoria) {
        carta.append(TG.crear("span", { class: "pista" }, `Temática: ${partida.palabra.categoria}`));
      }
    } else {
      carta.append(TG.crear("span", { class: "rol" }, "Eres civil · tu palabra es"));
      carta.append(TG.crear("span", { class: "palabra" }, partida.palabra.palabra));
    }
  }

  btnSiguiente.addEventListener("click", () => {
    ocultarCarta();
    carta.innerHTML = "";
    partida.turno++;
    if (partida.turno < partida.jugadores.length) mostrarTurnoReparto();
    else iniciarRonda();
  });

  function iniciarRonda() {
    const orden = TG.mezclar(partida.jugadores);
    TG.$("#empieza").textContent = orden[0];
    const ol = TG.$("#ordenTurnos");
    ol.innerHTML = "";
    orden.forEach((n) => ol.append(TG.crear("li", {}, n)));
    TG.$("#infoCategoria").textContent = partida.palabra.categoria ? `Temática: ${partida.palabra.categoria}` : "Sin temática";
    mostrar("juego");
  }

  /* ---------- Votación (máximo 2 intentos fallidos) ---------- */
  const MAX_FALLOS = 2;

  function abrirVotacion() {
    TG.$("#btnIrVotar").classList.add("oculto");
    TG.$("#votacion").classList.remove("oculto");
    TG.$("#btnRevelar").classList.remove("oculto");
    TG.$("#votoMensaje").textContent = "";
    TG.$("#votoMensaje").className = "voto-mensaje";
    const n = partida.impostores.size;
    TG.$("#votoInfo").textContent =
      n > 1 ? `Hay ${n} impostores. Toca a quien crean que es uno de ellos.` : "Toca a quien crean que es el impostor.";
    pintarVotos();
    TG.$("#votacion").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function pintarVotos() {
    const restantes = MAX_FALLOS - partida.fallos;
    TG.$("#intentos").textContent = `Intentos restantes: ${"❤️".repeat(restantes)}${"🤍".repeat(partida.fallos)}`;
    const cont = TG.$("#votos");
    cont.innerHTML = "";
    partida.jugadores.forEach((nombre, i) => {
      const votado = partida.votados.has(i);
      const esImp = partida.impostores.has(i);
      const cls = "btn voto" + (votado ? (esImp ? " voto-acierto" : " voto-fallo") : " btn-secundario");
      const etiqueta = votado ? `${esImp ? "🕵️" : "🙂"} ${nombre}` : nombre;
      const b = TG.crear("button", { class: cls, type: "button", onclick: () => votar(i) }, etiqueta);
      b.disabled = votado || partida.terminada;
      cont.append(b);
    });
  }

  function votar(i) {
    if (partida.terminada || partida.votados.has(i)) return;
    partida.votados.add(i);
    const nombre = partida.jugadores[i];
    const msg = TG.$("#votoMensaje");
    const total = partida.impostores.size;

    if (partida.impostores.has(i)) {
      partida.descubiertos++;
      const faltan = total - partida.descubiertos;
      msg.className = "voto-mensaje acierto";
      msg.textContent = faltan
        ? `✅ ¡Sí! ${nombre} era impostor. Queda${faltan > 1 ? "n" : ""} ${faltan} por descubrir.`
        : `✅ ¡Sí! ${nombre} era ${total > 1 ? "el último impostor" : "el impostor"}.`;
      TG.sonido("victoria");
      if (!faltan) return finalizar(true);
    } else {
      partida.fallos++;
      const quedan = MAX_FALLOS - partida.fallos;
      msg.className = "voto-mensaje fallo";
      msg.textContent = quedan
        ? `❌ No, ${nombre} era civil. Queda ${quedan} intento.`
        : `❌ No, ${nombre} era civil. Se acabaron los intentos.`;
      TG.sonido("error");
      if (!quedan) return finalizar(false);
    }
    pintarVotos();
  }

  /** Cierra la partida y muestra la palabra y los impostores */
  function finalizar(ganaronCiviles) {
    partida.terminada = true;
    pintarVotos();
    const nombres = [...partida.impostores].map((i) => partida.jugadores[i]);
    TG.$("#resultadoTitulo").textContent =
      ganaronCiviles === null ? "Resultado" : ganaronCiviles ? "🎉 ¡Ganan los civiles!" : "🕵️ ¡Gana el impostor!";
    TG.$("#palabraRevelada").textContent = partida.palabra.palabra;
    TG.$("#impostoresRevelados").textContent =
      (nombres.length > 1 ? "Los impostores eran: " : "El impostor era: ") + nombres.join(", ");
    TG.$("#resultado").classList.remove("oculto");
    TG.$("#btnRevelar").classList.add("oculto");
    TG.$("#resultado").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  TG.$("#btnIrVotar").addEventListener("click", abrirVotacion);
  TG.$("#btnRevelar").addEventListener("click", () => finalizar(null));

  btnComenzar.addEventListener("click", nuevaPartida);
  TG.$("#btnOtraVez").addEventListener("click", nuevaPartida);
  TG.$("#btnConfigurar").addEventListener("click", () => mostrar("config"));

  actualizarModo();
})();
