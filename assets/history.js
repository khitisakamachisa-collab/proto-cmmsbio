/* =========================================================
   CMMS Biomédico · historial, notas, versiones y guía visual
   ========================================================= */

const HISTORY_KEY = "cmms_biomedico_historial_v1";
const NOTES_KEY = "cmms_biomedico_notas_v1";

const ACTION_META = {
  create: { label: "Creación", icon: "create", cls: "create" },
  update: { label: "Edición", icon: "update", cls: "update" },
  delete: { label: "Eliminación", icon: "delete", cls: "delete" },
  import: { label: "Importación", icon: "import", cls: "import" },
  export: { label: "Exportación", icon: "export", cls: "export" },
  reset: { label: "Restablecimiento", icon: "reset", cls: "system" },
  note: { label: "Nota", icon: "note", cls: "note" },
  document: { label: "Documento", icon: "description", cls: "note" },
  system: { label: "Hito", icon: "system", cls: "system" }
};

const CHANGELOG = [
  {
    version: "0.6",
    date: "2026-12-06",
    title: "Rutas de almacenamiento y campos de imagen protegidos",
    changes: [
      "Configuración → Rutas de Almacenamiento muestra la convención uploads/ por entidad y sus reglas.",
      "Los documentos guardan su ruta relativa y actualizan un .meta.json simulado en localStorage.",
      "El tipo «Otro» permite nombre personalizado y cada documento tiene una acción de carpeta para ver o copiar su ruta.",
      "Se añadió assets/img/faltante.svg y el detalle indica ruta, tamaño y formatos esperados cuando falta QR, fotografía o etiqueta.",
      "QR, fotografía y etiqueta/placa se cargan solo con «Subir imagen»; la ruta es de solo lectura y se asigna automáticamente.",
      "Se mantiene la compatibilidad con las imágenes de demostración assets/img/*-demo.svg.",
      "La portada se renombró de Inicio.html a index.html y el menú lateral apunta a la nueva ruta."
    ]
  },
  {
    version: "0.5.1",
    date: "2026-12-06",
    title: "Coherencia de nombres entre páginas y Excel",
    changes: [
      "Renombrado index.html a Equipos.html para que coincida con Repuestos.html.",
      "Renombrado Equipos_CMMS_Biomedico.xlsx a Equipos.xlsx y actualizadas las referencias del proyecto.",
      "Verificados los 14 enlaces del menú, el CRUD de equipos y la navegación desde cualquier página."
    ]
  },
  {
    version: "0.5",
    date: "2026-12-06",
    title: "Navegación completa, ayuda contextual y temas",
    changes: [
      "Menú lateral plano con 14 módulos y Bitácora separada al final.",
      "Encabezado uniforme con icono de ayuda contextual: descripción, propósito y limitaciones.",
      "Pestañas internas en todas las páginas y módulos marcados como «en construcción».",
      "Sistema de 6 temas visuales (Claro, Off White, Midgray, Nordic, Oscuro y Ubuntu) persistente.",
      "Menú hamburguesa y barra móvil; la barra lateral se convierte en panel deslizante.",
      "Convención de carpetas uploads/, plantillas de importación y metadatos .meta.json."
    ]
  },
  {
    version: "0.4",
    date: "2026-12-05",
    title: "Shell retráctil, medios y documentos",
    changes: [
      "Menú lateral retráctil con modo de solo iconos, tooltips y estado persistente.",
      "Icono de la vista actual antes del título de cada página.",
      "Documentos por equipo con carga, apertura en pestaña nueva, descarga y eliminación.",
      "Miniaturas de QR, fotografía y etiqueta/matrícula con marcadores cuando no hay imagen.",
      "Campos nuevos: EMDN, fecha y límites EOS, empresa proveedora, contacto principal, técnico responsable y datos DICOM.",
      "Encabezados de grupo en negrita y mejoras de detalle. Diccionario ampliado a 68 campos."
    ]
  },
  {
    version: "0.3",
    date: "2026-12-05",
    title: "Guía visual, historial y datos externos",
    changes: [
      "Tipografía Inter y set de iconos Material Symbols Rounded de Google Fonts.",
      "Vista «Historial y guía» con actividad automática, notas y versiones.",
      "Guía de tipografía, tamaños, colores, iconos, espaciados y componentes.",
      "Exportación a Excel, importación desde Excel/CSV y archivo de datos externo.",
      "Formulario con navegación lateral por categorías y scroll interno corregido."
    ]
  },
  {
    version: "0.2",
    date: "2026-12-04",
    title: "Catálogo y diccionario",
    changes: [
      "CRUD completo con validación de obligatorios y código interno único.",
      "Panel de detalle agrupado por las 10 categorías del esquema.",
      "Diccionario de datos con los 58 campos y búsqueda por texto.",
      "Filtros por estado, criticidad y categoría; persistencia en localStorage."
    ]
  },
  {
    version: "0.1",
    date: "2026-12-04",
    title: "Primer bosquejo",
    changes: [
      "Lectura de la pestaña Equipo de CMMS_Biomedico.xlsx.",
      "9 equipos de ejemplo derivados del esquema y del dashboard.",
      "Identidad visual sobria con acento teal y tarjetas blancas."
    ]
  }
];

