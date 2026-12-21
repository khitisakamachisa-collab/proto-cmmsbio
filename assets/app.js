/* =========================================================
   CMMS Biomédico · lógica principal
   ========================================================= */

const LS_KEY = "cmms_biomedico_equipos_v1";
const SIDEBAR_KEY = "cmms_biomedico_sidebar_v1";
const MIGRATION_KEY = "cmms_biomedico_migracion_v2";
function msym(name) {
  return '<span class="ic material-symbols-rounded" aria-hidden="true">' + name + '</span>';
}
const ICONS = {
  grid: msym("grid_view"),
  book: msym("menu_book"),
  plus: msym("add"),
  search: msym("search"),
  x: msym("close"),
  refresh: msym("refresh"),
  eye: msym("visibility"),
  pencil: msym("edit"),
  trash: msym("delete"),
  check: msym("check_circle"),
  alert: msym("warning"),
  box: msym("inventory_2"),
  activity: msym("monitoring"),
  calendar: msym("calendar_month"),
  database: msym("database"),
  filter: msym("filter_alt"),
  upload: msym("upload"),
  download: msym("download"),
  history: msym("history"),
  note: msym("note"),
  palette: msym("palette"),
  noteAdd: msym("note_add"),
  create: msym("add_circle"),
  update: msym("edit_note"),
  delete: msym("delete"),
  export: msym("download"),
  import: msym("upload"),
  system: msym("info"),
  reset: msym("restart_alt"),
  chart: msym("monitoring"),
  style: msym("palette"),
  attach: msym("attach_file"),
  folder: msym("folder_open"),
  description: msym("description"),
  photo: msym("photo_camera"),
  qr: msym("qr_code_2"),
  badgeId: msym("badge"),
  person: msym("person"),
  panelLeft: msym("chevron_left"),
  panelRight: msym("chevron_right")
};

let equipos = [];
let filters = { q: "", estado: "", criticidad: "", categoria: "" };
let currentView = "catalogo";
let detailId = null;
let confirmAction = null;
let toastTimer = null;
let dictGroup = "todos";
let dictQuery = "";
let equiposPager = null;
let equipoViewMode = "tabla";

