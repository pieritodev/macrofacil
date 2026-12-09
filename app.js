const STORAGE_KEY = "macrofacil_estado_v2";
const DEFAULT_AUDIO_SRC = "./assets/audio/relax-base.mp3";

function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getTodayLabel() {
  return new Date().toLocaleDateString("es-EC", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const DEFAULT_STATE = {
  nombre: "",
  metas: { proteina: 160, carbs: 220, grasas: 65 },
  comidas: [],
  actividad: {
    hizoEjercicio: null,
    grupoMuscular: "",
    detalleBrazos: "",
    tiempoEntrenamiento: 0,
    actividadRecreativa: "ninguna",
    tiempoRecreativa: 0,
  },
  media: {
    "macro-proteina": "",
    "macro-carbs": "",
    "macro-grasas": "",
    "actividad-foto": "",
  },
  libreta: [],
};

const els = {
  introSplash: document.getElementById("intro-splash"),
  topHeader: document.getElementById("top-header"),
  iconDock: document.getElementById("icon-dock"),
  fechaActual: document.getElementById("fecha-actual"),
  nombreUsuario: document.getElementById("nombre-usuario"),
  btnReiniciarDia: document.getElementById("btn-reiniciar-dia"),
  btnGuardarLibreta: document.getElementById("btn-guardar-libreta"),
  btnSincronizarLibreta: document.getElementById("btn-sincronizar-libreta"),
  totalKcal: document.getElementById("total-kcal"),

  progresoProteina: document.getElementById("progreso-proteina"),
  progresoCarbs: document.getElementById("progreso-carbs"),
  progresoGrasas: document.getElementById("progreso-grasas"),

  actualProteina: document.getElementById("actual-proteina"),
  actualCarbs: document.getElementById("actual-carbs"),
  actualGrasas: document.getElementById("actual-grasas"),

  faltaProteina: document.getElementById("falta-proteina"),
  faltaCarbs: document.getElementById("falta-carbs"),
  faltaGrasas: document.getElementById("falta-grasas"),

  metaProteinaVer: document.getElementById("meta-proteina-ver"),
  metaCarbsVer: document.getElementById("meta-carbs-ver"),
  metaGrasasVer: document.getElementById("meta-grasas-ver"),

  estadoProteina: document.getElementById("estado-proteina"),
  estadoCarbs: document.getElementById("estado-carbs"),
  estadoGrasas: document.getElementById("estado-grasas"),

  formMetas: document.getElementById("form-metas"),
  metaProteinaInput: document.getElementById("meta-proteina"),
  metaCarbsInput: document.getElementById("meta-carbs"),
  metaGrasasInput: document.getElementById("meta-grasas"),

  formComida: document.getElementById("form-comida"),
  comidaNombre: document.getElementById("comida-nombre"),
  comidaProteina: document.getElementById("comida-proteina"),
  comidaCarbs: document.getElementById("comida-carbs"),
  comidaGrasas: document.getElementById("comida-grasas"),
  listaComidas: document.getElementById("lista-comidas"),
  chips: document.querySelectorAll(".chip"),

  formEjercicio: document.getElementById("form-ejercicio"),
  ejercicioSi: document.getElementById("ejercicio-si"),
  ejercicioNo: document.getElementById("ejercicio-no"),
  bloqueEntrenamiento: document.getElementById("bloque-entrenamiento"),
  grupoMuscular: document.getElementById("grupo-muscular"),
  subBrazos: document.getElementById("sub-brazos"),
  tiempoEntrenamiento: document.getElementById("tiempo-entrenamiento"),
  actividadRecreativa: document.getElementById("actividad-recreativa"),
  tiempoRecreativa: document.getElementById("tiempo-recreativa"),

  estadoEjercicio: document.getElementById("estado-ejercicio"),
  resumenEntrenamiento: document.getElementById("resumen-entrenamiento"),
  tiempoEntrenamientoVer: document.getElementById("tiempo-entrenamiento-ver"),
  resumenRecreativa: document.getElementById("resumen-recreativa"),
  tiempoRecreativaVer: document.getElementById("tiempo-recreativa-ver"),
  tiempoTotalVer: document.getElementById("tiempo-total-ver"),

  libretaLista: document.getElementById("libreta-lista"),
  btnMusicaRelax: document.getElementById("btn-musica-relax"),
  iconoMusica: document.getElementById("icono-musica"),
  volumenRelax: document.getElementById("volumen-relax"),
  importarMusica: document.getElementById("importar-musica"),
  toast: document.getElementById("toast"),
};

let state = loadState();
let toastTimeout = null;
let scrollRafId = null;
let splashHideTimeout = null;
let wasHidden = false;
let currentBlobUrl = null;

const relaxAudio = new Audio();
relaxAudio.loop = true;
relaxAudio.preload = "metadata";
relaxAudio.src = DEFAULT_AUDIO_SRC;
relaxAudio.volume = Math.min(1, Math.max(0, Number(els.volumenRelax?.value ?? 0.25)));

function syncMusicButtonUI(playing) {
  els.btnMusicaRelax?.classList.toggle("is-active", playing);
  els.btnMusicaRelax?.setAttribute("aria-pressed", String(playing));
  if (els.iconoMusica) {
    els.iconoMusica.textContent = playing ? "⏸️" : "🎵";
  }
}

async function toggleRelaxMusic() {
  if (!relaxAudio.src) {
    relaxAudio.src = DEFAULT_AUDIO_SRC;
  }

  if (relaxAudio.paused) {
    try {
      await relaxAudio.play();
      syncMusicButtonUI(true);
      showToast("Música relax activada");
    } catch {
      showToast("No se pudo reproducir el archivo de audio");
    }
  } else {
    relaxAudio.pause();
    syncMusicButtonUI(false);
    showToast("Música relax en pausa");
  }
}

function handleImportedAudioFile(file) {
  if (!file) return;
  if (currentBlobUrl) {
    URL.revokeObjectURL(currentBlobUrl);
  }
  currentBlobUrl = URL.createObjectURL(file);
  relaxAudio.src = currentBlobUrl;
  relaxAudio.currentTime = 0;
  relaxAudio
    .play()
    .then(() => {
      syncMusicButtonUI(true);
      showToast(`Reproduciendo: ${file.name}`);
    })
    .catch(() => {
      syncMusicButtonUI(false);
      showToast("Archivo cargado; pulsa reproducir");
    });
}

function playLogoAnimation(durationMs = 1550) {
  if (!els.introSplash) return;
  clearTimeout(splashHideTimeout);

  const animatedEls = els.introSplash.querySelectorAll(".intro-shard, .intro-canvas, .intro-bar span");
  animatedEls.forEach((el) => {
    el.style.animation = "none";
    void el.offsetWidth;
    el.style.animation = "";
  });

  els.introSplash.classList.remove("is-done");
  splashHideTimeout = setTimeout(() => {
    els.introSplash?.classList.add("is-done");
  }, durationMs);
}

function syncDockWithScroll() {
  if (!els.iconDock) return;
  const headerHeight = els.topHeader ? els.topHeader.offsetHeight : 60;
  const scrolledPastHeader = window.scrollY > headerHeight + 24;
  els.iconDock.classList.toggle("is-hidden", !scrolledPastHeader);
}

function updateScrollDepth() {
  scrollRafId = null;
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const rawDepth = maxScroll > 0 ? window.scrollY / maxScroll : 0;
  const depth = Math.min(1, Math.max(0, rawDepth));
  const easedDepth = Math.pow(depth, 1.15);
  document.documentElement.style.setProperty("--scroll-depth", easedDepth.toFixed(4));
}

function handleScroll() {
  syncDockWithScroll();
  if (!scrollRafId) {
    scrollRafId = requestAnimationFrame(updateScrollDepth);
  }
}

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(saved);
    return {
      nombre: typeof parsed.nombre === "string" ? parsed.nombre : "",
      metas: { ...DEFAULT_STATE.metas, ...(parsed.metas || {}) },
      comidas: Array.isArray(parsed.comidas) ? parsed.comidas : [],
      actividad: { ...DEFAULT_STATE.actividad, ...(parsed.actividad || {}) },
      media: { ...DEFAULT_STATE.media, ...(parsed.media || {}) },
      libreta: Array.isArray(parsed.libreta) ? parsed.libreta : [],
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    showToast("Límite de almacenamiento local alcanzado (prueba con imágenes más ligeras)");
  }
}

function showToast(msg) {
  if (!els.toast) return;
  els.toast.textContent = msg;
  els.toast.hidden = false;
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    els.toast.hidden = true;
  }, 2400);
}