let histItems = [];
let notes = [];
let historyTab = "actividad";
let historyFilter = "todos";

/* ---------- Persistencia ---------- */
function histSeed() {
  return [
    {
      id: uuid(), type: "system", at: "2026-12-05T11:20:00",
      title: "Menú retráctil y documentos por equipo",
      detail: "Se añadió navegación de solo iconos, medios de identificación, EMDN, EOS y gestión de documentos adjuntos.",
      icon: "attach_file"
    },
    {
      id: uuid(), type: "system", at: "2026-12-05T10:40:00",
      title: "Guía visual e historial incorporados",
      detail: "Se añadió tipografía Inter, iconos Material Symbols Rounded, bitácora de acciones y guía de estilo.",
      icon: "palette"
    },
    {
      id: uuid(), type: "system", at: "2026-12-05T10:25:00",
      title: "Exportación e importación de datos",
      detail: "El catálogo puede descargarse a Excel y volver a cargarse desde Excel o CSV.",
      icon: "download"
    },
    {
      id: uuid(), type: "system", at: "2026-12-05T10:10:00",
      title: "Formulario corregido",
      detail: "Scroll interno y navegación por categorías habilitados en el alta y la edición.",
      icon: "edit_note"
    },
    {
      id: uuid(), type: "create", at: "2026-12-04T09:00:00",
      title: "Prototipo creado con 9 equipos de ejemplo",
      detail: "Catálogo inicial, diccionario de 58 campos y navegación general.",
      icon: "add_circle"
    }
  ];
}

function noteSeed() {
  return [
    {
      id: uuid(), tag: "Cambio mayor", at: "2026-12-05T10:30:00",
      title: "Conectar el prototipo con el backend real",
      text: "Definir API, autenticación y roles. El formulario ya refleja el esquema; falta persistencia compartida y control de permisos por sede."
    },
    {
      id: uuid(), tag: "Pendiente", at: "2026-12-05T10:05:00",
      title: "Validar el diccionario con el área biomédica",
      text: "Revisar obligatoriedad, reglas y fases MVP/Extendido con los responsables de equipo médico antes de implementar."
    },
    {
      id: uuid(), tag: "Idea", at: "2026-12-04T16:20:00",
      title: "Órdenes de trabajo desde la ficha del equipo",
      text: "Agregar una pestaña de historial de mantenimiento, calibraciones y eventos por equipo, enlazada al módulo de OT."
    }
  ];
}

function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) { histItems = parsed; return; }
    }
  } catch (e) { /* sin almacenamiento */ }
  histItems = histSeed();
  saveHistory();
}
function saveHistory() {
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(histItems)); } catch (e) { /* solo lectura */ }
}
function loadNotes() {
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) { notes = parsed; return; }
    }
  } catch (e) { /* sin almacenamiento */ }
  notes = noteSeed();
  saveNotes();
}
function saveNotes() {
  try { localStorage.setItem(NOTES_KEY, JSON.stringify(notes)); } catch (e) { /* solo lectura */ }
}

