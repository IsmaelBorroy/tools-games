/* =========================================================
   common.js — Utilidades compartidas por todas las páginas
   ========================================================= */
const TG = {
  /** Selector corto */
  $(sel, raiz = document) {
    return raiz.querySelector(sel);
  },

  /** Crea un elemento con atributos y texto opcional */
  crear(tag, attrs = {}, texto = "") {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") el.className = v;
      else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v);
    }
    if (texto) el.textContent = texto;
    return el;
  },

  /** Carga un JSON de la carpeta data */
  async cargarJSON(ruta) {
    const res = await fetch(ruta);
    if (!res.ok) throw new Error(`No se pudo cargar ${ruta} (${res.status})`);
    return res.json();
  },

  /** Muestra un aviso cuando falla la carga de datos (p. ej. abrir con file://) */
  errorCarga(contenedor, err) {
    console.error(err);
    const aviso = TG.crear("div", { class: "aviso" });
    aviso.innerHTML =
      "<strong>No se pudieron cargar los datos.</strong><br>" +
      "Si abriste el archivo directamente desde el disco, sirve el proyecto con un servidor local " +
      "(por ejemplo <code>python -m http.server</code> o la extensión <em>Live Server</em>).";
    contenedor.prepend(aviso);
  },

  /** Elemento aleatorio de un array */
  aleatorio(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  },

  /** Copia mezclada (Fisher–Yates) */
  mezclar(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  },

  /** localStorage con JSON */
  guardar(clave, valor) {
    try { localStorage.setItem("tg_" + clave, JSON.stringify(valor)); } catch (_) {}
  },
  leer(clave, porDefecto = null) {
    try {
      const v = localStorage.getItem("tg_" + clave);
      return v === null ? porDefecto : JSON.parse(v);
    } catch (_) {
      return porDefecto;
    }
  },

  /** Formatea segundos como MM:SS */
  formatoTiempo(seg) {
    const s = Math.max(0, Math.ceil(seg));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  },

  /** Sonido breve generado con Web Audio (sin archivos externos) */
  _audioCtx: null,
  sonido(tipo = "campana") {
    try {
      TG._audioCtx = TG._audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const ctx = TG._audioCtx;
      const notas = {
        campana: [[880, 0], [1320, 0.18]],
        tic: [[1000, 0]],
        error: [[220, 0], [180, 0.2]],
        victoria: [[660, 0], [880, 0.15], [1100, 0.3]],
      }[tipo] || [[880, 0]];
      notas.forEach(([freq, t]) => {
        const osc = ctx.createOscillator();
        const gan = ctx.createGain();
        osc.type = tipo === "error" ? "square" : "sine";
        osc.frequency.value = freq;
        const ini = ctx.currentTime + t;
        const dur = tipo === "tic" ? 0.08 : 0.6;
        gan.gain.setValueAtTime(0.0001, ini);
        gan.gain.exponentialRampToValueAtTime(0.25, ini + 0.02);
        gan.gain.exponentialRampToValueAtTime(0.0001, ini + dur);
        osc.connect(gan).connect(ctx.destination);
        osc.start(ini);
        osc.stop(ini + dur + 0.05);
      });
    } catch (_) {}
  },

  /** Lista editable de jugadores reutilizable */
  listaJugadores({ input, boton, lista, clave, alCambiar = () => {} }) {
    let jugadores = TG.leer(clave, []);
    const pintar = () => {
      lista.innerHTML = "";
      jugadores.forEach((nombre, i) => {
        const li = TG.crear("li", { class: "chip" });
        li.append(TG.crear("span", {}, nombre));
        li.append(
          TG.crear("button", {
            class: "chip-quitar",
            "aria-label": `Quitar a ${nombre}`,
            onclick: () => {
              jugadores.splice(i, 1);
              actualizar();
            },
          }, "×")
        );
        lista.append(li);
      });
    };
    const actualizar = () => {
      TG.guardar(clave, jugadores);
      pintar();
      alCambiar(jugadores);
    };
    const agregar = () => {
      const nombre = input.value.trim();
      if (!nombre) return;
      if (jugadores.some((j) => j.toLowerCase() === nombre.toLowerCase())) {
        input.select();
        return;
      }
      jugadores.push(nombre);
      input.value = "";
      input.focus();
      actualizar();
    };
    boton.addEventListener("click", agregar);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        agregar();
      }
    });
    pintar();
    alCambiar(jugadores);
    return { obtener: () => [...jugadores] };
  },
};

/* Año actual en los pies de página */
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-anio]").forEach((el) => (el.textContent = new Date().getFullYear()));
});