function formatNum(n) {
  const rounded = Math.round(n * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

function getTotalesMacros() {
  return state.comidas.reduce(
    (acc, item) => {
      acc.proteina += item.proteina;
      acc.carbs += item.carbs;
      acc.grasas += item.grasas;
      return acc;
    },
    { proteina: 0, carbs: 0, grasas: 0 }
  );
}

function evaluarCumplimientoMetas(totales, metas) {
  const diffs = [
    totales.proteina - metas.proteina,
    totales.carbs - metas.carbs,
    totales.grasas - metas.grasas,
  ];
  const todosCumplidos =
    metas.proteina > 0 &&
    totales.proteina >= metas.proteina &&
    totales.carbs >= metas.carbs &&
    totales.grasas >= metas.grasas;

  const algunoPasado = diffs.some((d) => d > 0.5);

  if (todosCumplidos && !algunoPasado) {
    return { label: "Meta alcanzada", cls: "status-pill--ok" };
  }
  if (algunoPasado) {
    return { label: "Te pasaste en algún macro", cls: "status-pill--over" };
  }
  return { label: "Te faltó / En progreso", cls: "" };
}

function upsertTodayNotebookEntry({ notify = false } = {}) {
  const fechaKey = getTodayKey();
  const fechaTexto = getTodayLabel();
  const totales = getTotalesMacros();
  const metas = { ...state.metas };
  const estado = evaluarCumplimientoMetas(totales, metas);
  const nombre = (state.nombre || "").trim() || "Sin nombre";

  const idx = state.libreta.findIndex((entry) => entry.fechaKey === fechaKey);
  if (idx >= 0) {
    state.libreta[idx] = {
      ...state.libreta[idx],
      fechaTexto,
      nombre,
      metas,
      totales,
      estadoMeta: estado.label,
      estadoCls: estado.cls,
    };
  } else {
    state.libreta.unshift({
      fechaKey,
      fechaTexto,
      nombre,
      metas,
      totales,
      estadoMeta: estado.label,
      estadoCls: estado.cls,
      comentario: "",
      fotoDia: "",
    });
  }

  saveState();
  renderLibreta();
  if (notify) showToast("Libreta diaria actualizada");
}

function renderFecha() {
  if (els.fechaActual) {
    els.fechaActual.textContent = `Hoy • ${getTodayLabel()}`;
  }
  if (els.nombreUsuario) {
    els.nombreUsuario.value = state.nombre || "";
  }
}

function agregarComida(nombre, p, c, g) {
  const prot = Math.max(0, Number(p) || 0);
  const carbs = Math.max(0, Number(c) || 0);
  const grasas = Math.max(0, Number(g) || 0);

  if (prot === 0 && carbs === 0 && grasas === 0) {
    showToast("Ingresa al menos algún gramo de macro");
    return;
  }

  state.comidas.push({
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()),
    nombre: nombre.trim() || "Comida rápida",
    proteina: prot,
    carbs,
    grasas,
  });

  saveState();
  renderAll();
  upsertTodayNotebookEntry();
  showToast(`Sumado: +${formatNum(prot)}g proteína`);
}

function syncSubBrazos() {
  const esBrazos = els.grupoMuscular.value === "brazos";
  els.subBrazos.hidden = !esBrazos;
  if (!esBrazos) {
    const checked = els.formEjercicio.querySelector('input[name="detalle-brazos"]:checked');
    if (checked) checked.checked = false;
  }
}

function syncBloqueEntrenamiento() {
  const entreno = els.ejercicioSi.checked;
  els.bloqueEntrenamiento.disabled = !entreno;
  if (!entreno) {
    els.grupoMuscular.value = "";
    els.tiempoEntrenamiento.value = "0";
    els.subBrazos.hidden = true;
    const checked = els.formEjercicio.querySelector('input[name="detalle-brazos"]:checked');
    if (checked) checked.checked = false;
  }
}

function renderMacros() {
  const totales = getTotalesMacros();
  const metas = state.metas;
  const kcal = Math.round(totales.proteina * 4 + totales.carbs * 4 + totales.grasas * 9);
  els.totalKcal.textContent = String(kcal);

  const configMacro = [
    {
      actual: totales.proteina,
      meta: metas.proteina,
      actualEl: els.actualProteina,
      faltaEl: els.faltaProteina,
      metaEl: els.metaProteinaVer,
      estadoEl: els.estadoProteina,
      progressEl: els.progresoProteina,
    },
    {
      actual: totales.carbs,
      meta: metas.carbs,
      actualEl: els.actualCarbs,
      faltaEl: els.faltaCarbs,
      metaEl: els.metaCarbsVer,
      estadoEl: els.estadoCarbs,
      progressEl: els.progresoCarbs,
    },
    {
      actual: totales.grasas,
      meta: metas.grasas,
      actualEl: els.actualGrasas,
      faltaEl: els.faltaGrasas,
      metaEl: els.metaGrasasVer,
      estadoEl: els.estadoGrasas,
      progressEl: els.progresoGrasas,
    },
  ];

  for (const m of configMacro) {
    const falta = Math.max(0, m.meta - m.actual);
    const pct = m.meta > 0 ? Math.round((m.actual / m.meta) * 100) : 0;

    m.actualEl.textContent = formatNum(m.actual);
    m.faltaEl.textContent = formatNum(falta);
    m.metaEl.textContent = formatNum(m.meta);
    m.estadoEl.textContent = `${pct}%`;

    m.progressEl.max = Math.max(1, m.meta);
    m.progressEl.value = Math.min(m.actual, Math.max(1, m.meta));
  }
}

function renderMediaSlots() {
  const slots = [
    { key: "macro-proteina", previewId: "preview-macro-proteina", emptyText: "Sin imagen de proteína" },
    { key: "macro-carbs", previewId: "preview-macro-carbs", emptyText: "Sin imagen de carbs" },
    { key: "macro-grasas", previewId: "preview-macro-grasas", emptyText: "Sin imagen de grasas" },
    { key: "actividad-foto", previewId: "preview-actividad-foto", emptyText: "Sin foto de entrenamiento" },
  ];

  for (const slot of slots) {
    const container = document.getElementById(slot.previewId);
    if (!container) continue;
    container.innerHTML = "";

    const src = state.media?.[slot.key];
    if (src) {
      const img = document.createElement("img");
      img.src = src;
      img.alt = `Imagen de ${slot.key}`;
      container.appendChild(img);
    } else {
      const span = document.createElement("span");
      span.className = "media-slot__placeholder";
      span.textContent = slot.emptyText;
      container.appendChild(span);
    }
  }
}

function bindMediaUpload(inputId, mediaKey) {
  const input = document.getElementById(inputId);
  if (!input) return;

  input.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      state.media[mediaKey] = String(reader.result || "");
      saveState();
      renderMediaSlots();
      showToast("Imagen agregada");
    };
    reader.readAsDataURL(file);
    input.value = "";
  });
}

