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
let equipoPhotoId = null;
let equipoQrId = null;
const EQUIPO_MAX_PHOTO_BYTES = 1.2 * 1024 * 1024;

function isEquipoDeveloperMode() {
  if (window.CMMS_SHELL && typeof window.CMMS_SHELL.isDeveloperRole === "function") {
    return window.CMMS_SHELL.isDeveloperRole();
  }
  const keys = ["cmms_biomedico_cuenta", "cmms_biomedico_rol", "cmms_biomedico_modo", "cmms_biomedico_role"];
  let hasExplicit = false;
  for (let i = 0; i < keys.length; i++) {
    try {
      const raw = localStorage.getItem(keys[i]);
      if (raw !== null && String(raw).trim() !== "") {
        hasExplicit = true;
        if (/desarrollador|developer/i.test(String(raw))) return true;
      }
    } catch (e) { /* sin almacenamiento */ }
  }
  return !hasExplicit;
}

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
        const normalized = normalizeFuenteClasificacion(equipos);
        if (autoHomologateEquipos(equipos) || normalized) saveState();
        return;
      }
    }
  } catch (e) { /* almacenamiento no disponible */ }
  equipos = seedData();
  normalizeFuenteClasificacion(equipos);
  autoHomologateEquipos(equipos);
  saveState();
  try { localStorage.setItem(MIGRATION_KEY, "ok"); } catch (e) { /* sin almacenamiento */ }
}
function normalizeFuenteClasificacion(list) {
  let changed = false;
  (list || []).forEach(function (e) {
    if (!e) return;
    if (e.fuente_clasificacion !== "Manual" && e.fuente_clasificacion !== "Clasificador_IA" && e.fuente_clasificacion !== "Mixto") {
      e.fuente_clasificacion = "Manual";
      changed = true;
    }
  });
  return changed;
}
function autoHomologateEquipos(list) {
  if (!window.CMMSCatalogoOficial || !window.CMMSCatalogoOficial.isLoaded()) return false;
  let changed = false;
  (list || []).forEach(function (e) {
    if (!e || e.id_catalogo) return;
    const match = window.CMMSCatalogoOficial.matchEquipment(e);
    if (!match) return;
    e.id_catalogo = match.id_catalogo;
    e.grupo_numero = match.grupo_numero;
    e.subgrupo_numero = match.subgrupo_numero;
    e.mpa_oficial = match.mpa_oficial;
    e.tiempo_mp_minutos = match.tiempo_mp_minutos;
    changed = true;
  });
  return changed;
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
  const tableCard = document.getElementById("equiposTableCard") || document.querySelector("#view-inventario .card");
  const cardGrid = document.getElementById("equiposCardGrid");
  if (tableCard) tableCard.hidden = equipoViewMode !== "tabla";
  if (cardGrid) cardGrid.hidden = equipoViewMode !== "tarjetas";

  if (!visible.length) {
    document.getElementById("equiposBody").innerHTML =
      '<tr><td colspan="8"><div class="empty"><span class="ic">' + ICONS.filter + '</span><h3>No hay equipos que coincidan</h3><p>Ajusta la búsqueda o los filtros, o crea un equipo nuevo.</p></div></td></tr>';
    if (cardGrid) cardGrid.innerHTML = '<div class="empty" style="grid-column:1/-1"><span class="ic">' + ICONS.filter + '</span><h3>No hay equipos que coincidan</h3><p>Ajusta la búsqueda o los filtros, o crea un equipo nuevo.</p></div>';
    return;
  }

  function equipoPhotoCount(record) {
    const fixedUrls = [record && record.foto_url, record && record.etiqueta_placa_url]
      .map(function (url) { return String(url || "").trim(); })
      .filter(Boolean);
    const galleryCount = Array.isArray(record && record.fotos) ? record.fotos.length : 0;
    return fixedUrls.filter(function (url, index) {
      return fixedUrls.indexOf(url) === index;
    }).length + galleryCount;
  }

  function equipoActionStack(e, docCount, extraClass) {
    const id = esc(e.id_equipo);
    const photoCount = equipoPhotoCount(e);
    return '<div class="row-actions-stack' + (extraClass ? " " + extraClass : "") + '">' +
      '<div class="action-line">' +
        '<button class="icon-btn doc-action" type="button" data-action="docs" data-id="' + id + '" title="Documentos (' + docCount + ')" aria-label="Documentos: ' + docCount + '"><span class="ic material-symbols-rounded" aria-hidden="true">attach_file</span>' + (docCount ? '<span class="doc-badge">' + docCount + "</span>" : "") + "</button>" +
        '<button class="icon-btn doc-action" type="button" data-action="photos" data-id="' + id + '" title="Fotos (' + photoCount + ')" aria-label="Fotos: ' + photoCount + '"><span class="ic material-symbols-rounded" aria-hidden="true">photo_camera</span>' + (photoCount ? '<span class="doc-badge">' + photoCount + "</span>" : "") + "</button>" +
        '<button class="icon-btn" type="button" data-action="qr" data-id="' + id + '" title="Etiqueta QR" aria-label="Etiqueta QR"><span class="ic material-symbols-rounded" aria-hidden="true">qr_code_2</span></button>' +
        '<a class="icon-btn" href="Historial.html?equipo=' + encodeURIComponent(e.codigo_interno || "") + '" title="Ver historial" aria-label="Ver historial"><span class="ic material-symbols-rounded" aria-hidden="true">history</span></a>' +
      '</div>' +
      '<div class="action-line">' +
        '<button class="icon-btn" type="button" data-action="view" data-id="' + id + '" title="Ver detalle" aria-label="Ver detalle">' + ICONS.eye + '</button>' +
        '<button class="icon-btn" type="button" data-action="edit" data-id="' + id + '" title="Editar" aria-label="Editar">' + ICONS.pencil + '</button>' +
        '<button class="icon-btn danger" type="button" data-action="delete" data-id="' + id + '" title="Eliminar" aria-label="Eliminar">' + ICONS.trash + '</button>' +
      '</div></div>';
  }

  if (cardGrid) cardGrid.innerHTML = visible.map(function (e) {
    const docCount = typeof docsFor === "function" ? docsFor(e).length : 0;
    const vital = isTrue(e.soporte_vital) ? '<span class="yes">' + ICONS.check + "Soporte vital</span>" : "";
    const catRef = e.id_catalogo
      ? '<span class="cell-muted mono">G' + esc(e.grupo_numero || "") + "·" + esc(e.subgrupo_numero || "") + " · MPA " + esc(e.mpa_oficial || "") + " · " + esc(e.tiempo_mp_minutos || "") + " min</span>"
      : '<button type="button" class="badge b-warn badge-btn" data-homologar="' + esc(e.id_equipo) + '" title="Clic para homologar con el Catálogo Oficial (Anexo 1)">Sin homologar</button>';
    return '<article class="rep-card" data-id="' + esc(e.id_equipo) + '">' +
      '<div class="rep-card-head"><div><span class="rep-card-pn">' + esc(e.codigo_interno || "Sin código") + '</span><h3>' + esc(e.nombre_equipo || "Sin nombre") + '</h3></div>' + estadoBadge(e.estado_operativo) + '</div>' +
      '<dl class="rep-card-meta">' +
        '<div><dt>Clasificación</dt><dd>' + esc(e.categoria || "—") + (e.subcategoria ? " · " + esc(e.subcategoria) : "") + '<div style="margin-top:3px">' + catRef + '</div></dd></div>' +
        '<div><dt>Marca / modelo</dt><dd>' + esc(e.marca || "—") + (e.modelo ? " · " + esc(e.modelo) : "") + '</dd></div>' +
        '<div><dt>Ubicación</dt><dd>' + esc(e.area_servicio || "—") + (e.sala_o_ambiente ? " · " + esc(e.sala_o_ambiente) : "") + '</dd></div>' +
      '</dl>' +
      '<div class="rep-card-bottom">' + criticidadBadge(e.criticidad) + vital + '</div>' +
      equipoActionStack(e, docCount, "rep-card-actions") +
    '</article>';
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
    const homologacion = e.id_catalogo
      ? '<div class="cell-muted mono" title="' + esc(e.id_catalogo) + '">G' + esc(e.grupo_numero || "") + "·" + esc(e.subgrupo_numero || "") + " · MPA " + esc(e.mpa_oficial || "") + " · " + esc(e.tiempo_mp_minutos || "") + " min</div>"
      : '<div style="margin-top:3px"><button type="button" class="badge b-warn badge-btn" data-homologar="' + esc(e.id_equipo) + '" title="Clic para vincular con el Catálogo Oficial (Anexo 1)">Sin homologar</button></div>';
    return '<tr data-id="' + esc(e.id_equipo) + '">' +
      '<td><div class="eq-name">' + esc(e.nombre_equipo || "Sin nombre") + '</div><div class="eq-sub">' + sub + '</div></td>' +
      '<td><div class="cell-main">' + esc(e.categoria || "—") + '</div><div class="cell-muted">' + esc(e.subcategoria || "") + '</div>' + homologacion + '</td>' +
      '<td><div class="cell-main">' + esc(e.marca || "—") + '</div><div class="cell-muted">' + esc(e.modelo || "") + '</div></td>' +
      '<td><div class="cell-main">' + esc(e.area_servicio || "—") + '</div><div class="cell-muted">' + esc(e.sala_o_ambiente || "") + '</div></td>' +
      '<td>' + criticidadBadge(e.criticidad) + '</td>' +
      '<td>' + estadoBadge(e.estado_operativo) + '</td>' +
      '<td>' + vital + '</td>' +
      '<td class="td-actions">' + equipoActionStack(e, docCount, "") + '</td>' +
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

  const dictView = document.getElementById("view-diccionario");
  if (dictView) {
    const oldDev = dictView.querySelector("[data-equipo-developer]");
    if (!isEquipoDeveloperMode()) {
      if (oldDev) oldDev.remove();
    } else if (!oldDev) {
      dictView.insertAdjacentHTML("beforeend",
        '<details class="dev-panel" data-equipo-developer>' +
          '<summary>' +
            '<span class="dev-summary-left"><span class="ic material-symbols-rounded" aria-hidden="true">code</span>Modo Desarrollador · Panel Técnico de Equipos</span>' +
            '<span class="ic material-symbols-rounded dev-chevron" aria-hidden="true">expand_more</span>' +
          '</summary>' +
          '<div class="dev-panel-body">' +
            '<div class="users-card-grid three">' +
              '<article class="users-info-card"><h3>Bitácora local del módulo</h3><p>Persiste catálogo, documentos y medios en <code>cmms_biomedico_equipos_v1</code>, <code>cmms_biomedico_documentos_v1</code> y <code>cmms_biomedico_medios_v1</code>.</p></article>' +
              '<article class="users-info-card"><h3>Lógica técnica y relaciones</h3><p>Equipos alimenta compatibilidad en Repuestos, trazabilidad de Bitácora (Anexos 11 y 15) y futuras Órdenes de Trabajo, Preventivo y Contratos. Paridad 1:1 con <code>plantillas/</code>.</p></article>' +
              '<article class="users-info-card"><h3>Notas de cambio a futuro</h3><p>Migrar adjuntos binarios a IndexedDB/backend documental, retirar límite temporal de 1,2 MB y conectar clasificación EMDN y servicio DICOM.</p></article>' +
            '</div>' +
          '</div>' +
        '</details>');
    }
  }
}

/* ---------- Modales independientes: Fotos y Etiqueta QR ---------- */
function ensureEquipoModals() {
  if (!document.getElementById("equipoPhotosOverlay")) {
    document.body.insertAdjacentHTML("beforeend",
      '<div class="overlay" id="equipoPhotosOverlay" aria-hidden="true">' +
        '<div class="modal tools-photo-dialog" role="dialog" aria-modal="true" aria-labelledby="equipoPhotosTitle">' +
          '<div class="modal-head"><div><h2 class="modal-title" id="equipoPhotosTitle">Fotografías del equipo</h2><div class="modal-sub" id="equipoPhotosSub"></div></div>' +
            '<button class="icon-btn" type="button" data-equipo-photos-close aria-label="Cerrar">' + ICONS.x + '</button></div>' +
          '<div class="modal-body rep-media-body" id="equipoPhotosBody"></div>' +
          '<div class="modal-foot"><div class="doc-foot-note">Imágenes locales guardadas en el navegador (máx. 1,2 MB c/u).</div><div class="modal-foot-actions"><button class="btn" type="button" data-equipo-photos-close>Cerrar</button></div></div>' +
        '</div>' +
      '</div>');
    document.querySelectorAll("[data-equipo-photos-close]").forEach(function (btn) {
      btn.addEventListener("click", closeEquipoPhotos);
    });
    const ov = document.getElementById("equipoPhotosOverlay");
    ov.addEventListener("click", function (e) { if (e.target === ov) closeEquipoPhotos(); });
    document.getElementById("equipoPhotosBody").addEventListener("change", function (e) {
      if (e.target.id !== "equipoPhotoUpload") return;
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (file.size > EQUIPO_MAX_PHOTO_BYTES) {
        toast("La imagen supera el límite de 1,2 MB.");
        e.target.value = "";
        return;
      }
      const reader = new FileReader();
      reader.onload = function (ev) {
        const record = equipos.find(function (item) { return item.id_equipo === equipoPhotoId; });
        if (!record) return;
        if (!Array.isArray(record.fotos)) record.fotos = [];
        record.fotos.unshift({ id: uuid(), name: file.name, url: ev.target.result, at: nowStamp() });
        saveState();
        renderEquipoPhotos(record);
        renderTable();
        toast("Fotografía agregada");
      };
      reader.onerror = function () { toast("No se pudo leer la imagen."); };
      reader.readAsDataURL(file);
      e.target.value = "";
    });
    document.getElementById("equipoPhotosBody").addEventListener("click", function (e) {
      const del = e.target.closest("[data-equipo-photo-del]");
      if (!del) return;
      const record = equipos.find(function (item) { return item.id_equipo === equipoPhotoId; });
      if (!record || !Array.isArray(record.fotos)) return;
      const pid = del.getAttribute("data-equipo-photo-del");
      record.fotos = record.fotos.filter(function (f) { return f.id !== pid; });
      saveState();
      renderEquipoPhotos(record);
      renderTable();
      toast("Fotografía eliminada");
    });
  }
  if (!document.getElementById("equipoQrOverlay")) {
    document.body.insertAdjacentHTML("beforeend",
      '<div class="overlay" id="equipoQrOverlay" aria-hidden="true">' +
        '<div class="modal small" role="dialog" aria-modal="true" aria-labelledby="equipoQrTitle">' +
          '<div class="modal-head"><div><h2 class="modal-title" id="equipoQrTitle">Etiqueta QR / Identificación</h2><div class="modal-sub" id="equipoQrSub"></div></div>' +
            '<button class="icon-btn" type="button" data-equipo-qr-close aria-label="Cerrar">' + ICONS.x + '</button></div>' +
          '<div class="modal-body rep-qr-body" id="equipoQrBody"></div>' +
          '<div class="modal-foot"><button class="btn" type="button" data-equipo-qr-close>Cerrar</button>' +
            '<div class="modal-foot-actions"><button class="btn primary" type="button" id="printEquipoQr"><span class="ic material-symbols-rounded" aria-hidden="true">print</span>Imprimir etiqueta</button></div></div>' +
        '</div>' +
      '</div>');
    document.querySelectorAll("[data-equipo-qr-close]").forEach(function (btn) {
      btn.addEventListener("click", closeEquipoQr);
    });
    const ov = document.getElementById("equipoQrOverlay");
    ov.addEventListener("click", function (e) { if (e.target === ov) closeEquipoQr(); });
    document.getElementById("printEquipoQr").addEventListener("click", printEquipoQr);
  }
}

function equipoResolveMedia(path) {
  if (!path) return "";
  if (typeof resolveMediaSrc === "function") return resolveMediaSrc(path);
  return String(path);
}

function equipoPhotosList(record) {
  if (!record) return [];
  const fixed = [
    { id: "fixed:foto_url", name: "Fotografía del equipo", type: "Fotografía", url: equipoResolveMedia(record.foto_url), path: record.foto_url || "", size: 0, date: "", readonly: true },
    { id: "fixed:etiqueta_placa_url", name: "Etiqueta / placa", type: "Etiqueta / placa", url: equipoResolveMedia(record.etiqueta_placa_url), path: record.etiqueta_placa_url || "", size: 0, date: "", readonly: true }
  ].filter(function (item) { return Boolean(item.url); });
  const gallery = (Array.isArray(record.fotos) ? record.fotos : []).map(function (p) {
    return {
      id: p.id,
      name: p.name || "Fotografía",
      type: p.type || "Fotografía",
      url: p.url,
      path: p.ruta_relativa || ("uploads/EQUIPOS/" + (record.codigo_interno || record.id_equipo) + "/FOTOS/" + (p.name || "foto.jpg")),
      size: p.size || 0,
      date: p.at ? fmtDate(p.at) : "",
      readonly: false
    };
  });
  return fixed.concat(gallery);
}

function openEquipoPhotos(id) {
  const record = equipos.find(function (item) { return item.id_equipo === id; });
  if (!record) return;
  if (!window.GestorDocumentos) {
    toast("El gestor de archivos no está disponible.");
    return;
  }
  equipoPhotoId = id;
  const folderPath = "uploads/EQUIPOS/" + (record.codigo_interno || record.id_equipo) + "/FOTOS";
  window.GestorDocumentos.open({
    eyebrow: "Fotografías del equipo",
    title: record.nombre_equipo || "Equipo sin nombre",
    subtitle: function (count) { return (record.codigo_interno || "Sin código") + " · " + count + " fotografía(s)"; },
    folder: folderPath,
    isPhoto: true,
    documents: function () { return equipoPhotosList(record); },
    id: "id",
    name: "name",
    type: "type",
    size: "size",
    date: "date",
    path: "path",
    accept: "image/*",
    types: ["Fotografía del equipo", "Etiqueta / placa", "Evidencia técnica", "Otro"],
    multiple: false,
    maxBytes: EQUIPO_MAX_PHOTO_BYTES,
    uploadHelp: "Formatos de imagen (.png, .jpg, .webp). Hasta 1,2 MB por archivo.",
    onError: toast,
    onUpload: function (files, formData) {
      const file = files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function (ev) {
        const current = equipos.find(function (item) { return item.id_equipo === id; });
        if (!current) return;
        if (!Array.isArray(current.fotos)) current.fotos = [];
        const rel = folderPath + "/" + file.name.replace(/\s+/g, "_");
        current.fotos.unshift({
          id: uuid(),
          name: file.name,
          type: formData.type || "Fotografía del equipo",
          url: ev.target.result,
          ruta_relativa: rel,
          size: file.size,
          at: nowStamp()
        });
        saveState();
        renderTable();
        if (window.GestorDocumentos) window.GestorDocumentos.refresh();
        if (typeof logAction === "function") {
          logAction("document", "Fotografía adjuntada: " + file.name,
            (current.nombre_equipo || "Equipo") + " · " + rel + ".", "photo_camera");
        }
        toast("Fotografía adjuntada");
      };
      reader.onerror = function () { toast("No se pudo leer la imagen."); };
      reader.readAsDataURL(file);
    },
    onView: function (item) {
      if (!item || !item.url) return;
      const win = window.open(item.url, "_blank");
      if (win) win.opener = null;
      else toast("El navegador bloqueó la nueva pestaña.");
    },
    onDownload: function (item) {
      if (!item || !item.url) return;
      const a = document.createElement("a");
      a.href = item.url;
      a.download = item.name || "fotografia";
      document.body.appendChild(a);
      a.click();
      a.remove();
    },
    onDelete: function (item) {
      if (!item || item.readonly) return;
      askConfirm({
        title: "Eliminar fotografía",
        message: "Se eliminará <strong>" + esc(item.name || "esta fotografía") + "</strong> de " + esc(record.nombre_equipo || "este equipo") + ". Esta acción no se puede deshacer.",
        confirmLabel: "Eliminar fotografía",
        onConfirm: function () {
          const current = equipos.find(function (e) { return e.id_equipo === id; });
          if (!current || !Array.isArray(current.fotos)) return;
          current.fotos = current.fotos.filter(function (f) { return f.id !== item.id; });
          saveState();
          renderTable();
          if (window.GestorDocumentos) window.GestorDocumentos.refresh();
          if (typeof logAction === "function") {
            logAction("document", "Fotografía eliminada: " + (item.name || "Foto"),
              (current.nombre_equipo || "Equipo") + ".", "delete");
          }
          toast("Fotografía eliminada");
        }
      });
    }
  });
}

function closeEquipoPhotos() {
  if (window.GestorDocumentos) window.GestorDocumentos.close();
  closeOverlay("equipoPhotosOverlay");
  equipoPhotoId = null;
}

function openEquipoQr(id) {
  const record = equipos.find(function (item) { return item.id_equipo === id; });
  if (!record) return;
  ensureEquipoModals();
  equipoQrId = id;
  const label = "UGEM-" + (record.codigo_interno || record.id_equipo);
  const qrSrc = equipoResolveMedia(record.qr_imagen_url);
  document.getElementById("equipoQrSub").textContent = (record.codigo_interno || "Sin código") + " · " + (record.nombre_equipo || "Equipo");
  document.getElementById("equipoQrBody").innerHTML =
    '<div class="rep-qr-print">' +
      (qrSrc ? '<img src="' + esc(qrSrc) + '" alt="Código QR ' + esc(label) + '">' : '<span class="material-symbols-rounded rep-qr-icon" aria-hidden="true">qr_code_2</span>') +
      '<code>' + esc(label) + '</code>' +
      '<b>' + esc(record.nombre_equipo || "Equipo biomédico") + '</b>' +
      '<span class="cell-muted">' + esc([record.marca, record.modelo, record.numero_serie ? "S/N " + record.numero_serie : ""].filter(Boolean).join(" · ") || "Sin detalle adicional") + '</span>' +
      '<span class="cell-muted">' + esc(record.area_servicio || "Sin servicio asignado") + '</span>' +
    '</div>';
  openOverlay("equipoQrOverlay");
}

function closeEquipoQr() {
  closeOverlay("equipoQrOverlay");
  equipoQrId = null;
}

function printEquipoQr() {
  const record = equipos.find(function (item) { return item.id_equipo === equipoQrId; });
  if (!record) return;
  const label = "UGEM-" + (record.codigo_interno || record.id_equipo);
  const win = window.open("", "_blank");
  if (!win) {
    toast("El navegador bloqueó la ventana de impresión.");
    return;
  }
  win.document.open();
  win.document.write('<!doctype html><html lang="es"><head><meta charset="utf-8"><title>' + esc(label) +
    '</title><link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded&display=block" rel="stylesheet"><style>' +
    'body{font-family:Arial,sans-serif;margin:0;padding:16px;text-align:center}main{border:1px solid #dbe3ea;padding:18px;max-width:320px;margin:auto}' +
    '.material-symbols-rounded{display:block;color:#0D5C53;font-size:72px}b{display:block;font:600 16px monospace;margin:10px 0}p{font-size:13px;margin:4px 0}</style></head>' +
    '<body><main><span class="material-symbols-rounded">qr_code_2</span><b>' + esc(label) + "</b><p>" + esc(record.nombre_equipo || "") +
    "</p><p>" + esc(record.area_servicio || "") + "</p></main></body></html>");
  win.document.close();
  win.focus();
  window.setTimeout(function () { win.print(); }, 250);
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
      document.querySelectorAll("[data-equipo-view]").forEach(function (b) {
        const active = b === button;
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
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

  function handleEquipoAction(e) {
    const homoBtn = e.target.closest("[data-homologar]");
    if (homoBtn) {
      e.stopPropagation();
      const id = homoBtn.getAttribute("data-homologar");
      const record = equipos.find(function (item) { return item.id_equipo === id; });
      if (record && window.CMMSCatalogoOficial) {
        window.CMMSCatalogoOficial.openHomologarModal(record, function (picked) {
          record.id_catalogo = picked.id_catalogo;
          record.grupo_numero = picked.grupo_numero;
          record.subgrupo_numero = picked.subgrupo_numero;
          record.mpa_oficial = picked.mpa_oficial;
          record.tiempo_mp_minutos = picked.tiempo_mp_minutos;
          record.soporte_vital = !!picked.es_apoyo_vital;
          if (!record.categoria) {
            record.categoria = window.CMMSCatalogoOficial.mapGrupoToCategoria(picked.grupo_numero, !!picked.es_apoyo_vital);
          }
          if (!record.subcategoria) {
            record.subcategoria = picked.nombre_equipo_oficial;
          }
          if (!record.puntaje_criticidad) {
            record.puntaje_criticidad = window.CMMSCatalogoOficial.computePuntajeCriticidad(picked);
          }
          if (!record.criticidad) {
            record.criticidad = window.CMMSCatalogoOficial.suggestCriticidad(picked);
          }
          if (!record.frecuencia_preventivo_dias && picked.mpa_oficial) {
            record.frecuencia_preventivo_dias = window.CMMSCatalogoOficial.mpaToPreventivoDias(picked.mpa_oficial);
          }
          if (!record.fuente_clasificacion) {
            record.fuente_clasificacion = "Manual";
          }
          record.actualizado_en = nowStamp();
          saveState();
          renderAll();
          if (typeof logAction === "function") {
            logAction("update", "Equipo homologado: " + (record.nombre_equipo || "Sin nombre"),
              "Vinculado a " + picked.id_catalogo + " (" + picked.nombre_equipo_oficial + ") · MPA " + picked.mpa_oficial + " · " + picked.tiempo_mp_minutos + " min.", "link");
          }
          toast("Equipo vinculado a " + picked.id_catalogo);
        });
      }
      return true;
    }
    const btn = e.target.closest("button[data-action]");
    if (btn) {
      e.stopPropagation();
      const id = btn.dataset.id;
      const action = btn.dataset.action;
      if (action === "view" && typeof openDetail === "function") openDetail(id);
      else if (action === "edit" && typeof openForm === "function") openForm(id);
      else if (action === "delete" && typeof requestDelete === "function") requestDelete(id);
      else if (action === "docs" && typeof openDocuments === "function") openDocuments(id);
      else if (action === "photos") openEquipoPhotos(id);
      else if (action === "qr") openEquipoQr(id);
      return true;
    }
    return false;
  }

  document.getElementById("equiposBody").addEventListener("click", function (e) {
    if (handleEquipoAction(e)) return;
    const tr = e.target.closest("tr[data-id]");
    if (tr && typeof openDetail === "function") openDetail(tr.dataset.id);
  });

  document.getElementById("equiposCardGrid").addEventListener("click", function (e) {
    if (handleEquipoAction(e)) return;
    const card = e.target.closest("article[data-id]");
    if (card && typeof openDetail === "function") openDetail(card.dataset.id);
  });

  document.getElementById("resetBtn").addEventListener("click", function () {
    askConfirm({
      title: "Restablecer datos de ejemplo",
      message: "Se reemplazarán los cambios guardados en este navegador por los <strong>9 equipos de ejemplo</strong> del prototipo. También se restauran los documentos de demostración.",
      confirmLabel: "Restablecer",
      tone: "primary",
      onConfirm: function () {
        equipos = seedData();
        autoHomologateEquipos(equipos);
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
    } else if (document.getElementById("catFormOverlay") && document.getElementById("catFormOverlay").classList.contains("open")) {
      closeOverlay("catFormOverlay");
    } else if (document.getElementById("catDetailOverlay") && document.getElementById("catDetailOverlay").classList.contains("open")) {
      closeOverlay("catDetailOverlay");
    } else if (document.getElementById("homologarOverlay") && document.getElementById("homologarOverlay").classList.contains("open")) {
      closeOverlay("homologarOverlay");
    } else if (document.getElementById("equipoPhotosOverlay") && document.getElementById("equipoPhotosOverlay").classList.contains("open")) {
      closeEquipoPhotos();
    } else if (document.getElementById("equipoQrOverlay") && document.getElementById("equipoQrOverlay").classList.contains("open")) {
      closeEquipoQr();
    } else if (document.getElementById("formOverlay").classList.contains("open") && typeof closeForm === "function") {
      closeForm();
    } else if (document.getElementById("docOverlay").classList.contains("open")) {
      closeOverlay("docOverlay");
    } else if (document.getElementById("detailOverlay").classList.contains("open") && typeof closeDetail === "function") {
      closeDetail();
    }
  });
}

function initGeCalculator() {
  var equipoSelect = document.getElementById("geEquipo");
  var funcionSelect = document.getElementById("geFuncion");
  var riesgoSelect = document.getElementById("geRiesgo");
  var mantenimientoSelect = document.getElementById("geMantenimiento");
  var aplicarBtn = document.getElementById("geAplicar");
  if (!equipoSelect || !funcionSelect || !riesgoSelect || !mantenimientoSelect) return;

  equipos.forEach(function (e) {
    var opt = document.createElement("option");
    opt.value = e.id_equipo;
    opt.textContent = (e.codigo_interno || "Sin código") + " · " + (e.nombre_equipo || "Sin nombre");
    equipoSelect.appendChild(opt);
  });
  for (var f = 2; f <= 10; f++) funcionSelect.add(new Option(String(f), String(f)));
  for (var r = 1; r <= 5; r++) riesgoSelect.add(new Option(String(r), String(r)));
  for (var m = 1; m <= 5; m++) mantenimientoSelect.add(new Option(String(m), String(m)));

  function setValuesForEquipo(record) {
    var base = record && record.id_catalogo ? 6 : 5;
    funcionSelect.value = record && isTrue(record.soporte_vital) ? "10" : String(base);
    riesgoSelect.value = record && record.clase_riesgo ? "4" : "3";
    mantenimientoSelect.value = record && record.requiere_preventivo ? "3" : "2";
  }

  function calculate() {
    var ge = Number(funcionSelect.value) + Number(riesgoSelect.value) + Number(mantenimientoSelect.value);
    var puntaje = Math.min(10, Math.max(1, Math.round(ge / 2)));
    var record = equipos.find(function (e) { return e.id_equipo === equipoSelect.value; });
    var criticidad = (ge >= 12 || (record && isTrue(record.soporte_vital))) ? "Alta" : (ge >= 8 ? "Media" : "Baja");
    var frecuencia = ge >= 15 ? "Trimestral" : (ge >= 12 ? "Semestral" : "Anual");
    document.getElementById("geTotal").textContent = String(ge);
    document.getElementById("geResumen").textContent =
      "Puntaje " + puntaje + "/10 · Criticidad " + criticidad + " · Frecuencia " + frecuencia +
      " (F " + funcionSelect.value + " + R " + riesgoSelect.value + " + M " + mantenimientoSelect.value + ")";
    aplicarBtn.disabled = !record;
    document.getElementById("geAplicarEstado").textContent = record
      ? "Listo para aplicar al equipo seleccionado."
      : "La simulación libre no permite aplicar resultados.";
  }

  equipoSelect.addEventListener("change", function () {
    var record = equipos.find(function (e) { return e.id_equipo === equipoSelect.value; });
    setValuesForEquipo(record);
    calculate();
  });
  funcionSelect.addEventListener("change", calculate);
  riesgoSelect.addEventListener("change", calculate);
  mantenimientoSelect.addEventListener("change", calculate);
  aplicarBtn.addEventListener("click", function () {
    var record = equipos.find(function (e) { return e.id_equipo === equipoSelect.value; });
    if (!record) return;
    var ge = Number(funcionSelect.value) + Number(riesgoSelect.value) + Number(mantenimientoSelect.value);
    record.puntaje_criticidad = Math.min(10, Math.max(1, Math.round(ge / 2)));
    record.criticidad = (ge >= 12 || isTrue(record.soporte_vital)) ? "Alta" : (ge >= 8 ? "Media" : "Baja");
    if (record.id_catalogo || record.fuente_clasificacion === "Clasificador_IA") record.fuente_clasificacion = "Mixto";
    record.actualizado_en = nowStamp();
    saveState();
    renderAll();
    if (typeof logAction === "function") {
      logAction("update", "Recalculo GE Anexo 12: " + (record.nombre_equipo || "Equipo"),
        "Código " + (record.codigo_interno || "sin código") + " · GE=" + ge + " · Puntaje=" + record.puntaje_criticidad + " · Criticidad=" + record.criticidad + ".", "calculate");
    }
    toast("GE aplicado al equipo seleccionado");
  });

  setValuesForEquipo(null);
  calculate();
}

function init() {
  injectIcons();
  loadState();
  equiposPager = window.CMMS_Pagination.create("equiposPagination", renderTable);
  fillSelect(document.getElementById("filterEstado"), ENUMS.estado_operativo, "Todos los estados");
  fillSelect(document.getElementById("filterCriticidad"), ENUMS.criticidad, "Toda criticidad");
  fillSelect(document.getElementById("filterCategoria"), ENUMS.categoria, "Todas las categorías");
  bindEvents();
  initGeCalculator();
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