/* ---------- Utilidades ---------- */
function esc(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function uuid() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
function nowStamp() {
  const d = new Date();
  const p = function (n) { return String(n).padStart(2, "0"); };
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + "T" + p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds());
}
function isTrue(v) { return v === true || v === "true"; }
function fmtDate(v) {
  const m = String(v || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? m[3] + "/" + m[2] + "/" + m[1] : String(v || "");
}
function fmtDateTime(v) {
  const m = String(v || "").match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  return m ? m[3] + "/" + m[2] + "/" + m[1] + " " + m[4] + ":" + m[5] : fmtDate(v);
}
function fieldKind(f) {
  if (READONLY.has(f.campo)) return "readonly";
  if (ENUMS[f.campo]) return "enum";
  if (BOOLS.has(f.campo)) return "bool";
  if (DATES.has(f.campo)) return "date";
  if (NUMBERS.has(f.campo)) return "number";
  if (TEXTAREAS.has(f.campo)) return "textarea";
  return "text";
}
function typeLabel(t) {
  if (!t) return "";
  if (t.indexOf("VARCHAR") === 0) return "texto";
  if (t === "TEXT") return "texto largo";
  if (t === "BOOLEAN") return "booleano";
  if (t === "DATE") return "fecha";
  if (t === "TIMESTAMP") return "fecha/hora";
  if (t === "INTEGER") return "entero";
  if (t.indexOf("DECIMAL") === 0) return "decimal";
  if (t === "UUID") return "UUID";
  return t.toLowerCase();
}
function estadoBadge(s) {
  if (!s) return '<span class="no">—</span>';
  const map = {
    "Operativo": "b-ok",
    "Operativo restringido": "b-warn",
    "En mantenimiento": "b-warn",
    "En calibración": "b-blue",
    "Fuera de servicio": "b-danger",
    "Dado de baja": "b-gray"
  };
  return '<span class="badge ' + (map[s] || "b-gray") + '"><i></i>' + esc(s) + "</span>";
}
function criticidadBadge(s) {
  if (!s) return '<span class="no">—</span>';
  const map = { "Alta": "b-danger", "Media": "b-warn", "Baja": "b-gray" };
  return '<span class="badge ' + (map[s] || "b-gray") + '">' + esc(s) + "</span>";
}
function obligBadge(v) {
  if (v === "si") return '<span class="mini-badge req">Obligatorio</span>';
  if (v === "recomendado") return '<span class="mini-badge rec">Recomendado</span>';
  return '<span class="mini-badge opt">Opcional</span>';
}

/* ---------- Persistencia ---------- */
const NEW_FIELDS_V2 = [
  "codigo_emd", "qr_imagen_url", "foto_url", "etiqueta_placa_url", "fecha_eos",
  "eos_limites", "nombre_empresa", "contacto_principal", "tecnico_responsable",
  "dicom_ae_title", "dicom_ip", "dicom_puerto"
];

function migrateRecords(list) {
  let changed = false;
  const seedByCode = {};
  seedData().forEach(function (s) {
    seedByCode[String(s.codigo_interno || "").trim().toLowerCase()] = s;
  });
  list.forEach(function (e) {
    if (e.foto_equipo_url) {
      if (!e.foto_url) e.foto_url = e.foto_equipo_url;
      delete e.foto_equipo_url;
      changed = true;
    }
    const seed = seedByCode[String(e.codigo_interno || "").trim().toLowerCase()];
    if (!seed) return;
    NEW_FIELDS_V2.forEach(function (k) {
      if ((e[k] === undefined || e[k] === "") && seed[k] !== undefined && seed[k] !== "") {
        e[k] = seed[k];
        changed = true;
      }
    });
  });
  return changed;
}

function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        equipos = parsed;
        let migrated = false;
        try {
          if (localStorage.getItem(MIGRATION_KEY) !== "ok") {
            migrated = migrateRecords(equipos);
            localStorage.setItem(MIGRATION_KEY, "ok");
          }
        } catch (e) { /* sin almacenamiento */ }
        if (migrated) saveState();
        return;
      }
    }
  } catch (e) { /* almacenamiento no disponible */ }
  equipos = seedData();
  saveState();
  try { localStorage.setItem(MIGRATION_KEY, "ok"); } catch (e) { /* sin almacenamiento */ }
}
function saveState() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(equipos)); } catch (e) { /* modo solo lectura */ }
}