function renderComidas() {
  els.listaComidas.innerHTML = "";

  if (state.comidas.length === 0) {
    const li = document.createElement("li");
    li.className = "meal-list__empty";
    li.textContent = "Aún no has registrado comidas hoy.";
    els.listaComidas.appendChild(li);
    return;
  }

  for (const item of state.comidas) {
    const li = document.createElement("li");
    li.className = "meal-item";

    const texto = document.createElement("span");
    texto.textContent = `${item.nombre} — ${formatNum(item.proteina)}g P | ${formatNum(item.carbs)}g C | ${formatNum(item.grasas)}g G`;

    const btnBorrar = document.createElement("button");
    btnBorrar.type = "button";
    btnBorrar.className = "chip";
    btnBorrar.textContent = "Quitar";
    btnBorrar.addEventListener("click", () => {
      state.comidas = state.comidas.filter((c) => c.id !== item.id);
      saveState();
      renderAll();
      upsertTodayNotebookEntry();
      showToast("Comida eliminada");
    });

    li.append(texto, btnBorrar);
    els.listaComidas.appendChild(li);
  }
}

function renderActividad() {
  const act = state.actividad;

  if (act.hizoEjercicio === "si") {
    els.estadoEjercicio.textContent = "Entrenó hoy";
    let zona = act.grupoMuscular ? act.grupoMuscular.toUpperCase() : "Sin especificar";
    if (act.grupoMuscular === "brazos" && act.detalleBrazos) {
      zona = `BRAZOS (${act.detalleBrazos.toUpperCase()})`;
    }
    els.resumenEntrenamiento.textContent = zona;
    els.tiempoEntrenamientoVer.textContent = String(act.tiempoEntrenamiento);
  } else if (act.hizoEjercicio === "no") {
    els.estadoEjercicio.textContent = "Día de descanso";
    els.resumenEntrenamiento.textContent = "Descanso";
    els.tiempoEntrenamientoVer.textContent = "0";
  } else {
    els.estadoEjercicio.textContent = "Sin registrar";
    els.resumenEntrenamiento.textContent = "-";
    els.tiempoEntrenamientoVer.textContent = "0";
  }

  const recTexto =
    act.actividadRecreativa && act.actividadRecreativa !== "ninguna"
      ? act.actividadRecreativa
      : "Ninguna";
  els.resumenRecreativa.textContent = recTexto;
  els.tiempoRecreativaVer.textContent = String(act.tiempoRecreativa);

  const totalMin = (Number(act.tiempoEntrenamiento) || 0) + (Number(act.tiempoRecreativa) || 0);
  els.tiempoTotalVer.textContent = String(totalMin);
}

