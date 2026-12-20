/* =========================================================
   pomodoro.js — Temporizador Pomodoro + música de YouTube
   ========================================================= */
(function () {
  /* ---------- Elementos ---------- */
  const elTiempo = TG.$("#tiempo");
  const elFase = TG.$("#fase");
  const elCiclos = TG.$("#ciclos");
  const elCirculo = TG.$("#relojCirculo");
  const anillo = TG.$("#anillo");
  const btnIniciar = TG.$("#btnIniciar");
  const btnReiniciar = TG.$("#btnReiniciar");
  const btnSaltar = TG.$("#btnSaltar");
  const inEstudio = TG.$("#minEstudio");
  const inDescanso = TG.$("#minDescanso");
  const chkAuto = TG.$("#autoContinuar");
  const presets = document.querySelectorAll(".preset");

  const CIRCUNFERENCIA = 2 * Math.PI * 54;
  anillo.style.strokeDasharray = CIRCUNFERENCIA;

  /* ---------- Estado ---------- */
  const config = TG.leer("pomodoro_config", { estudio: 25, descanso: 5, auto: true });
  const estado = {
    fase: "estudio", // "estudio" | "descanso"
    total: config.estudio * 60, // segundos de la fase actual
    restante: config.estudio * 60,
    fin: null, // timestamp de finalización mientras corre
    intervalo: null,
    ciclos: 0,
  };

  inEstudio.value = config.estudio;
  inDescanso.value = config.descanso;
  chkAuto.checked = config.auto;

  /* ---------- Temporizador ---------- */
  function duracionFase(fase) {
    return (fase === "estudio" ? config.estudio : config.descanso) * 60;
  }

  function pintar() {
    elTiempo.textContent = TG.formatoTiempo(estado.restante);
    elFase.textContent = estado.fase === "estudio" ? "Estudio" : "Descanso";
    elCiclos.textContent = `Pomodoros completados: ${estado.ciclos}`;
    elCirculo.classList.toggle("descanso", estado.fase === "descanso");
    const progreso = estado.total ? estado.restante / estado.total : 0;
    anillo.style.strokeDashoffset = CIRCUNFERENCIA * (1 - progreso);
    btnIniciar.textContent = estado.intervalo ? "Pausar" : estado.restante < estado.total ? "Continuar" : "Iniciar";
    const icono = estado.fase === "estudio" ? "🍅" : "🍵";
    document.title = estado.intervalo
      ? `${TG.formatoTiempo(estado.restante)} ${icono} Pomodoro`
      : "Pomodoro · Tools & Games";
  }

  function tic() {
    estado.restante = (estado.fin - Date.now()) / 1000;
    if (estado.restante <= 0) {
      estado.restante = 0;
      terminarFase();
      return;
    }
    pintar();
  }

  function iniciar() {
    if (estado.intervalo) return;
    estado.fin = Date.now() + estado.restante * 1000;
    estado.intervalo = setInterval(tic, 250);
    Musica.alCambiarFase(estado.fase, true);
    pintar();
  }

  function pausar() {
    clearInterval(estado.intervalo);
    estado.intervalo = null;
    pintar();
  }

  function cambiarFase(fase) {
    estado.fase = fase;
    estado.total = duracionFase(fase);
    estado.restante = estado.total;
  }

  function terminarFase() {
    pausar();
    if (estado.fase === "estudio") estado.ciclos++;
    TG.sonido("campana");
    const siguiente = estado.fase === "estudio" ? "descanso" : "estudio";
    notificar(siguiente === "descanso" ? "¡Hora de descansar! 🍵" : "¡A estudiar! 🍅");
    cambiarFase(siguiente);
    if (chkAuto.checked) iniciar();
    else {
      Musica.alCambiarFase(siguiente, false);
      pintar();
    }
  }

  function reiniciar() {
    pausar();
    cambiarFase("estudio");
    pintar();
  }

  function aplicarConfig(estudio, descanso) {
    config.estudio = estudio;
    config.descanso = descanso;
    TG.guardar("pomodoro_config", config);
    inEstudio.value = estudio;
    inDescanso.value = descanso;
    marcarPreset();
    reiniciar();
  }

  function marcarPreset() {
    presets.forEach((b) =>
      b.classList.toggle(
        "btn-activo",
        +b.dataset.estudio === config.estudio && +b.dataset.descanso === config.descanso
      )
    );
  }

  function notificar(texto) {
    if ("Notification" in window && Notification.permission === "granted") {
      try { new Notification("Pomodoro", { body: texto }); } catch (_) {}
    }
  }

  /* ---------- Eventos ---------- */
  btnIniciar.addEventListener("click", () => {
    if ("Notification" in window && Notification.permission === "default") Notification.requestPermission();
    estado.intervalo ? pausar() : iniciar();
  });
  btnReiniciar.addEventListener("click", reiniciar);
  btnSaltar.addEventListener("click", () => {
    const corriendo = !!estado.intervalo;
    pausar();
    cambiarFase(estado.fase === "estudio" ? "descanso" : "estudio");
    if (corriendo) iniciar();
    else pintar();
  });

  presets.forEach((b) =>
    b.addEventListener("click", () => aplicarConfig(+b.dataset.estudio, +b.dataset.descanso))
  );

  TG.$("#formPersonalizado").addEventListener("submit", (e) => {
    e.preventDefault();
    const es = Math.round(+inEstudio.value);
    const de = Math.round(+inDescanso.value);
    if (es > 0 && de > 0) aplicarConfig(es, de);
  });

  chkAuto.addEventListener("change", () => {
    config.auto = chkAuto.checked;
    TG.guardar("pomodoro_config", config);
  });

  /* =========================================================
     Música de YouTube (solo audio, reproductor oculto)
     ========================================================= */
  const Musica = (() => {
    const form = TG.$("#formMusica");
    const inUrl = TG.$("#urlYoutube");
    const controles = TG.$("#musicaControles");
    const elEstado = TG.$("#musicaEstado");
    const btnPlay = TG.$("#btnMusica");
    const btnQuitar = TG.$("#btnMusicaDetener");
    const volumen = TG.$("#volumen");
    const chkPausarDescanso = TG.$("#pausarEnDescanso");

    let player = null;
    let apiLista = null;
    let sonando = false;

    /** Extrae id de video y/o playlist de un enlace de YouTube */
    function parsear(url) {
      try {
        const u = new URL(url.trim());
        const host = u.hostname.replace(/^www\.|^m\.|^music\./, "");
        let video = null;
        if (host === "youtu.be") video = u.pathname.slice(1).split("/")[0];
        else if (host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
          video = u.searchParams.get("v");
          const m = u.pathname.match(/^\/(embed|shorts|live|v)\/([\w-]{6,})/);
          if (!video && m) video = m[2];
        } else return null;
        const lista = u.searchParams.get("list");
        if (!video && !lista) return null;
        return { video, lista };
      } catch (_) {
        return null;
      }
    }

    /** Carga la IFrame API de YouTube solo cuando hace falta */
    function cargarAPI() {
      if (apiLista) return apiLista;
      apiLista = new Promise((resolve) => {
        window.onYouTubeIframeAPIReady = resolve;
        const s = document.createElement("script");
        s.src = "https://www.youtube.com/iframe_api";
        document.head.append(s);
      });
      return apiLista;
    }

    function pintarBoton() {
      btnPlay.textContent = sonando ? "⏸ Pausar" : "▶ Reproducir";
    }

    async function cargar(datos) {
      controles.classList.remove("oculto");
      elEstado.textContent = "Cargando…";
      await cargarAPI();
      const vars = { autoplay: 1, controls: 0, loop: 1, playsinline: 1 };
      if (datos.lista) {
        vars.listType = "playlist";
        vars.list = datos.lista;
      } else {
        vars.playlist = datos.video; // necesario para que loop funcione con un solo video
      }
      if (player) player.destroy();
      TG.$(".yt-oculto").innerHTML = '<div id="ytPlayer"></div>';
      player = new YT.Player("ytPlayer", {
        width: 200,
        height: 200,
        videoId: datos.video || undefined,
        playerVars: vars,
        events: {
          onReady: (e) => {
            e.target.setVolume(+volumen.value);
            e.target.playVideo();
          },
          onStateChange: (e) => {
            sonando = e.data === YT.PlayerState.PLAYING;
            if (sonando) {
              const info = e.target.getVideoData();
              elEstado.textContent = info && info.title ? `🎶 ${info.title}` : "🎶 Reproduciendo";
            } else if (e.data === YT.PlayerState.ENDED && !datos.lista) {
              e.target.playVideo();
            }
            pintarBoton();
          },
          onError: () => {
            elEstado.textContent = "No se pudo reproducir este enlace (puede tener la inserción desactivada).";
            sonando = false;
            pintarBoton();
          },
        },
      });
      TG.guardar("pomodoro_musica", inUrl.value.trim());
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const datos = parsear(inUrl.value);
      if (!datos) {
        controles.classList.remove("oculto");
        elEstado.textContent = "El enlace no parece ser de YouTube.";
        return;
      }
      cargar(datos);
    });

    btnPlay.addEventListener("click", () => {
      if (!player || !player.playVideo) return;
      sonando ? player.pauseVideo() : player.playVideo();
    });

    btnQuitar.addEventListener("click", () => {
      if (player) player.destroy();
      player = null;
      sonando = false;
      controles.classList.add("oculto");
    });

    volumen.addEventListener("input", () => {
      if (player && player.setVolume) player.setVolume(+volumen.value);
    });

    inUrl.value = TG.leer("pomodoro_musica", "");

    return {
      /** Pausa/reanuda la música según la fase si el usuario lo pidió */
      alCambiarFase(fase, corriendo) {
        if (!player || !player.playVideo || !chkPausarDescanso.checked) return;
        if (fase === "descanso") player.pauseVideo();
        else if (corriendo) player.playVideo();
      },
    };
  })();

  /* ---------- Inicio ---------- */
  cambiarFase("estudio");
  marcarPreset();
  pintar();
})();