/* ---------- Registro ---------- */
function logAction(type, title, detail, icon) {
  const meta = ACTION_META[type] || ACTION_META.system;
  histItems.unshift({
    id: uuid(),
    type: type,
    at: nowStamp(),
    title: title,
    detail: detail || "",
    icon: icon || meta.icon
  });
  if (histItems.length > 400) histItems.length = 400;
  saveHistory();
  if (document.getElementById("activityList")) {
    fillHistoryFilter();
    renderHistorySummary();
    renderActivity();
  }
}

/* ---------- Actividad ---------- */
function renderHistorySummary() {
  const el = document.getElementById("historySummary");
  if (!el) return;
  const created = histItems.filter(function (h) { return h.type === "create"; }).length;
  const edited = histItems.filter(function (h) { return h.type === "update"; }).length;
  const last = histItems[0];
  el.innerHTML =
    '<span class="chip"><b>' + histItems.length + '</b> acciones registradas</span>' +
    '<span class="chip"><b>' + created + '</b> creaciones</span>' +
    '<span class="chip"><b>' + edited + '</b> ediciones</span>' +
    '<span class="chip"><b>' + notes.length + '</b> notas</span>' +
    '<span class="chip">Última: <b>' + (last ? esc(fmtDateTime(last.at)) : "—") + '</b></span>';
}

function renderActivity() {
  const list = document.getElementById("activityList");
  if (!list) return;
  const filtered = historyFilter === "todos"
    ? histItems
    : histItems.filter(function (h) { return h.type === historyFilter; });

  document.getElementById("historyCount").textContent = filtered.length + " de " + histItems.length + " acciones";

  list.innerHTML = filtered.length ? filtered.map(function (h) {
    const meta = ACTION_META[h.type] || ACTION_META.system;
    return '<div class="act">' +
      '<div class="act-icon ' + meta.cls + '"><span class="ic material-symbols-rounded">' + esc(h.icon || meta.icon) + '</span></div>' +
      '<div class="act-main">' +
        '<div class="act-title">' + esc(h.title) + '</div>' +
        (h.detail ? '<div class="act-detail">' + esc(h.detail) + '</div>' : "") +
      '</div>' +
      '<div class="act-meta"><b>' + esc(meta.label) + '</b>' + esc(fmtDateTime(h.at)) + '</div>' +
    '</div>';
  }).join("") :
    '<div class="empty"><span class="ic material-symbols-rounded">history</span><h3>Sin actividad para este filtro</h3><p>Las acciones sobre equipos, notas y archivos se registran aquí automáticamente.</p></div>';
}

function fillHistoryFilter() {
  const sel = document.getElementById("historyFilter");
  if (!sel) return;
  const present = {};
  histItems.forEach(function (h) { present[h.type] = true; });
  const opts = [{ id: "todos", label: "Toda la actividad" }].concat(
    Object.keys(ACTION_META).filter(function (k) { return present[k]; }).map(function (k) {
      return { id: k, label: ACTION_META[k].label };
    })
  );
  sel.innerHTML = opts.map(function (o) {
    return '<option value="' + o.id + '"' + (historyFilter === o.id ? " selected" : "") + ">" + esc(o.label) + "</option>";
  }).join("");
}

/* ---------- Notas ---------- */
function tagClass(tag) {
  const map = { "Pendiente": "pendiente", "Idea": "idea", "Decisión": "decision", "Cambio mayor": "cambio", "Guía": "guia" };
  return map[tag] || "guia";
}
function renderNotes() {
  const el = document.getElementById("notesList");
  if (!el) return;
  el.innerHTML = notes.length ? notes.map(function (n) {
    return '<div class="note-item">' +
      '<div class="note-head"><div class="note-title">' + esc(n.title) + '</div>' +
        '<span class="mini-badge ' + tagClass(n.tag) + '">' + esc(n.tag) + '</span></div>' +
      '<div class="note-text">' + esc(n.text) + '</div>' +
      '<div class="note-foot"><span>' + esc(fmtDateTime(n.at)) + '</span>' +
        '<button class="note-del" data-note-del="' + esc(n.id) + '">Eliminar</button></div>' +
    '</div>';
  }).join("") :
    '<div class="card"><div class="empty"><span class="ic material-symbols-rounded">note</span><h3>Sin notas todavía</h3><p>Agrega pendientes, ideas o decisiones para la siguiente iteración.</p></div></div>';
}