function renderLibreta() {
  if (!els.libretaLista) return;
  els.libretaLista.innerHTML = "";

  if (!state.libreta.length) {
    const empty = document.createElement("p");
    empty.className = "meal-list__empty";
    empty.textContent = "Aún no hay entradas en la libreta.";
    els.libretaLista.appendChild(empty);
    return;
  }

  for (const entry of state.libreta) {
    const article = document.createElement("article");
    article.className = "notebook-entry";

    const top = document.createElement("div");
    top.className = "notebook-entry__top";

    const fechaEl = document.createElement("span");
    fechaEl.className = "notebook-date";
    fechaEl.textContent = `Fecha: ${entry.fechaTexto} — ${entry.nombre}`;

    const pill = document.createElement("span");
    pill.className = `status-pill ${entry.estadoCls || ""}`;
    pill.textContent = entry.estadoMeta;

    top.append(fechaEl, pill);

    const metaBox = document.createElement("div");
    metaBox.className = "notebook-meta";

    const pMetas = document.createElement("p");
    pMetas.textContent = `Metas: ${formatNum(entry.metas.proteina)}g P | ${formatNum(entry.metas.carbs)}g C | ${formatNum(entry.metas.grasas)}g G`;

    const pHoy = document.createElement("p");
    pHoy.textContent = `Macros del día: ${formatNum(entry.totales.proteina)}g P | ${formatNum(entry.totales.carbs)}g C | ${formatNum(entry.totales.grasas)}g G`;

    metaBox.append(pMetas, pHoy);

    const photoBox = document.createElement("div");
    photoBox.className = "notebook-photo";
    if (entry.fotoDia) {
      const img = document.createElement("img");
      img.src = entry.fotoDia;
      img.alt = `Foto del día ${entry.fechaTexto}`;
      photoBox.appendChild(img);
    }

    const controls = document.createElement("div");
    controls.className = "media-slot__controls";

    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = "image/*";
    fileInput.hidden = true;

    const btnFoto = document.createElement("button");
    btnFoto.type = "button";
    btnFoto.className = "mini-btn";
    btnFoto.textContent = entry.fotoDia ? "📷 Cambiar foto (1/día)" : "📷 Agregar foto (1 máx.)";
    btnFoto.addEventListener("click", () => fileInput.click());

    fileInput.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        entry.fotoDia = String(reader.result || "");
        saveState();
        renderLibreta();
        showToast("Foto del día guardada (1 por día)");
      };
      reader.readAsDataURL(file);
    });

    controls.append(btnFoto, fileInput);

    if (entry.fotoDia) {
      const btnQuitarFoto = document.createElement("button");
      btnQuitarFoto.type = "button";
      btnQuitarFoto.className = "mini-btn mini-btn--danger";
      btnQuitarFoto.textContent = "Quitar foto";
      btnQuitarFoto.addEventListener("click", () => {
        entry.fotoDia = "";
        saveState();
        renderLibreta();
        showToast("Foto del día quitada");
      });
      controls.appendChild(btnQuitarFoto);
    }

    const commentField = document.createElement("div");
    commentField.className = "field";

    const labelComment = document.createElement("label");
    labelComment.textContent = "Comentario del día";

    const textarea = document.createElement("textarea");
    textarea.placeholder = "Escribe tu comentario del día...";
    textarea.value = entry.comentario || "";
    textarea.addEventListener("input", () => {
      entry.comentario = textarea.value;
      saveState();
    });

    commentField.append(labelComment, textarea);
    article.append(top, metaBox, photoBox, controls, commentField);
    els.libretaLista.appendChild(article);
  }
}