/* ---------- Filtros ---------- */
function getFiltered() {
  const q = filters.q.trim().toLowerCase();
  return equipos.filter(function (e) {
    if (filters.estado && e.estado_operativo !== filters.estado) return false;
    if (filters.criticidad && e.criticidad !== filters.criticidad) return false;
    if (filters.categoria && e.categoria !== filters.categoria) return false;
    if (q) {
      const hay = [
        e.nombre_equipo, e.codigo_interno, e.codigo_inventario, e.marca, e.modelo,
        e.numero_serie, e.area_servicio, e.sala_o_ambiente, e.responsable_custodio,
        e.institucion, e.sede, e.codigo_emd, e.nombre_empresa, e.tecnico_responsable,
        e.dicom_ae_title, e.registro_sanitario
      ].join(" ").toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  });
}
function fillSelect(el, values, label) {
  el.innerHTML = '<option value="">' + esc(label) + "</option>" +
    values.map(function (v) { return '<option value="' + esc(v) + '">' + esc(v) + "</option>"; }).join("");
}

/* ---------- Render ---------- */
function renderStats() {
  const total = equipos.length;
  const op = equipos.filter(function (e) { return e.estado_operativo === "Operativo"; }).length;
  const attention = equipos.filter(function (e) {
    return ["En mantenimiento", "En calibración", "Fuera de servicio"].indexOf(e.estado_operativo) !== -1;
  }).length;
  const vital = equipos.filter(function (e) { return isTrue(e.soporte_vital); }).length;
  const pct = total ? Math.round((op / total) * 100) : 0;

  document.getElementById("stats").innerHTML =
    '<div class="stat"><div class="stat-top"><span>Total de equipos</span><span class="stat-icon">' + ICONS.box + '</span></div><div class="stat-value">' + total + '</div><div class="stat-sub">registros en el catálogo</div></div>' +
    '<div class="stat"><div class="stat-top"><span>Operativos</span><span class="stat-icon">' + ICONS.check + '</span></div><div class="stat-value">' + op + '</div><div class="stat-sub">' + pct + '% del parque</div></div>' +
    '<div class="stat"><div class="stat-top"><span>Requieren atención</span><span class="stat-icon">' + ICONS.alert + '</span></div><div class="stat-value">' + attention + '</div><div class="stat-sub">mantenimiento, calibración o fuera de servicio</div></div>' +
    '<div class="stat"><div class="stat-top"><span>Soporte vital</span><span class="stat-icon">' + ICONS.activity + '</span></div><div class="stat-value">' + vital + '</div><div class="stat-sub">equipos que sostienen funciones vitales</div></div>';
}

function renderTable() {
  const list = getFiltered();
  const visible = equiposPager.slice(list);
  const count = document.getElementById("resultCount");
  count.textContent = list.length + " de " + equipos.length + " equipos";
  const tableCard = document.querySelector("#view-inventario .card");
  const cardGrid = document.getElementById("equiposCardGrid");
  if (tableCard) tableCard.hidden = equipoViewMode !== "tabla";
  if (cardGrid) cardGrid.hidden = equipoViewMode !== "tarjetas";

  if (!visible.length) {
    document.getElementById("equiposBody").innerHTML =
      '<tr><td colspan="8"><div class="empty"><span class="ic">' + ICONS.filter + '</span><h3>No hay equipos que coincidan</h3><p>Ajusta la búsqueda o los filtros, o crea un equipo nuevo.</p></div></td></tr>';
    if (cardGrid) cardGrid.innerHTML = '<div class="empty" style="grid-column:1/-1"><h3>No hay equipos que coincidan</h3></div>';
    return;
  }

  if (cardGrid) cardGrid.innerHTML = visible.map(function (e) {
    const docCount = typeof docsFor === "function" ? docsFor(e).length : 0;
    return '<article class="rep-card"><div class="rep-card-head"><div><span class="rep-card-pn">' + esc(e.codigo_interno || "Sin código") + '</span><h3>' + esc(e.nombre_equipo || "Sin nombre") + '</h3></div>' + estadoBadge(e.estado_operativo) + '</div>' +
      '<dl class="rep-card-meta"><div><dt>Marca / modelo</dt><dd>' + esc(e.marca || "—") + ' · ' + esc(e.modelo || "") + '</dd></div><div><dt>Ubicación</dt><dd>' + esc(e.area_servicio || "—") + '</dd></div></dl>' +
      '<div class="rep-card-bottom"><span><b>Criticidad</b> ' + esc(e.criticidad || "—") + '</span></div>' +
      '<div class="action-stack rep-card-actions"><div class="action-line"><button class="icon-btn" data-action="docs" data-id="' + esc(e.id_equipo) + '" title="Documentos (' + docCount + ')"><span class="ic material-symbols-rounded">folder_open</span></button><button class="icon-btn" data-action="photos" data-id="' + esc(e.id_equipo) + '" title="Fotos"><span class="ic material-symbols-rounded">photo_camera</span></button><button class="icon-btn" data-action="qr" data-id="' + esc(e.id_equipo) + '" title="Etiqueta QR"><span class="ic material-symbols-rounded">qr_code_2</span></button></div><div class="action-line"><button class="icon-btn" data-action="view" data-id="' + esc(e.id_equipo) + '" title="Ver"><span class="ic material-symbols-rounded">visibility</span></button><button class="icon-btn" data-action="edit" data-id="' + esc(e.id_equipo) + '" title="Editar"><span class="ic material-symbols-rounded">edit</span></button><button class="icon-btn danger" data-action="delete" data-id="' + esc(e.id_equipo) + '" title="Eliminar"><span class="ic material-symbols-rounded">delete</span></button></div></div></article>';
  }).join("");

  document.getElementById("equiposBody").innerHTML = visible.map(function (e) {
    const inactive = e.estado_registro === "Inactivo";
    const vital = isTrue(e.soporte_vital)
      ? '<span class="yes">' + ICONS.check + 'Sí</span>'
      : '<span class="no">—</span>';
    const docCount = typeof docsFor === "function" ? docsFor(e).length : 0;
    const sub = esc(e.codigo_interno || "Sin código") +
      (inactive ? '<span class="inactive-tag">Inactivo</span>' : "") +
      (e.numero_serie ? " · " + esc(e.numero_serie) : "");
    return '<tr data-id="' + esc(e.id_equipo) + '">' +
      '<td><div class="eq-name">' + esc(e.nombre_equipo || "Sin nombre") + '</div><div class="eq-sub">' + sub + '</div></td>' +
      '<td><div class="cell-main">' + esc(e.categoria || "—") + '</div><div class="cell-muted">' + esc(e.subcategoria || "") + '</div></td>' +
      '<td><div class="cell-main">' + esc(e.marca || "—") + '</div><div class="cell-muted">' + esc(e.modelo || "") + '</div></td>' +
      '<td><div class="cell-main">' + esc(e.area_servicio || "—") + '</div><div class="cell-muted">' + esc(e.sala_o_ambiente || "") + '</div></td>' +
      '<td>' + criticidadBadge(e.criticidad) + '</td>' +
      '<td>' + estadoBadge(e.estado_operativo) + '</td>' +
      '<td>' + vital + '</td>' +
      '<td class="td-actions"><div class="action-stack">' +
        '<div class="action-line"><button class="icon-btn doc-action" data-action="docs" data-id="' + esc(e.id_equipo) + '" title="Documentos (' + docCount + ')" aria-label="Documentos: ' + docCount + '"><span class="ic material-symbols-rounded" aria-hidden="true">folder_open</span>' + (docCount ? '<span class="doc-badge">' + docCount + "</span>" : "") + "</button>" +
        '<button class="icon-btn" data-action="photos" data-id="' + esc(e.id_equipo) + '" title="Fotos" aria-label="Fotos"><span class="ic material-symbols-rounded" aria-hidden="true">photo_camera</span></button>' +
        '<button class="icon-btn" data-action="qr" data-id="' + esc(e.id_equipo) + '" title="Etiqueta QR" aria-label="Etiqueta QR"><span class="ic material-symbols-rounded" aria-hidden="true">qr_code_2</span></button></div>' +
        '<div class="action-line"><button class="icon-btn" data-action="view" data-id="' + esc(e.id_equipo) + '" title="Ver detalle" aria-label="Ver detalle">' + ICONS.eye + '</button>' +
        '<button class="icon-btn" data-action="edit" data-id="' + esc(e.id_equipo) + '" title="Editar" aria-label="Editar">' + ICONS.pencil + '</button>' +
        '<button class="icon-btn danger" data-action="delete" data-id="' + esc(e.id_equipo) + '" title="Eliminar" aria-label="Eliminar">' + ICONS.trash + '</button></div>' +
      '</div></td>' +
    '</tr>';
  }).join("");
}

function renderDictionary() {
  const reqCount = FIELDS.filter(function (f) { return f.obligatorio === "si"; }).length;
  const mvpCount = FIELDS.filter(function (f) { return f.fase === "MVP"; }).length;
  const extCount = FIELDS.filter(function (f) { return f.fase === "Extendido"; }).length;
  const countEl = document.getElementById("dictFieldCount");
  if (countEl) countEl.textContent = FIELDS.length;

  document.getElementById("dictSummary").innerHTML =
    '<span class="chip"><b>' + FIELDS.length + '</b> campos</span>' +
    '<span class="chip"><b>' + GROUPS.length + '</b> categorías</span>' +
    '<span class="chip"><b>' + reqCount + '</b> obligatorios</span>' +
    '<span class="chip"><b>' + mvpCount + '</b> en MVP</span>' +
    '<span class="chip"><b>' + extCount + '</b> extendidos</span>';

  const chips = [{ id: "todos", label: "Todos", count: FIELDS.length }].concat(
    GROUPS.map(function (g) {
      return { id: g.id, label: g.label, count: FIELDS.filter(function (f) { return f.grupo === g.id; }).length };
    })
  );
  document.getElementById("dictChips").innerHTML = chips.map(function (c) {
    return '<button class="gchip' + (dictGroup === c.id ? " active" : "") + '" data-group="' + c.id + '">' +
      esc(c.label) + " · " + c.count + "</button>";
  }).join("");

  const q = dictQuery.trim().toLowerCase();
  const html = GROUPS.filter(function (g) { return dictGroup === "todos" || g.id === dictGroup; }).map(function (g) {
    const fields = FIELDS.filter(function (f) {
      if (f.grupo !== g.id) return false;
      if (!q) return true;
      return [f.campo, LABELS[f.campo] || "", f.descripcion, f.regla, f.ejemplo]
        .join(" ").toLowerCase().indexOf(q) !== -1;
    });
    if (!fields.length) return "";
    return '<div class="dict-group">' +
      '<div class="dict-group-head"><div><h3>' + esc(g.label) + '</h3><p>' + esc(g.desc) + '</p></div><span class="count">' + fields.length + ' campos</span></div>' +
      '<div class="dict-table-wrap"><table class="dict-table"><thead><tr>' +
        '<th>Campo</th><th>Tipo</th><th>Obligatorio</th><th>Clave</th><th>Descripción</th><th>Valores / regla</th><th>Fase</th>' +
      '</tr></thead><tbody>' +
      fields.map(function (f) {
        const example = f.ejemplo ? '<span class="fexample">Ej.: ' + esc(f.ejemplo) + "</span>" : "";
        return '<tr>' +
          '<td><span class="fname">' + esc(LABELS[f.campo] || f.campo) + '</span><span class="ftech">' + esc(f.campo) + '</span></td>' +
          '<td><span class="type-tag">' + esc(f.tipo) + '</span></td>' +
          '<td>' + obligBadge(f.obligatorio) + '</td>' +
          '<td>' + (f.clave ? '<span class="mini-badge opt">' + esc(f.clave) + '</span>' : '<span class="no">—</span>') + '</td>' +
          '<td>' + esc(f.descripcion || "—") + example + '</td>' +
          '<td>' + esc(f.regla || "—") + '</td>' +
          '<td><span class="mini-badge ' + (f.fase === "MVP" ? "mvp" : "ext") + '">' + esc(f.fase) + '</span></td>' +
        '</tr>';
      }).join("") +
      '</tbody></table></div></div>';
  }).join("");

  document.getElementById("dictGroups").innerHTML = html ||
    '<div class="card"><div class="empty"><span class="ic">' + ICONS.search + '</span><h3>Sin resultados</h3><p>No hay campos que coincidan con la búsqueda.</p></div></div>';
}

function renderAll() {
  renderStats();
  renderTable();
  renderDictionary();
}

/* ---------- Overlays ---------- */
function syncBodyScroll() {
  const any = document.querySelector(".overlay.open");
  document.body.style.overflow = any ? "hidden" : "";
}
function openOverlay(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add("open");
  el.setAttribute("aria-hidden", "false");
  syncBodyScroll();
}
function closeOverlay(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove("open");
  el.setAttribute("aria-hidden", "true");
  syncBodyScroll();
}
function toast(message) {
  const el = document.getElementById("toast");
  el.innerHTML = ICONS.check + "<span>" + esc(message) + "</span>";
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2800);
}
function askConfirm(opts) {
  confirmAction = opts.onConfirm || null;
  document.getElementById("confirmTitle").textContent = opts.title || "Confirmar";
  document.getElementById("confirmBody").innerHTML = opts.message || "";
  const ok = document.getElementById("confirmOk");
  ok.textContent = opts.confirmLabel || "Confirmar";
  ok.className = "btn " + (opts.tone === "primary" ? "primary" : "danger");
  openOverlay("confirmOverlay");
}