function addNote(e) {
  e.preventDefault();
  const title = document.getElementById("noteTitle").value.trim();
  const text = document.getElementById("noteText").value.trim();
  const tag = document.getElementById("noteTag").value;
  if (!title || !text) { toast("Completa el título y el detalle de la nota"); return; }
  notes.unshift({ id: uuid(), tag: tag, at: nowStamp(), title: title, text: text });
  saveNotes();
  renderNotes();
  renderHistorySummary();
  logAction("note", "Nota agregada: " + title, "Tipo: " + tag + ".", "note_add");
  e.target.reset();
  toast("Nota guardada");
}

function deleteNote(id) {
  const note = notes.find(function (n) { return n.id === id; });
  if (!note) return;
  askConfirm({
    title: "Eliminar nota",
    message: "Se eliminará la nota <strong>" + esc(note.title) + "</strong>.",
    confirmLabel: "Eliminar nota",
    onConfirm: function () {
      notes = notes.filter(function (n) { return n.id !== id; });
      saveNotes();
      renderNotes();
      renderHistorySummary();
      logAction("note", "Nota eliminada: " + note.title, "La nota se quitó de la lista.", "delete");
      toast("Nota eliminada");
    }
  });
}

/* ---------- Versiones ---------- */
function renderChangelog() {
  const version = document.getElementById("currentVersion");
  const list = document.getElementById("changelogList");
  if (!version || !list) return;
  version.textContent = "v" + CHANGELOG[0].version;
  list.innerHTML = CHANGELOG.map(function (v) {
    return '<div class="change-item">' +
      '<div class="change-head"><span>v' + esc(v.version) + " · " + esc(v.title) + '</span><span class="change-date">' + esc(fmtDate(v.date)) + '</span></div>' +
      '<ul class="change-list">' + v.changes.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul>" +
    '</div>';
  }).join("");
}