function syncInputsFromState() {
  els.metaProteinaInput.value = state.metas.proteina;
  els.metaCarbsInput.value = state.metas.carbs;
  els.metaGrasasInput.value = state.metas.grasas;

  const act = state.actividad;
  els.ejercicioSi.checked = act.hizoEjercicio === "si";
  els.ejercicioNo.checked = act.hizoEjercicio === "no";
  syncBloqueEntrenamiento();

  if (act.hizoEjercicio === "si") {
    els.grupoMuscular.value = act.grupoMuscular || "";
    els.tiempoEntrenamiento.value = String(act.tiempoEntrenamiento || 0);
    syncSubBrazos();
    if (act.grupoMuscular === "brazos" && act.detalleBrazos) {
      const radioBrazos = els.formEjercicio.querySelector(
        `input[name="detalle-brazos"][value="${act.detalleBrazos}"]`
      );
      if (radioBrazos) radioBrazos.checked = true;
    }
  }

  els.actividadRecreativa.value = act.actividadRecreativa || "ninguna";
  els.tiempoRecreativa.value = String(act.tiempoRecreativa || 0);
}

function renderAll() {
  renderMacros();
  renderComidas();
  renderActividad();
  renderMediaSlots();
  renderLibreta();
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    wasHidden = true;
  } else if (wasHidden) {
    wasHidden = false;
    playLogoAnimation(1400);
  }
});