/* ---------- Navegación ---------- */
function switchView(view) {
  currentView = view;
  // La navegación entre módulos la resuelve el shell; las pestañas internas
  // se activan con data-tab/data-panel.
  if (window.CMMS_SHELL && typeof window.CMMS_SHELL.applyTab === "function") {
    window.CMMS_SHELL.applyTab("equipos", view);
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ---------- Menú lateral retráctil ---------- */
function setSidebarCollapsed(collapsed, persist) {
  document.documentElement.classList.toggle("sidebar-collapsed", collapsed);
  const btn = document.getElementById("sidebarToggle");
  if (btn) {
    const label = collapsed ? "Expandir menú" : "Contraer menú";
    btn.innerHTML = collapsed ? ICONS.panelRight : ICONS.panelLeft;
    btn.title = label;
    btn.setAttribute("aria-label", label);
    btn.setAttribute("aria-expanded", String(!collapsed));
  }
  if (persist) {
    try { localStorage.setItem(SIDEBAR_KEY, collapsed ? "collapsed" : "expanded"); } catch (e) { /* sin almacenamiento */ }
  }
}

function initSidebar() {
  let collapsed = document.documentElement.classList.contains("sidebar-collapsed");
  try { collapsed = localStorage.getItem(SIDEBAR_KEY) === "collapsed"; } catch (e) { /* sin almacenamiento */ }
  setSidebarCollapsed(collapsed, false);
  const btn = document.getElementById("sidebarToggle");
  if (btn) btn.addEventListener("click", function () {
    setSidebarCollapsed(!document.documentElement.classList.contains("sidebar-collapsed"), true);
  });
}

/* ---------- Init ---------- */
function injectIcons() {
  document.querySelectorAll("[data-icon]").forEach(function (el) {
    const name = el.dataset.icon;
    if (ICONS[name]) el.innerHTML = ICONS[name];
  });
}

function bindEvents() {
  document.getElementById("searchInput").addEventListener("input", function (e) {
    filters.q = e.target.value;
    equiposPager.reset();
    renderTable();
  });
  document.getElementById("filterEstado").addEventListener("change", function (e) {
    filters.estado = e.target.value;
    equiposPager.reset();
    renderTable();
  });
  document.getElementById("filterCriticidad").addEventListener("change", function (e) {
    filters.criticidad = e.target.value;
    equiposPager.reset();
    renderTable();
  });
  document.getElementById("filterCategoria").addEventListener("change", function (e) {
    filters.categoria = e.target.value;
    equiposPager.reset();
    renderTable();
  });
  document.getElementById("clearFilters").addEventListener("click", function () {
    filters = { q: "", estado: "", criticidad: "", categoria: "" };
    equiposPager.reset();
    document.getElementById("searchInput").value = "";
    document.getElementById("filterEstado").value = "";
    document.getElementById("filterCriticidad").value = "";
    document.getElementById("filterCategoria").value = "";
    renderTable();
  });
  document.querySelectorAll("[data-equipo-view]").forEach(function (button) {
    button.addEventListener("click", function () {
      equipoViewMode = button.dataset.equipoView;
      document.querySelectorAll("[data-equipo-view]").forEach(function (b) { b.classList.toggle("active", b === button); });
      renderTable();
    });
  });

  document.querySelectorAll(".nav-item[data-view]").forEach(function (btn) {
    btn.addEventListener("click", function () { switchView(btn.dataset.view); });
  });

  document.getElementById("dictSearch").addEventListener("input", function (e) {
    dictQuery = e.target.value;
    renderDictionary();
  });
  document.getElementById("dictChips").addEventListener("click", function (e) {
    const b = e.target.closest("[data-group]");
    if (!b) return;
    dictGroup = b.dataset.group;
    renderDictionary();
  });

  document.getElementById("equiposBody").addEventListener("click", function (e) {
    const btn = e.target.closest("button[data-action]");
    if (btn) {
      e.stopPropagation();
      const id = btn.dataset.id;
      if (btn.dataset.action === "view" && typeof openDetail === "function") openDetail(id);
      else if (btn.dataset.action === "edit" && typeof openForm === "function") openForm(id);
      else if (btn.dataset.action === "delete" && typeof requestDelete === "function") requestDelete(id);
      else if (btn.dataset.action === "docs" && typeof openDocuments === "function") openDocuments(id);
      else if (btn.dataset.action === "photos" && typeof openForm === "function") openForm(id);
      else if (btn.dataset.action === "qr") {
        const record = equipos.find(function (item) { return item.id_equipo === id; });
        if (record) {
          askConfirm({
            title: "Etiqueta QR / Identificación",
            message: "Código UGEM asignado: <strong>UGEM-" + esc(record.codigo_interno || record.id_equipo) + "</strong>",
            confirmLabel: "Aceptar",
            tone: "primary",
            onConfirm: function () {}
          });
        }
      }
      return;
    }
    const tr = e.target.closest("tr[data-id]");
    if (tr && typeof openDetail === "function") openDetail(tr.dataset.id);
  });

  document.getElementById("equiposCardGrid").addEventListener("click", function (e) {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    e.stopPropagation();
    const id = btn.dataset.id;
    if (btn.dataset.action === "view" && typeof openDetail === "function") openDetail(id);
    else if (btn.dataset.action === "edit" && typeof openForm === "function") openForm(id);
    else if (btn.dataset.action === "delete" && typeof requestDelete === "function") requestDelete(id);
    else if (btn.dataset.action === "docs" && typeof openDocuments === "function") openDocuments(id);
    else if (btn.dataset.action === "photos" && typeof openForm === "function") openForm(id);
  });

  document.getElementById("resetBtn").addEventListener("click", function () {
    askConfirm({
      title: "Restablecer datos de ejemplo",
      message: "Se reemplazarán los cambios guardados en este navegador por los <strong>9 equipos de ejemplo</strong> del prototipo. También se restauran los documentos de demostración.",
      confirmLabel: "Restablecer",
      tone: "primary",
      onConfirm: function () {
        equipos = seedData();
        saveState();
        if (typeof resetDocs === "function") resetDocs();
        renderAll();
        if (typeof logAction === "function") {
          logAction("reset", "Datos de ejemplo restablecidos", "Se reemplazó el catálogo por los 9 equipos iniciales y sus documentos de demostración.", "reset");
        }
        toast("Datos de ejemplo restablecidos");
      }
    });
  });

  document.getElementById("confirmOk").addEventListener("click", function () {
    const fn = confirmAction;
    closeOverlay("confirmOverlay");
    confirmAction = null;
    if (typeof fn === "function") fn();
  });
  document.getElementById("confirmCancel").addEventListener("click", function () {
    closeOverlay("confirmOverlay");
    confirmAction = null;
  });
  document.getElementById("confirmClose").addEventListener("click", function () {
    closeOverlay("confirmOverlay");
    confirmAction = null;
  });

  ["formOverlay", "detailOverlay", "confirmOverlay"].forEach(function (id) {
    const el = document.getElementById(id);
    el.addEventListener("click", function (e) {
      if (e.target !== el) return;
      if (id === "formOverlay" && typeof closeForm === "function") closeForm();
      else if (id === "detailOverlay" && typeof closeDetail === "function") closeDetail();
      else closeOverlay(id);
    });
  });

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (document.getElementById("confirmOverlay").classList.contains("open")) {
      closeOverlay("confirmOverlay");
      confirmAction = null;
    } else if (document.getElementById("formOverlay").classList.contains("open") && typeof closeForm === "function") {
      closeForm();
    } else if (document.getElementById("docOverlay").classList.contains("open")) {
      closeOverlay("docOverlay");
    } else if (document.getElementById("detailOverlay").classList.contains("open") && typeof closeDetail === "function") {
      closeDetail();
    }
  });
}

function init() {
  injectIcons();
  loadState();
  equiposPager = window.CMMS_Pagination.create("equiposPagination", renderTable);
  fillSelect(document.getElementById("filterEstado"), ENUMS.estado_operativo, "Todos los estados");
  fillSelect(document.getElementById("filterCriticidad"), ENUMS.criticidad, "Toda criticidad");
  fillSelect(document.getElementById("filterCategoria"), ENUMS.categoria, "Todas las categorías");
  bindEvents();
  renderAll();
  switchView("inventario");
}

document.addEventListener("DOMContentLoaded", function () {
  init();
  if (typeof initForm === "function") initForm();
  if (typeof initHistory === "function") initHistory();
  if (typeof initExport === "function") initExport();
  if (typeof initDocs === "function") initDocs();
});