/* ---------- Guía de estilo ---------- */
function typeRow(label, sample, size, weight, line) {
  return '<div class="type-row">' +
    '<span class="type-sample" style="font-size:' + size + 'px;font-weight:' + weight + (line ? ";line-height:" + line : "") + '">' + sample + '</span>' +
    '<span class="type-meta">' + label + " · " + size + "px / " + weight + '</span></div>';
}
function swatch(name, value, varName) {
  return '<div class="swatch"><div class="swatch-color" style="background:' + value + '"></div>' +
    '<div class="swatch-label"><b>' + name + '</b><code>' + (varName || value) + '</code></div></div>';
}
function iconCell(name) {
  return '<div class="icon-cell"><span class="material-symbols-rounded">' + name + '</span><span class="lbl">' + name.replace(/_/g, " ") + '</span></div>';
}
function renderGuide() {
  const el = document.getElementById("guideContent");
  if (!el) return;

  const typeRows =
    typeRow("H1 · título de página", "Catálogo de equipos", 24, 650, 1.2) +
    typeRow("H2 · detalle", "Ventilador mecánico", 19, 650, 1.25) +
    typeRow("H3 · sección", "Identificación", 13.3, 650) +
    typeRow("Cuerpo base", "Administra el parque tecnológico de la institución.", 14, 400, 1.5) +
    typeRow("Tabla", "Ventilador mecánico · BIO-UCI-0001", 12.6, 400) +
    typeRow("Etiqueta de campo", "Código interno", 11.8, 600) +
    typeRow("Microtexto / ayuda", "Único y no reutilizable ni tras la baja", 10.4, 400) +
    typeRow("Eyebrow / tabla", "INVENTARIO BIOMÉDICO", 10, 650);

  const colors =
    swatch("Fondo", "#f4f6f8", "--bg") +
    swatch("Superficie", "#ffffff", "--surface") +
    swatch("Texto", "#16202a", "--text") +
    swatch("Texto secundario", "#68737f", "--muted") +
    swatch("Acento", "#0e6b60", "--accent") +
    swatch("Acento suave", "#e9f4f2", "--accent-soft") +
    swatch("Peligro", "#b42318", "--danger") +
    swatch("Éxito", "#067647", "--ok") +
    swatch("Advertencia", "#b54708", "--warn") +
    swatch("Información", "#175cd3", "--blue") +
    swatch("Borde", "#e4e8ee", "--border") +
    swatch("Borde fuerte", "#d5dce5", "--border-2");

  el.innerHTML =
    '<div class="guide-grid">' +

      '<div class="guide-card span-2">' +
        '<h3>Tipografía</h3>' +
        '<p><b>Inter</b> (Google Fonts), variable de 400 a 700. Se usa para toda la interfaz; los números de tabla y códigos usan <code>ui-monospace</code>. Escala observada en el prototipo:</p>' +
        '<div class="specimen">' + typeRows + '</div>' +
        '<p style="margin-bottom:0">Pesos usados: <b>400</b> lectura, <b>550</b> botones, <b>600</b> etiquetas y nombres, <b>650</b> títulos y cifras. Interlineado 1.5 en texto corrido y 1.2–1.3 en títulos.</p>' +
      '</div>' +

      '<div class="guide-card">' +
        '<h3>Iconografía</h3>' +
        '<p><b>Material Symbols Rounded</b> (Google Fonts), eje óptico 24, peso 400; en el ítem activo se usa peso 500 y relleno 1.</p>' +
        '<div class="icon-grid">' +
          iconCell("monitor_heart") + iconCell("grid_view") + iconCell("menu_book") + iconCell("history") + iconCell("add") +
          iconCell("search") + iconCell("upload") + iconCell("download") + iconCell("visibility") + iconCell("edit") +
          iconCell("delete") + iconCell("filter_alt") + iconCell("inventory_2") + iconCell("monitoring") + iconCell("warning") +
          iconCell("check_circle") + iconCell("note") + iconCell("palette") + iconCell("database") + iconCell("calendar_month") +
          iconCell("attach_file") + iconCell("folder_open") + iconCell("description") + iconCell("photo_camera") + iconCell("qr_code_2") +
          iconCell("badge") + iconCell("chevron_left") +
        '</div>' +
        '<div class="size-list" style="margin-top:12px">' +
          '<div class="size-row"><span>14 px</span><span class="size-bar" style="width:14px"></span><span>Indicadores dentro de texto y tablas.</span></div>' +
          '<div class="size-row"><span>16 px</span><span class="size-bar" style="width:16px"></span><span>Buscador y avisos.</span></div>' +
          '<div class="size-row"><span>18 px</span><span class="size-bar" style="width:18px"></span><span>Botones, acciones de fila y navegación.</span></div>' +
          '<div class="size-row"><span>22 px</span><span class="size-bar" style="width:22px"></span><span>Marca y encabezados especiales.</span></div>' +
          '<div class="size-row"><span>36 px</span><span class="size-bar" style="width:36px"></span><span>Estados vacíos.</span></div>' +
        '</div>' +
      '</div>' +

      '<div class="guide-card">' +
        '<h3>Color</h3>' +
        '<p>Base neutra fría con un único acento teal. Los colores semánticos se reservan para estado, criticidad y riesgo. La paleta se define con variables CSS y cambia completa al elegir uno de los <b>6 temas</b>: Claro, Off White, Midgray, Nordic, Oscuro y Ubuntu.</p>' +
        '<div class="swatches">' + colors + '</div>' +
      '</div>' +

      '<div class="guide-card">' +
        '<h3>Temas del shell</h3>' +
        '<p>El selector vive en el pie de la barra lateral y guarda la elección en <code>cmms_biomedico_theme_v1</code>. Cada tema redefine fondo, superficie, texto, bordes, acento y colores semánticos.</p>' +
        '<div class="component-row">' +
          '<span class="badge b-gray">Claro</span>' +
          '<span class="badge b-gray">Off White</span>' +
          '<span class="badge b-gray">Midgray</span>' +
          '<span class="badge b-gray">Nordic</span>' +
          '<span class="badge b-gray">Oscuro</span>' +
          '<span class="badge b-gray">Ubuntu</span>' +
        '</div>' +
        '<p style="margin:10px 0 0">Las variables están en <code>assets/shell.css</code> bajo <code>html[data-theme="…"]</code>.</p>' +
      '</div>' +

      '<div class="guide-card">' +
        '<h3>Espaciado, radios y sombra</h3>' +
        '<p>Ritmo de 4 px. Los contenedores usan radios de 8–10 px; los modales, 14 px.</p>' +
        '<div class="space-list">' +
          '<div class="space-row"><span>4 px</span><span class="space-bar" style="width:4px"></span></div>' +
          '<div class="space-row"><span>8 px</span><span class="space-bar" style="width:8px"></span></div>' +
          '<div class="space-row"><span>12 px</span><span class="space-bar" style="width:12px"></span></div>' +
          '<div class="space-row"><span>16 px</span><span class="space-bar" style="width:16px"></span></div>' +
          '<div class="space-row"><span>22 px</span><span class="space-bar" style="width:22px"></span></div>' +
          '<div class="space-row"><span>34 px</span><span class="space-bar" style="width:34px"></span></div>' +
        '</div>' +
        '<p style="margin:12px 0 0">Radios: <code>7px</code> controles, <code>8–10px</code> tarjetas, <code>14px</code> modales, <code>999px</code> píldoras. Sombra base: <code>0 1px 2px rgba(16,24,40,.04)</code>.</p>' +
      '</div>' +

      '<div class="guide-card">' +
        '<h3>Controles y estados</h3>' +
        '<p>Alturas compactas, bordes de 1 px y foco teal de 3 px.</p>' +
        '<div class="component-row">' +
          '<button class="btn primary" type="button">' + ICONS.plus + 'Nuevo equipo</button>' +
          '<button class="btn" type="button">' + ICONS.download + 'Exportar</button>' +
          '<button class="btn danger" type="button">' + ICONS.trash + 'Eliminar</button>' +
        '</div>' +
        '<div class="component-row">' +
          '<span class="badge b-ok"><i></i>Operativo</span>' +
          '<span class="badge b-warn"><i></i>En mantenimiento</span>' +
          '<span class="badge b-danger">Alta</span>' +
          '<span class="mini-badge req">Obligatorio</span>' +
          '<span class="mini-badge mvp">MVP</span>' +
        '</div>' +
        '<div class="component-row">' +
          '<input class="input" style="max-width:190px" placeholder="Texto de ejemplo">' +
          '<select class="select" style="max-width:150px"><option>Seleccionar…</option></select>' +
        '</div>' +
        '<p style="margin:10px 0 0">Botón primario: 8×13 px, texto 12.8/550, icono 18 px. Campo: 8×10 px, texto 13 px, radio 8 px.</p>' +
      '</div>' +

      '<div class="guide-card">' +
        '<h3>Estructura de la pantalla</h3>' +
        '<p>Shell de <b>14 módulos</b> con barra lateral de <b>238 px</b> que se contrae a <b>68 px</b> en modo de solo iconos. En móvil se convierte en panel deslizante con botón hamburguesa. El contenido llega hasta <b>1440 px</b> con 28–34 px de margen.</p>' +
        '<p>Cada página repite el mismo encabezado: eyebrow, icono, H1, descripción, acciones a la derecha y botón circular de ayuda. Debajo, una fila de pestañas internas; las secciones pendientes muestran el aviso de construcción. La tabla usa cabecera fija y acciones a la derecha; el formulario vive en un modal de <b>980 px</b> con navegación de 202 px y scroll interno.</p>' +
        '<p style="margin-bottom:0">La ayuda contextual abre un drawer de <b>430 px</b> con Descripción, Propósito y Limitación. Los documentos se abren en un modal de 720 px con carga y descarga local.</p>' +
      '</div>' +

      '<div class="guide-card span-2">' +
        '<h3>Referencias y recursos</h3>' +
        '<p>Las fuentes se cargan desde Google Fonts. Si el equipo no tiene internet, el navegador usa la pila de respaldo del sistema y los iconos muestran su nombre en texto.</p>' +
        '<div class="guide-links">' +
          '<a href="https://fonts.google.com/specimen/Inter" target="_blank" rel="noopener"><span class="material-symbols-rounded">text_fields</span>Inter en Google Fonts</a>' +
          '<a href="https://fonts.google.com/icons" target="_blank" rel="noopener"><span class="material-symbols-rounded">apps</span>Material Symbols</a>' +
          '<a href="https://fonts.google.com/" target="_blank" rel="noopener"><span class="material-symbols-rounded">font_download</span>Google Fonts</a>' +
        '</div>' +
        '<p style="margin:12px 0 0">Para cambiar la escala, edita los tamaños en <code>assets/styles.css</code>. Para cambiar el set de iconos, reemplaza las claves de <code>ICONS</code> en <code>assets/app.js</code> por nuevas ligaduras de Material Symbols.</p>' +
      '</div>' +

    '</div>';
}