window.addEventListener("scroll", handleScroll, { passive: true });
window.addEventListener("resize", handleScroll, { passive: true });

els.nombreUsuario?.addEventListener("input", () => {
  state.nombre = els.nombreUsuario.value;
  saveState();
  upsertTodayNotebookEntry();
});

els.formMetas.addEventListener("submit", (e) => {
  e.preventDefault();
  state.metas = {
    proteina: Math.max(0, Number(els.metaProteinaInput.value) || 0),
    carbs: Math.max(0, Number(els.metaCarbsInput.value) || 0),
    grasas: Math.max(0, Number(els.metaGrasasInput.value) || 0),
  };
  saveState();
  renderMacros();
  upsertTodayNotebookEntry();
  showToast("Metas guardadas");
});

els.formComida.addEventListener("submit", (e) => {
  e.preventDefault();
  agregarComida(
    els.comidaNombre.value,
    els.comidaProteina.value,
    els.comidaCarbs.value,
    els.comidaGrasas.value
  );
  els.formComida.reset();
  els.comidaProteina.focus();
});

els.chips.forEach((chip) => {
  chip.addEventListener("click", () => {
    const label = chip.textContent.replace(/^\+\S+\s*/, "").trim();
    agregarComida(
      label,
      chip.dataset.quickP,
      chip.dataset.quickC,
      chip.dataset.quickG
    );
  });
});

