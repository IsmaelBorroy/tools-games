/* =========================================================
   ruleta.js — Ruleta con emojis
   ========================================================= */
(async function () {
  const lienzo = TG.$("#lienzo");
  const ctx = lienzo.getContext("2d");
  const btnGirar = TG.$("#btnGirar");
  const btnRepetir = TG.$("#btnRepetir");
  const chkQuitar = TG.$("#chkQuitar");
  const cajaGanador = TG.$("#ganador");

  let datos = {
    colores: ["#c62d24", "#f6f0e6", "#1b1918", "#e8d5b0", "#9b1c17", "#fffdf9"],
    emojisSugeridos: [],
  };
  try {
    datos = await TG.cargarJSON("../data/ruleta.json");
  } catch (err) {
    TG.errorCarga(TG.$("#contenido"), err);
  }

  // La ruleta empieza vacía; solo se recuerda lo que el usuario agregó
  let elementos = TG.leer("ruleta_lista", []);
  let rotacion = 0; // radianes
  let girando = false;
  let ultimoGanador = -1;

  /* ---------- Dibujo ---------- */
  const TAU = Math.PI * 2;
  const C = lienzo.width / 2;
  const R = C - 6;

  function colorDe(i, n) {
    const cols = datos.colores;
    let idx = i % cols.length;
    // Evita que el último y el primero tengan el mismo color
    if (i === n - 1 && n > 1 && idx === 0) idx = 1 % cols.length;
    return cols[idx];
  }

  /** true si el color de fondo es oscuro (para escribir el texto en claro) */
  function esOscuro(hex) {
    const [r, g, b] = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
    return 0.299 * r + 0.587 * g + 0.114 * b < 140;
  }

  function dibujar() {
    ctx.clearRect(0, 0, lienzo.width, lienzo.height);
    const n = elementos.length;
    if (n === 0) {
      ctx.fillStyle = "#efe6d8";
      ctx.beginPath();
      ctx.arc(C, C, R, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#5e5752";
      ctx.font = "500 26px \"Zen Kaku Gothic New\", sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Agrega opciones →", C, C + 90);
      return;
    }
    const seg = TAU / n;
    for (let i = 0; i < n; i++) {
      const ini = rotacion + i * seg;
      ctx.beginPath();
      ctx.moveTo(C, C);
      ctx.arc(C, C, R, ini, ini + seg);
      ctx.closePath();
      ctx.fillStyle = colorDe(i, n);
      ctx.fill();
      ctx.strokeStyle = "#fffdf9";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Contenido del sector, orientado hacia afuera
      ctx.save();
      ctx.translate(C, C);
      ctx.rotate(ini + seg / 2);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const tamEmoji = Math.min(64, Math.max(22, seg * R * 0.5));
      ctx.font = `${tamEmoji}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
      ctx.save();
      ctx.translate(R * 0.8, 0);
      ctx.rotate(Math.PI / 2);
      ctx.fillText(elementos[i].emoji || "⭐", 0, 0);
      ctx.restore();

      if (n <= 16) {
        const tamTexto = Math.min(26, Math.max(14, seg * R * 0.22));
        ctx.font = `700 ${tamTexto}px \"Zen Kaku Gothic New\", sans-serif`;
        ctx.fillStyle = esOscuro(colorDe(i, n)) ? "#fffdf9" : "#1b1918";
        let texto = elementos[i].nombre;
        const maxAncho = R * 0.42;
        while (ctx.measureText(texto).width > maxAncho && texto.length > 3) texto = texto.slice(0, -2) + "…";
        ctx.fillText(texto, R * 0.5, 0);
      }
      ctx.restore();
    }
  }

  /** Índice del sector que queda bajo el puntero (arriba) */
  function indiceGanador() {
    const n = elementos.length;
    const seg = TAU / n;
    const a = ((((3 * Math.PI) / 2 - rotacion) % TAU) + TAU) % TAU;
    return Math.floor(a / seg) % n;
  }

  /* ---------- Giro ---------- */
  function girar() {
    if (girando || elementos.length < 2) return;
    girando = true;
    cajaGanador.classList.add("oculto");
    btnGirar.disabled = btnRepetir.disabled = true;

    const inicio = rotacion;
    const destino = inicio + TAU * (5 + Math.random() * 3) + Math.random() * TAU;
    const duracion = 4500 + Math.random() * 1500;
    const t0 = performance.now();
    let ultimoSector = indiceGanador();

    const paso = (ahora) => {
      const t = Math.min(1, (ahora - t0) / duracion);
      const ease = 1 - Math.pow(1 - t, 4); // easeOutQuart
      rotacion = inicio + (destino - inicio) * ease;
      dibujar();
      const sector = indiceGanador();
      if (sector !== ultimoSector) {
        TG.sonido("tic");
        ultimoSector = sector;
      }
      if (t < 1) requestAnimationFrame(paso);
      else terminar();
    };
    requestAnimationFrame(paso);
  }

  function terminar() {
    rotacion %= TAU;
    girando = false;
    ultimoGanador = indiceGanador();
    const g = elementos[ultimoGanador];
    TG.$("#ganadorEmoji").textContent = g.emoji || "⭐";
    TG.$("#ganadorNombre").textContent = g.nombre;
    cajaGanador.classList.remove("oculto");
    TG.sonido("victoria");
    actualizarBotones();
  }

  function repetir() {
    if (chkQuitar.checked && ultimoGanador >= 0 && elementos.length > 2) {
      elementos.splice(ultimoGanador, 1);
      guardarYPintar();
    }
    ultimoGanador = -1;
    girar();
  }

  function actualizarBotones() {
    btnGirar.disabled = girando || elementos.length < 2;
    btnRepetir.disabled = girando || ultimoGanador < 0 || elementos.length < 2;
  }

  /* ---------- Lista editable ---------- */
  const lista = TG.$("#listaOpciones");
  const inEmoji = TG.$("#inEmoji");
  const inNombre = TG.$("#inNombre");

  function pintarLista() {
    lista.innerHTML = "";
    elementos.forEach((el, i) => {
      const li = TG.crear("li");
      li.append(TG.crear("span", { class: "op-emoji" }, el.emoji || "⭐"));
      li.append(TG.crear("span", { class: "op-nombre" }, el.nombre));
      li.append(
        TG.crear("button", {
          class: "chip-quitar",
          "aria-label": `Quitar ${el.nombre}`,
          onclick: () => {
            if (girando) return;
            elementos.splice(i, 1);
            ultimoGanador = -1;
            guardarYPintar();
          },
        }, "×")
      );
      lista.append(li);
    });
  }

  function guardarYPintar() {
    TG.guardar("ruleta_lista", elementos);
    pintarLista();
    dibujar();
    actualizarBotones();
  }

  TG.$("#formAgregar").addEventListener("submit", (e) => {
    e.preventDefault();
    const nombre = inNombre.value.trim();
    if (!nombre || girando) return;
    elementos.push({ emoji: inEmoji.value.trim() || "⭐", nombre });
    inNombre.value = "";
    inEmoji.value = "";
    inNombre.focus();
    guardarYPintar();
  });

  datos.emojisSugeridos.forEach((em) => {
    TG.$("#sugeridos").append(
      TG.crear("button", { type: "button", "aria-label": `Usar ${em}`, onclick: () => { inEmoji.value = em; inNombre.focus(); } }, em)
    );
  });

  TG.$("#btnMezclar").addEventListener("click", () => {
    if (girando) return;
    elementos = TG.mezclar(elementos);
    ultimoGanador = -1;
    guardarYPintar();
  });

  TG.$("#btnVaciar").addEventListener("click", () => {
    if (girando || !elementos.length || !confirm("¿Vaciar la ruleta?")) return;
    elementos = [];
    ultimoGanador = -1;
    cajaGanador.classList.add("oculto");
    guardarYPintar();
  });

  btnGirar.addEventListener("click", girar);
  TG.$("#btnCentro").addEventListener("click", girar);
  btnRepetir.addEventListener("click", repetir);

  // Redibuja cuando cargan las fuentes para que el texto use la tipografía del sitio
  if (document.fonts) document.fonts.ready.then(dibujar);
  guardarYPintar();
})();