/* ---------- Descarga de bitácora ---------- */
function downloadHistory() {
  if (typeof exportBitacora === "function") { exportBitacora(); return; }
  const rows = [["Fecha", "Tipo", "Acción", "Detalle"]].concat(histItems.map(function (h) {
    return [h.at, (ACTION_META[h.type] || ACTION_META.system).label, h.title, h.detail || ""];
  }));
  const csv = rows.map(function (r) {
    return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(",");
  }).join("\r\n");
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "Bitacora_CMMS_" + nowStamp().slice(0, 10) + ".csv";
  a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
}

/* ---------- Pestañas e inicio ---------- */
function setHistoryTab(tab) {
  historyTab = tab;
  document.querySelectorAll("#historyTabs .tab").forEach(function (b) {
    b.classList.toggle("active", b.dataset.tab === tab);
  });
  document.querySelectorAll("[data-history]").forEach(function (p) {
    p.hidden = p.getAttribute("data-history") !== tab;
  });
}

function renderHistory() {
  fillHistoryFilter();
  renderHistorySummary();
  renderActivity();
  renderNotes();
  renderChangelog();
  renderGuide();
  setHistoryTab(historyTab);
}

function initHistory() {
  loadHistory();
  loadNotes();
  if (!document.getElementById("historyTabs")) return;
  renderHistory();

  document.getElementById("historyTabs").addEventListener("click", function (e) {
    const b = e.target.closest("[data-tab]");
    if (b) setHistoryTab(b.dataset.tab);
  });
  document.getElementById("historyFilter").addEventListener("change", function (e) {
    historyFilter = e.target.value;
    renderActivity();
  });
  document.getElementById("noteForm").addEventListener("submit", addNote);
  document.getElementById("notesList").addEventListener("click", function (e) {
    const b = e.target.closest("[data-note-del]");
    if (b) deleteNote(b.dataset.noteDel);
  });
  document.getElementById("downloadLogBtn").addEventListener("click", downloadHistory);
  document.getElementById("clearHistory").addEventListener("click", function () {
    askConfirm({
      title: "Limpiar historial",
      message: "Se borrarán todas las acciones registradas en este navegador. Las notas y los equipos no se modifican.",
      confirmLabel: "Limpiar historial",
      onConfirm: function () {
        histItems = [];
        historyFilter = "todos";
        saveHistory();
        renderHistorySummary();
        fillHistoryFilter();
        renderActivity();
        toast("Historial limpiado");
      }
    });
  });
}