els.ejercicioSi.addEventListener("change", syncBloqueEntrenamiento);
els.ejercicioNo.addEventListener("change", syncBloqueEntrenamiento);
els.grupoMuscular.addEventListener("change", syncSubBrazos);

els.formEjercicio.addEventListener("submit", (e) => {
  e.preventDefault();
  const checkedEj = els.formEjercicio.querySelector('input[name="hizo-ejercicio"]:checked');
  const hizoEjercicio = checkedEj ? checkedEj.value : null;

  if (!hizoEjercicio) {
    showToast("Selecciona si entrenaste o tuviste descanso");
    return;
  }

  const grupoMuscular = hizoEjercicio === "si" ? els.grupoMuscular.value : "";
  const checkedBrazos =
    hizoEjercicio === "si" && grupoMuscular === "brazos"
      ? els.formEjercicio.querySelector('input[name="detalle-brazos"]:checked')
      : null;

  state.actividad = {
    hizoEjercicio,
    grupoMuscular,
    detalleBrazos: checkedBrazos ? checkedBrazos.value : "",
    tiempoEntrenamiento: hizoEjercicio === "si" ? Number(els.tiempoEntrenamiento.value) || 0 : 0,
    actividadRecreativa: els.actividadRecreativa.value,
    tiempoRecreativa: Number(els.tiempoRecreativa.value) || 0,
  };

  saveState();
  renderActividad();
  upsertTodayNotebookEntry();
  showToast("Actividad guardada");
});

els.btnReiniciarDia.addEventListener("click", () => {
  state.comidas = [];
  state.actividad = structuredClone(DEFAULT_STATE.actividad);
  saveState();
  syncInputsFromState();
  renderAll();
  upsertTodayNotebookEntry();
  showToast("Nuevo día listo");
});

els.btnGuardarLibreta?.addEventListener("click", () => {
  upsertTodayNotebookEntry({ notify: true });
  document.getElementById("libreta")?.scrollIntoView({ behavior: "smooth" });
});

els.btnSincronizarLibreta?.addEventListener("click", () => {
  upsertTodayNotebookEntry({ notify: true });
});

document.querySelectorAll("[data-clear-media]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const key = btn.dataset.clearMedia;
    if (key && key in state.media) {
      state.media[key] = "";
      saveState();
      renderMediaSlots();
      showToast("Imagen quitada");
    }
  });
});

bindMediaUpload("img-macro-proteina", "macro-proteina");
bindMediaUpload("img-macro-carbs", "macro-carbs");
bindMediaUpload("img-macro-grasas", "macro-grasas");
bindMediaUpload("img-actividad-foto", "actividad-foto");

els.importarMusica?.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  handleImportedAudioFile(file);
  e.target.value = "";
});

els.btnMusicaRelax?.addEventListener("click", toggleRelaxMusic);
els.volumenRelax?.addEventListener("input", () => {
  relaxAudio.volume = Math.min(1, Math.max(0, Number(els.volumenRelax.value) || 0));
});

renderFecha();
syncInputsFromState();
renderAll();
upsertTodayNotebookEntry();
syncDockWithScroll();
updateScrollDepth();
playLogoAnimation(1900);