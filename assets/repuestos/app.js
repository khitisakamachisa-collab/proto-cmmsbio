/* =========================================================
   CMMS Biomédico · Catálogo de repuestos
   Lógica principal: estado, tabla, filtros, diccionario,
   movimientos de stock, detalle y utilidades.
   ========================================================= */

const REP_LS_KEY = "cmms_biomedico_repuestos_v1";
const REP_MOV_KEY = "cmms_biomedico_repuestos_movimientos_v1";
const REP_SOLICITUDES_KEY = "cmms_biomedico_repuestos_solicitudes_v1";
const REP_SIDEBAR_KEY = "cmms_biomedico_sidebar_v1";
const REP_FX_RATE = 6.96; /* Referencia USD → BOB usada solo para el resumen del MVP */

function repMsym(name) {
  return '<span class="ic material-symbols-rounded" aria-hidden="true">' + name + "</span>";
}

const REP_ICONS = {
  grid: repMsym("grid_view"),
  box: repMsym("inventory_2"),
  book: repMsym("menu_book"),
  swap: repMsym("swap_vert"),
  plus: repMsym("add"),
  search: repMsym("search"),
  x: repMsym("close"),
  refresh: repMsym("refresh"),
  eye: repMsym("visibility"),
  pencil: repMsym("edit"),
  trash: repMsym("delete"),
  attach: repMsym("attach_file"),
  check: repMsym("check_circle"),
  alert: repMsym("warning"),
  money: repMsym("payments"),
  expiry: repMsym("event_busy"),
  upload: repMsym("upload"),
  download: repMsym("download"),
  filter: repMsym("filter_alt"),
  chart: repMsym("monitoring"),
  stock: repMsym("warehouse"),
  adjust: repMsym("sync_alt"),
  supplier: repMsym("local_shipping"),
  arrowDown: repMsym("south_west"),
  arrowUp: repMsym("north_east"),
  arrowRight: repMsym("arrow_forward"),
  panelLeft: repMsym("chevron_left"),
  panelRight: repMsym("chevron_right"),
  link: repMsym("open_in_new")
};

let repuestos = [];
let movimientos = [];
let repFilters = { q: "", categoria: "", stock: "", proveedor: "" };
let repCurrentView = "catalogo";
let repDetailId = null;
let repConfirmAction = null;
let repToastTimer = null;
let repDictGroup = "todos";
let repDictQuery = "";
let repMovFilters = { q: "", tipo: "", repuesto: "", equipo: "", ot: "" };
let repStockRecordId = null;
let repPager = null;
let repMovPager = null;
let repViewMode = "tabla";
let repQuickFilter = "todos";
let repSolicitudes = [];
let repConsumoFilters = { q:"", equipo:"" };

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
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + "T" +
    p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds());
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
function repFieldKind(f) {
  if (REP_READONLY.has(f.campo)) return "readonly";
  if (REP_ENUMS[f.campo]) return "enum";
  if (REP_BOOLS.has(f.campo)) return "bool";
  if (REP_DATES.has(f.campo)) return "date";
  if (REP_NUMBERS.has(f.campo)) return "number";
  if (REP_TEXTAREAS.has(f.campo)) return "textarea";
  return "text";
}
function repTypeLabel(t) {
  if (!t) return "";
  if (t.indexOf("VARCHAR") === 0) return "texto";
  if (t === "TEXT") return "texto largo";
  if (t === "BOOLEAN") return "booleano";
  if (t === "DATE") return "fecha";
  if (t === "TIMESTAMP") return "fecha/hora";
  if (t === "INTEGER") return "entero";
  if (t.indexOf("DECIMAL") === 0) return "decimal";
  if (t === "UUID") return "UUID";
  if (t === "JSON") return "lista";
  return t.toLowerCase();
}
function repObligBadge(v) {
  if (v === "si") return '<span class="mini-badge req">Obligatorio</span>';
  if (v === "recomendado") return '<span class="mini-badge rec">Recomendado</span>';
  return '<span class="mini-badge opt">Opcional</span>';
}
function repMoney(value, currency) {
  const n = Number(value);
  if (!Number.isFinite(n)) return esc(value);
  const cur = currency ? String(currency) + " " : "";
  return esc(cur + n.toLocaleString("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
}
function repCompactMoney(n) {
  if (!Number.isFinite(n)) return "—";
  if (n >= 1000000) return (n / 1000000).toLocaleString("es-BO", { maximumFractionDigits: 1 }) + " M";
  if (n >= 1000) return (n / 1000).toLocaleString("es-BO", { maximumFractionDigits: 1 }) + " mil";
  return n.toLocaleString("es-BO", { maximumFractionDigits: 0 });
}
function repSupplier(id) {
  return REP_SUPPLIERS.find(function (s) { return s.id === id; }) || null;
}
function repSupplierName(id) {
  const s = repSupplier(id);
  return s ? s.nombre : (id ? "Proveedor no registrado" : "");
}
function repUserName(id) {
  return REP_USERS[id] || (id ? "Usuario del sistema" : "");
}
function repEquipList(record) {
  const raw = record.equipos_compatibles;
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map(String);
  const s = String(raw).trim();
  if (s.charAt(0) === "[") {
    try {
      const arr = JSON.parse(s);
      if (Array.isArray(arr)) return arr.map(String);
    } catch (e) { /* texto libre */ }
  }
  return s.split(/[,;|]/).map(function (x) { return x.trim(); }).filter(Boolean);
}
function repEquipLabel(code) {
  const eq = REP_KNOWN_EQUIPOS.find(function (e) { return e.codigo === code; });
  return eq ? eq.nombre : "";
}
function repDaysTo(dateStr) {
  const m = String(dateStr || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const target = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}
function repStockState(record) {
  const a = Number(record.stock_actual) || 0;
  const min = Number(record.stock_minimo) || 0;
  const max = Number(record.stock_maximo) || 0;
  if (a <= 0) return { id: "sin", label: "Stock bajo", cls: "b-danger" };
  if (a < min) return { id: "critico", label: "Stock bajo", cls: "b-danger" };
  if (a === min) return { id: "bajo", label: "Punto de reorden", cls: "b-warn" };
  if (max && a > max) return { id: "exceso", label: "Exceso", cls: "b-blue" };
  return { id: "normal", label: "Normal", cls: "b-ok" };
}
function repStockBadge(record) {
  const st = repStockState(record);
  return '<span class="badge ' + st.cls + '"><i></i>' + st.label + "</span>";
}
function repExpiryState(record) {
  const d = record.fecha_vencimiento;
  if (!d) return null;
  const days = repDaysTo(d);
  if (days == null) return null;
  if (days < 0) return { id: "vencido", label: "Vencido", cls: "b-danger", days: days };
  if (days <= 90) return { id: "porvencer", label: "Por vencer", cls: "b-warn", days: days };
  return { id: "vigente", label: "Vigente", cls: "b-ok", days: days };
}
function repExpiryBadge(record) {
  const st = repExpiryState(record);
  if (!st) return '<span class="no">—</span>';
  return '<span class="badge ' + st.cls + '"><i></i>' + st.label + "</span>";
}
function repCustodyLabel(record) {
  const mode = record.modalidad_resguardo || "Sin asignar";
  const responsible = record.tipo_responsable === "Institución"
    ? (record.institucion_resguardo || "")
    : (record.responsable_resguardo || "");
  const date = record.fecha_retorno || "";
  return esc(mode) + (responsible ? '<br><span class="cell-muted">' + esc(responsible) + "</span>" : "") +
    (date ? '<br><span class="cell-muted">Fecha: ' + esc(fmtDate(date)) + "</span>" : "");
}
function repStockBar(record, big) {
  const a = Number(record.stock_actual) || 0;
  const min = Number(record.stock_minimo) || 0;
  const max = Number(record.stock_maximo) || 0;
  const ref = max || Math.max(min * 3, a, 1);
  const pct = Math.max(0, Math.min(100, Math.round((a / ref) * 100)));
  const st = repStockState(record);
  return '<div class="stock-bar' + (big ? " big" : "") + ' st-' + st.id + '"><span style="width:' + pct + '%"></span></div>';
}

function repIsDeveloperMode() {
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
        const value = String(raw).toLowerCase();
        if (/desarrollador|developer/.test(value)) return true;
      }
    } catch (e) { /* modo no disponible */ }
  }
  return !hasExplicit;
}

/* ---------- Persistencia ---------- */
function repLoad() {
  let loaded = false;
  try {
    const raw = localStorage.getItem(REP_LS_KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        repuestos = parsed;
        loaded = true;
      }
    }
  } catch (e) { /* almacenamiento no disponible */ }
  if (!loaded) {
    repuestos = repSeed();
    repSave();
  }

  let loadedMovs = false;
  try {
    const rawMov = localStorage.getItem(REP_MOV_KEY);
    if (rawMov !== null) {
      const parsedMov = JSON.parse(rawMov);
      if (Array.isArray(parsedMov)) {
        movimientos = parsedMov;
        loadedMovs = true;
      }
    }
  } catch (e) { /* almacenamiento no disponible */ }
  if (!loadedMovs) {
    movimientos = repSeedMovs();
    repSaveMovs();
  } else {
    let migrated = false;
    movimientos = movimientos.map(function (m) {
      if (m && m.id_movimiento && m.tipo_movimiento) return m;
      migrated = true;
      const tipo = m.tipo || m.tipo_movimiento || "Ajuste";
      const rawQty = Number(m.cantidad) || 0;
      const signed = tipo === "Salida" ? -Math.abs(rawQty) : rawQty;
      return {
        id_movimiento: m.id_movimiento || m.id || uuid(),
        id_repuesto: m.id_repuesto || m.repuesto_id || "",
        codigo_interno: m.codigo_interno || "",
        nombre: m.nombre || "",
        tipo_movimiento: tipo,
        cantidad: signed,
        stock_anterior: Number(m.stock_anterior != null ? m.stock_anterior : (m.stock_antes || 0)),
        stock_posterior: Number(m.stock_posterior != null ? m.stock_posterior : (m.stock_despues || 0)),
        id_orden_trabajo: m.id_orden_trabajo || "",
        id_equipo: m.id_equipo || "",
        id_usuario: m.id_usuario || m.by || REP_ADMIN_ID,
        id_proveedor: m.id_proveedor || "",
        numero_documento: m.numero_documento || "",
        lote_repuesto: m.lote_repuesto || "",
        fecha_movimiento: m.fecha_movimiento || m.at || nowStamp(),
        observacion: m.observacion || m.motivo || ""
      };
    });
    if (migrated) repSaveMovs();
  }
  try {
    const rawSolicitudes = localStorage.getItem(REP_SOLICITUDES_KEY);
    const parsedSolicitudes = rawSolicitudes ? JSON.parse(rawSolicitudes) : [];
    repSolicitudes = Array.isArray(parsedSolicitudes) ? parsedSolicitudes : [];
  } catch (e) {
    repSolicitudes = [];
  }
}
function repSave() {
  try { localStorage.setItem(REP_LS_KEY, JSON.stringify(repuestos)); } catch (e) { /* modo solo lectura */ }
}
function repSaveMovs() {
  try { localStorage.setItem(REP_MOV_KEY, JSON.stringify(movimientos)); } catch (e) { /* modo solo lectura */ }
}
function repSaveSolicitudes() {
  try { localStorage.setItem(REP_SOLICITUDES_KEY, JSON.stringify(repSolicitudes)); } catch (e) { /* modo solo lectura */ }
}
function repLowStockItems() {
  return repuestos.filter(function (r) {
    return Number(r.stock_actual) <= Number(r.stock_minimo);
  });
}
function renderSolicitudesView() {
  const low = repLowStockItems();
  const badge = document.getElementById("repLowStockBadge");
  if (badge) {
    badge.textContent = String(low.length);
    badge.hidden = low.length === 0;
  }
  const count = document.getElementById("repLowStockCount");
  if (count) count.textContent = low.length + (low.length === 1 ? " crítico" : " críticos");
  const list = document.getElementById("repLowStockList");
  if (list) {
    list.innerHTML = low.length ? low.map(function (r) {
      const suggested = Math.max(1, (Number(r.stock_minimo) || 0) * 2 - (Number(r.stock_actual) || 0));
      const active = repSolicitudes.find(function (s) {
        return s.id_repuesto === r.id_repuesto && s.estado !== "Recibido";
      });
      return '<article class="rep-low-stock-item">' +
        '<div><div class="eq-name">' + esc(r.nombre || "Repuesto") + '</div>' +
        '<div class="eq-sub mono">' + esc(r.codigo_interno || "—") + ' · N° Parte ' + esc(r.numero_parte || "No registrado") + '</div></div>' +
        '<div class="rep-low-stock-meta"><span><b>' + esc(r.stock_actual) + '</b> actual</span><span><b>' + esc(r.stock_minimo) + '</b> mínimo</span></div>' +
        '<div class="rep-low-stock-foot">' +
        (isTrue(r.apoyo_vital) ? '<span class="badge b-warn">Apoyo Vital</span>' : '<span class="badge b-gray">Stock normal</span>') +
        (active ? '<span class="cell-muted">Solicitud ' + esc(active.estado) + '</span>' : "") +
        '<button class="btn" type="button" data-rep-request="' + esc(r.id_repuesto) + '" data-rep-suggested="' + suggested + '">Solicitar (' + suggested + ')</button>' +
        '</div></article>';
    }).join("") : '<div class="empty"><span class="ic material-symbols-rounded">check_circle</span><h3>Sin alertas de stock mínimo pendiente</h3></div>';
  }
  const body = document.getElementById("repSolicitudesBody");
  if (body) {
    body.innerHTML = repSolicitudes.length ? repSolicitudes.slice().sort(function (a, b) {
      return String(b.fecha_solicitud).localeCompare(String(a.fecha_solicitud));
    }).map(function (s) {
      let action = "";
      if (s.estado === "Pendiente") action = '<button class="btn" type="button" data-rep-sol-state="' + esc(s.id_solicitud) + '" data-next="En compra / OC">En compra / OC</button>';
      else if (s.estado === "En compra / OC") action = '<button class="btn" type="button" data-rep-sol-state="' + esc(s.id_solicitud) + '" data-next="Recibido">Recibido</button>';
      else action = '<span class="badge b-ok">Completado</span>';
      const priorityClass = s.prioridad.indexOf("Urgente") >= 0 ? "b-warn" : "b-gray";
      const stateClass = s.estado === "Recibido" ? "b-ok" : (s.estado === "En compra / OC" ? "b-blue" : "b-warn");
      return '<tr>' +
        '<td class="mono"><b>' + esc(s.id_solicitud) + '</b></td>' +
        '<td><div class="eq-name">' + esc(s.nombre_repuesto) + '</div><div class="eq-sub mono">' + esc(s.codigo_repuesto) + '</div></td>' +
        '<td class="mono">' + esc(s.cantidad_solicitada) + '</td>' +
        '<td><span class="badge ' + priorityClass + '">' + esc(s.prioridad) + '</span></td>' +
        '<td><span class="badge ' + stateClass + '">' + esc(s.estado) + '</span></td>' +
        '<td>' + action + '</td></tr>';
    }).join("") : '<tr><td colspan="6"><div class="empty"><h3>Sin solicitudes registradas</h3></div></td></tr>';
  }
}
function repConsumoRows() {
  const reales = movimientos.filter(function (m) {
    const tipo = String(m.tipo_movimiento || m.tipo || "").toLowerCase();
    const ot = m.id_orden_trabajo || m.ot || m.orden || "";
    const equipo = m.id_equipo || m.equipo_codigo || m.codigo_equipo || "";
    return tipo === "salida" && (String(ot).trim() || String(equipo).trim());
  }).map(function (m) {
    const repuesto = repuestos.find(function (r) { return r.id_repuesto === (m.id_repuesto || m.repuesto_id); });
    const equipoCode = m.id_equipo || m.equipo_codigo || m.codigo_equipo || "";
    let equipoName = m.equipo_nombre || m.nombre_equipo || "";
    if (!equipoName) {
      try {
        const equipos = JSON.parse(localStorage.getItem("cmms_biomedico_equipos_v1") || "[]");
        const equipo = Array.isArray(equipos) ? equipos.find(function (e) { return e.codigo_interno === equipoCode; }) : null;
        equipoName = equipo ? (equipo.nombre_equipo || "") : "";
      } catch (e) { equipoName = ""; }
    }
    const costoMaster = Number(repuesto && repuesto.costo_unitario);
    const costoMovimiento = Number(m.costo_unitario);
    return {
      fecha:m.fecha_movimiento || m.at || "",
      orden:m.id_orden_trabajo || m.ot || m.orden || "Sin OS",
      repuesto:repuesto ? (repuesto.nombre || "") : (m.nombre || "Repuesto"),
      numero_parte:repuesto ? (repuesto.codigo_interno || repuesto.numero_parte || "") : (m.codigo_interno || ""),
      equipo_codigo:equipoCode,
      equipo_nombre:equipoName,
      cantidad:Math.abs(Number(m.cantidad) || 0),
      costo_unitario:Number.isFinite(costoMovimiento) && costoMovimiento > 0 ? costoMovimiento : (Number.isFinite(costoMaster) ? costoMaster : 0),
      tecnico:m.tecnico || m.nombre_tecnico_responsable || repUserName(m.id_usuario || m.by),
      observacion:m.observacion || m.motivo || ""
    };
  });
  if (reales.length) return { rows:reales, real:true };
  return { rows:Array.isArray(window.REPUESTOS_CONSUMO_EJEMPLO) ? window.REPUESTOS_CONSUMO_EJEMPLO : [], real:false };
}
function repExportConsumo() {
  const rows = window.__REP_CONSUMO_CURRENT_ROWS || repConsumoRows().rows;
  const csv = [
    ["Fecha","Orden / PM","Repuesto","N° Parte","Equipo","Código equipo","Cantidad","Costo unitario","Costo estimado","Técnico","Observación"],
    ].concat(rows.map(function (r) {
    const cantidad = Number(r.cantidad) || 0;
    const costo = Number(r.costo_unitario) || 0;
    return [r.fecha,r.orden,r.repuesto,r.numero_parte,r.equipo_nombre,r.equipo_codigo,cantidad,costo,cantidad*costo,r.tecnico,r.observacion];
  }));
  const text = csv.map(function (row) {
    return row.map(function (value) { return '"' + String(value == null ? "" : value).replace(/"/g,'""') + '"'; }).join(",");
  }).join("\n");
  const blob = new Blob(["\ufeff"+text], { type:"text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "consumo-repuestos-por-ot.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  repLogAudit("Exportar", "Exportación de consumo por OT/Equipo", "Exportación CSV de " + rows.length + " consumos.", "download");
}
function renderConsumoView() {
  const result = repConsumoRows();
  const q = repConsumoFilters.q.toLowerCase();
  const rows = result.rows.filter(function (r) {
    if (repConsumoFilters.equipo && r.equipo_codigo !== repConsumoFilters.equipo) return false;
    if (!q) return true;
    return [r.fecha,r.orden,r.repuesto,r.numero_parte,r.equipo_codigo,r.equipo_nombre,r.tecnico,r.observacion].join(" ").toLowerCase().indexOf(q) >= 0;
  }).sort(function (a, b) { return String(b.fecha).localeCompare(String(a.fecha)); });
  const banner = document.getElementById("repConsumoBanner");
  if (banner) banner.hidden = result.real;
  const filter = document.getElementById("repConsumoEquipFilter");
  if (filter) {
    const selected = filter.value;
    const codes = [];
    result.rows.forEach(function (r) { if (r.equipo_codigo && codes.indexOf(r.equipo_codigo) < 0) codes.push(r.equipo_codigo); });
    filter.innerHTML = '<option value="">Todos los equipos</option>' + codes.map(function (code) {
      const row = result.rows.find(function (r) { return r.equipo_codigo === code; });
      return '<option value="' + esc(code) + '"' + (selected === code ? " selected" : "") + '>' + esc(code) + (row && row.equipo_nombre ? " · " + esc(row.equipo_nombre) : "") + '</option>';
    }).join("");
  }
  const units = rows.reduce(function (sum, r) { return sum + (Number(r.cantidad) || 0); }, 0);
  const cost = rows.reduce(function (sum, r) { return sum + (Number(r.cantidad) || 0) * (Number(r.costo_unitario) || 0); }, 0);
  const stats = document.getElementById("repConsumoStats");
  if (stats) stats.innerHTML =
    '<article class="stat"><div class="stat-label">Salidas por OT registradas</div><div class="stat-value">' + rows.length + '</div></article>' +
    '<article class="stat"><div class="stat-label">Unidades consumidas</div><div class="stat-value">' + units + '</div></article>' +
    '<article class="stat"><div class="stat-label">Costo acumulado</div><div class="stat-value">' + esc(repMoney(cost, "BOB")) + '</div></article>';
  const body = document.getElementById("repConsumoBody");
  if (body) {
    body.innerHTML = rows.length ? rows.map(function (r) {
      const estimated = (Number(r.cantidad) || 0) * (Number(r.costo_unitario) || 0);
      return '<tr>' +
        '<td class="mono">' + esc(fmtDateTime(r.fecha)) + '</td>' +
        '<td><div class="eq-name mono">' + esc(r.orden) + '</div><div class="eq-sub">PM / OS</div></td>' +
        '<td><div class="eq-name">' + esc(r.repuesto) + '</div><div class="eq-sub mono">' + esc(r.numero_parte || "—") + '</div></td>' +
        '<td><div class="eq-name">' + esc(r.equipo_nombre || "Equipo") + '</div><div class="eq-sub mono">' + esc(r.equipo_codigo || "—") + '</div></td>' +
        '<td class="mono">' + esc(r.cantidad) + '</td>' +
        '<td class="mono">' + esc(repMoney(estimated, "BOB")) + '</td>' +
        '<td><div class="eq-name">' + esc(r.tecnico || "Sin asignar") + '</div><div class="eq-sub">' + esc(r.observacion || "—") + '</div></td>' +
        '</tr>';
    }).join("") : '<tr><td colspan="7"><div class="empty"><h3>Sin consumos registrados</h3></div></td></tr>';
  }
  window.__REP_CONSUMO_CURRENT_ROWS = rows;
}
function repLogAudit(type, title, detail, icon) {
  try {
    const raw = JSON.parse(localStorage.getItem("cmms_biomedico_historial_v1") || "[]");
    const list = Array.isArray(raw) ? raw : [];
    list.unshift({
      id: uuid(),
      type: type,
      at: nowStamp(),
      title: title,
      detail: detail || "",
      icon: icon || "inventory_2",
      module: "Repuestos"
    });
    if (list.length > 400) list.length = 400;
    localStorage.setItem("cmms_biomedico_historial_v1", JSON.stringify(list));
  } catch (e) { /* sin almacenamiento */ }
}
function repAddMovement(record, tipo, cantidad, before, after, observacion, extra) {
  const signed = tipo === "Salida" ? -Math.abs(Number(cantidad)) : Number(cantidad);
  const mov = Object.assign({
    id_movimiento: uuid(),
    id_repuesto: record.id_repuesto,
    codigo_interno: record.codigo_interno,
    nombre: record.nombre,
    tipo_movimiento: tipo,
    cantidad: signed,
    stock_anterior: before,
    stock_posterior: after,
    id_orden_trabajo: "",
    id_equipo: "",
    id_usuario: REP_ADMIN_ID,
    id_proveedor: "",
    numero_documento: "",
    lote_repuesto: record.lote || "",
    fecha_movimiento: nowStamp(),
    observacion: observacion || ""
  }, extra || {});
  movimientos.unshift(mov);
  repSaveMovs();
  return mov;
}
function repRefreshDetailIfOpen(id) {
  if (repDetailId !== id) return;
  const overlay = document.getElementById("detailOverlay");
  if (overlay && overlay.classList.contains("open")) repOpenDetail(id);
}

/* ---------- Filtros ---------- */
function repGetFiltered() {
  const q = repFilters.q.trim().toLowerCase();
  return repuestos.filter(function (r) {
    if (repFilters.categoria && r.categoria !== repFilters.categoria) return false;
    if (repFilters.stock && repStockState(r).id !== repFilters.stock) return false;
    if (repFilters.proveedor) {
      if (r.proveedor_id !== repFilters.proveedor && r.proveedor_alternativo_id !== repFilters.proveedor) return false;
    }
    if (q) {
      const hay = [
        r.nombre, r.codigo_interno, r.codigo_fabricante, r.descripcion, r.categoria,
        r.subcategoria, r.marca_aplica, r.ubicacion_almacen, r.lote,
        repEquipList(r).join(" "), repSupplierName(r.proveedor_id),
        repSupplierName(r.proveedor_alternativo_id)
      ].join(" ").toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    if (repQuickFilter === "critico") {
      const st = repStockState(r);
      if (st.id !== "critico" && st.id !== "sin") return false;
    }
    if (repQuickFilter === "porvencer") {
      const exp = repExpiryState(r);
      if (!exp || (exp.id !== "porvencer" && exp.id !== "vencido")) return false;
    }
    if (repQuickFilter === "apoyovital") {
      const hay = [r.nombre, r.descripcion, r.categoria, r.subcategoria].join(" ").toLowerCase();
      if (!/(vital|vida|cr[ií]tico|uci|respir|desfibr|anest|bomba|ventil)/.test(hay)) return false;
    }
    return true;
  });
}
function repFillSelect(el, values, label) {
  if (!el) return;
  el.innerHTML = '<option value="">' + esc(label) + "</option>" +
    values.map(function (v) { return '<option value="' + esc(v) + '">' + esc(v) + "</option>"; }).join("");
}
function repFillStockSelect(el) {
  if (!el) return;
  const opts = [
    ["sin", "Sin stock"], ["critico", "Crítico"], ["bajo", "Bajo"],
    ["normal", "Normal"], ["exceso", "Exceso"]
  ];
  el.innerHTML = '<option value="">Todo el stock</option>' +
    opts.map(function (o) { return '<option value="' + o[0] + '">' + o[1] + "</option>"; }).join("");
}
function repFillSupplierSelect(el) {
  if (!el) return;
  el.innerHTML = '<option value="">Todos los proveedores</option>' +
    REP_SUPPLIERS.map(function (s) {
      return '<option value="' + esc(s.id) + '">' + esc(s.nombre) + "</option>";
    }).join("");
}

/* ---------- Render catálogo ---------- */
function repRenderStats() {
  const total = repuestos.length;
  const reposicion = repuestos.filter(function (r) {
    return (Number(r.stock_actual) || 0) <= (Number(r.stock_minimo) || 0);
  }).length;
  const valor = repuestos.reduce(function (sum, r) {
    const n = Number(r.costo_unitario) || 0;
    const q = Number(r.stock_actual) || 0;
    return sum + n * q * (r.moneda === "USD" ? REP_FX_RATE : 1);
  }, 0);
  const usdCount = repuestos.filter(function (r) { return r.moneda === "USD"; }).length;
  const vencimientos = repuestos.filter(function (r) {
    const st = repExpiryState(r);
    return st && st.days <= 90;
  }).length;

  document.getElementById("repStats").innerHTML =
    '<div class="stat"><div class="stat-top"><span>Total de repuestos</span><span class="stat-icon">' + REP_ICONS.box + '</span></div><div class="stat-value">' + total + '</div><div class="stat-sub">referencias en el almacén</div></div>' +
    '<div class="stat"><div class="stat-top"><span>Requieren reposición</span><span class="stat-icon">' + REP_ICONS.alert + '</span></div><div class="stat-value">' + reposicion + '</div><div class="stat-sub">stock actual ≤ punto de reorden</div></div>' +
    '<div class="stat"><div class="stat-top"><span>Valor del inventario</span><span class="stat-icon">' + REP_ICONS.money + '</span></div><div class="stat-value">BOB ' + repCompactMoney(valor) + '</div><div class="stat-sub">' + (usdCount ? usdCount + " ítem(s) en USD convertidos a " + REP_FX_RATE : "costo × stock actual") + '</div></div>' +
    '<div class="stat"><div class="stat-top"><span>Vencen en 90 días</span><span class="stat-icon">' + REP_ICONS.expiry + '</span></div><div class="stat-value">' + vencimientos + '</div><div class="stat-sub">insumos vencidos o por vencer</div></div>';
}

function repRenderTable() {
  const list = repGetFiltered();
  const visible = repPager.slice(list);
  const count = document.getElementById("repResultCount");
  if (count) count.textContent = list.length + " de " + repuestos.length + " repuestos";
  const tableCard = document.getElementById("repTableCard");
  const cardGrid = document.getElementById("repCardGrid");
  if (tableCard) tableCard.hidden = repViewMode !== "tabla";
  if (cardGrid) cardGrid.hidden = repViewMode !== "tarjetas";

  if (!visible.length) {
    const empty = '<tr><td colspan="9"><div class="empty"><span class="ic">' + REP_ICONS.filter + '</span><h3>No hay repuestos que coincidan</h3><p>Ajusta la búsqueda o los filtros, o crea un repuesto nuevo.</p></div></td></tr>';
    document.getElementById("repuestosBody").innerHTML = empty;
    if (cardGrid) cardGrid.innerHTML = '<div class="empty" style="grid-column:1/-1"><span class="ic">' + REP_ICONS.filter + '</span><h3>No hay repuestos que coincidan</h3><p>Ajusta la búsqueda o los filtros, o crea un repuesto nuevo.</p></div>';
    return;
  }

  if (cardGrid) cardGrid.innerHTML = visible.map(function (r) {
    const st = repStockState(r);
    const exp = repExpiryState(r);
    const docCount = typeof repDocumentsFor === "function" ? repDocumentsFor(r).length : 0;
    const equipment = repEquipList(r).join(", ") || "Sin equipo asociado";
    const provider = repSupplierName(r.proveedor_id) || "Sin proveedor";
    return '<article class="rep-card" data-id="' + esc(r.id_repuesto) + '">' +
      '<div class="rep-card-head"><div><span class="rep-card-pn">' + esc(r.codigo_interno || "Sin PN") + '</span><h3>' + esc(r.nombre || "Sin nombre") + '</h3></div>' +
      '<span class="badge ' + st.cls + '"><i></i>' + esc(st.label) + '</span></div>' +
      '<dl class="rep-card-meta"><div><dt>Marca / modelo</dt><dd>' + esc(r.marca_aplica || "—") + ' · ' + esc(r.codigo_fabricante || "Sin modelo") + '</dd></div>' +
      '<div><dt>Equipo asociado</dt><dd>' + esc(equipment) + '</dd></div><div><dt>Proveedor</dt><dd>' + esc(provider) + '</dd></div></dl>' +
      '<div class="rep-card-stock"><div><b>' + esc(r.stock_actual) + '</b><span>Stock / mínimo ' + esc(r.stock_minimo) + '</span></div>' + repStockBar(r, true) + '</div>' +
      '<div class="rep-card-bottom"><span><b>Vencimiento</b> ' + esc(r.fecha_vencimiento ? fmtDate(r.fecha_vencimiento) : "—") + '</span>' +
      '<span><b>Costo</b> ' + repMoney(r.costo_unitario, r.moneda) + '</span>' +
      (exp ? '<span class="badge ' + exp.cls + '"><i></i>' + esc(exp.label) + '</span>' : '') + '</div>' +
      '<div class="action-stack rep-card-actions">' + repCardActions(r, docCount) + '</div>' +
    '</article>';
  }).join("");

  document.getElementById("repuestosBody").innerHTML = visible.map(function (r) {
    const st = repStockState(r);
    const equipos = repEquipList(r);
    const eqSub = equipos.length
      ? equipos.map(function (c) { return repEquipLabel(c) ? c + " · " + repEquipLabel(c) : c; }).join(" · ")
      : "Sin equipos asignados";
    const exp = repExpiryState(r);
    const docCount = typeof repDocumentsFor === "function" ? repDocumentsFor(r).length : 0;
    const expCell = exp
      ? '<div class="cell-main mono">' + esc(fmtDate(r.fecha_vencimiento)) + '</div><div class="cell-muted">' + repExpiryBadge(r) + "</div>"
      : '<span class="no">—</span>';
    const stockSub = "mín " + (r.stock_minimo === "" ? "—" : r.stock_minimo) +
      (r.stock_maximo !== "" && r.stock_maximo != null ? " · máx " + r.stock_maximo : "");
    return '<tr data-id="' + esc(r.id_repuesto) + '">' +
      '<td><div class="eq-name">' + esc(r.nombre || "Sin nombre") + '</div><div class="eq-sub">' + esc(r.codigo_interno || "Sin código") +
        (r.codigo_fabricante ? " · " + esc(r.codigo_fabricante) : "") + '</div></td>' +
      '<td><div class="cell-main">' + esc(r.categoria || "—") + '</div><div class="cell-muted">' + esc(r.subcategoria || "") + '</div></td>' +
      '<td><div class="cell-main">' + esc(r.marca_aplica || "—") + '</div><div class="cell-muted" title="' + esc(eqSub) + '">' +
        (equipos.length ? esc(equipos.join(" · ")) : "Sin equipos asignados") + '</div></td>' +
      '<td><div class="stock-cell"><div class="stock-line"><b>' + esc(r.stock_actual) + '</b><span>' + esc(stockSub) + '</span>' +
        '<span class="badge ' + st.cls + '"><i></i>' + st.label + '</span></div>' + repStockBar(r) + '</div></td>' +
      '<td><div class="cell-main">' + esc(r.ubicacion_almacen || "—") + '</div><div class="cell-muted">' +
        (r.lote ? "Lote " + esc(r.lote) : "") + '</div></td>' +
      '<td><div class="cell-main mono">' + repMoney(r.costo_unitario, r.moneda) + '</div><div class="cell-muted">' +
        (r.tiempo_entrega_dias !== "" && r.tiempo_entrega_dias != null ? "Entrega " + esc(r.tiempo_entrega_dias) + " días" : "Plazo no definido") + '</div></td>' +
      '<td>' + expCell + '</td>' +
      '<td>' + repCustodyLabel(r) + '</td>' +
      '<td class="td-actions"><div class="action-stack">' +
        repCardActions(r, docCount) + '</div></td>' +
    '</tr>';
  }).join("");
}

function repCardActions(r, docCount) {
  const id = esc(r.id_repuesto);
  const disabled = (Number(r.stock_actual) || 0) <= 0 ? " disabled" : "";
  const fixedUrls = [r && r.foto_url, r && r.etiqueta_placa_url]
    .map(function (url) { return String(url || "").trim(); })
    .filter(Boolean);
  const fixedCount = fixedUrls.filter(function (url, index) { return fixedUrls.indexOf(url) === index; }).length;
  const galleryCount = typeof repPhotos !== "undefined" && Array.isArray(repPhotos[r.id_repuesto])
    ? repPhotos[r.id_repuesto].length
    : 0;
  const photoCount = fixedCount + galleryCount;
  return '<div class="action-line">' +
    '<button class="icon-btn" data-action="purchase" data-id="' + id + '" title="Solicitar compra" aria-label="Solicitar compra"><span class="ic material-symbols-rounded" aria-hidden="true">shopping_cart</span></button>' +
    '<button class="icon-btn" data-action="consume"' + disabled + ' data-id="' + id + '" title="Registrar consumo" aria-label="Registrar consumo"><span class="ic material-symbols-rounded" aria-hidden="true">output</span></button>' +
    '<button class="icon-btn" data-action="custody" data-id="' + id + '" title="Resguardo / Préstamo" aria-label="Resguardo / Préstamo"><span class="ic material-symbols-rounded" aria-hidden="true">swap_horiz</span></button>' +
    '<button class="icon-btn doc-action" data-action="docs" data-id="' + id + '" title="Documentos (' + docCount + ')" aria-label="Documentos: ' + docCount + '"><span class="ic material-symbols-rounded" aria-hidden="true">attach_file</span>' + (docCount ? '<span class="doc-badge">' + docCount + '</span>' : '') + '</button>' +
    '<button class="icon-btn doc-action" data-action="photos" data-id="' + id + '" title="Fotos (' + photoCount + ')" aria-label="Fotos: ' + photoCount + '"><span class="ic material-symbols-rounded" aria-hidden="true">photo_camera</span>' + (photoCount ? '<span class="doc-badge">' + photoCount + '</span>' : '') + '</button>' +
    '<button class="icon-btn" data-action="qr" data-id="' + id + '" title="Etiqueta QR" aria-label="Etiqueta QR"><span class="ic material-symbols-rounded" aria-hidden="true">qr_code_2</span></button>' +
  '</div><div class="action-line">' +
    '<button class="icon-btn" data-action="view" data-id="' + id + '" title="Ver detalle" aria-label="Ver detalle">' + REP_ICONS.eye + '</button>' +
    '<button class="icon-btn" data-action="edit" data-id="' + id + '" title="Editar" aria-label="Editar">' + REP_ICONS.pencil + '</button>' +
    '<button class="icon-btn danger" data-action="delete" data-id="' + id + '" title="Eliminar" aria-label="Eliminar">' + REP_ICONS.trash + '</button>' +
  '</div>';
}

/* ---------- Render diccionario ---------- */
function repRenderDictionary() {
  const reqCount = REP_FIELDS.filter(function (f) { return f.obligatorio === "si"; }).length;
  const mvpCount = REP_FIELDS.filter(function (f) { return f.fase === "MVP"; }).length;
  const extCount = REP_FIELDS.filter(function (f) { return f.fase === "Extendido"; }).length;
  const countEl = document.getElementById("repDictFieldCount");
  if (countEl) countEl.textContent = REP_FIELDS.length;

  document.getElementById("repDictSummary").innerHTML =
    '<span class="chip"><b>' + REP_FIELDS.length + '</b> campos</span>' +
    '<span class="chip"><b>' + REP_GROUPS.length + '</b> categorías</span>' +
    '<span class="chip"><b>' + reqCount + '</b> obligatorios</span>' +
    '<span class="chip"><b>' + mvpCount + '</b> en MVP</span>' +
    '<span class="chip"><b>' + extCount + '</b> extendidos</span>';

  const chips = [{ id: "todos", label: "Todos", count: REP_FIELDS.length }].concat(
    REP_GROUPS.map(function (g) {
      return { id: g.id, label: g.label, count: REP_FIELDS.filter(function (f) { return f.grupo === g.id; }).length };
    })
  );
  document.getElementById("repDictChips").innerHTML = chips.map(function (c) {
    return '<button class="gchip' + (repDictGroup === c.id ? " active" : "") + '" data-group="' + c.id + '">' +
      esc(c.label) + " · " + c.count + "</button>";
  }).join("");

  const q = repDictQuery.trim().toLowerCase();
  const html = REP_GROUPS.filter(function (g) { return repDictGroup === "todos" || g.id === repDictGroup; }).map(function (g) {
    const fields = REP_FIELDS.filter(function (f) {
      if (f.grupo !== g.id) return false;
      if (!q) return true;
      return [f.campo, REP_LABELS[f.campo] || "", f.descripcion, f.regla, f.ejemplo]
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
          '<td><span class="fname">' + esc(REP_LABELS[f.campo] || f.campo) + '</span><span class="ftech">' + esc(f.campo) + '</span></td>' +
          '<td><span class="type-tag">' + esc(f.tipo) + '</span></td>' +
          '<td>' + repObligBadge(f.obligatorio) + '</td>' +
          '<td>' + (f.clave ? '<span class="mini-badge opt">' + esc(f.clave) + '</span>' : '<span class="no">—</span>') + '</td>' +
          '<td>' + esc(f.descripcion || "—") + example + '</td>' +
          '<td>' + esc(f.regla || "—") + '</td>' +
          '<td><span class="mini-badge ' + (f.fase === "MVP" ? "mvp" : "ext") + '">' + esc(f.fase) + '</span></td>' +
        '</tr>';
      }).join("") +
      '</tbody></table></div></div>';
  }).join("");

  document.getElementById("repDictGroups").innerHTML = html ||
    '<div class="card"><div class="empty"><span class="ic">' + REP_ICONS.search + '</span><h3>Sin resultados</h3><p>No hay campos que coincidan con la búsqueda.</p></div></div>';

  const view = document.getElementById("view-diccionario");
  if (view) {
    const old = view.querySelector("[data-rep-developer]");
    if (!repIsDeveloperMode()) {
      if (old) old.remove();
    } else if (!old) {
      view.insertAdjacentHTML("beforeend",
      '<article class="card users-section-card" data-rep-developer style="margin-top:14px">' +
      '<div class="users-section-head"><span class="users-info-label">Solo Cuenta Desarrollador</span><h2>Panel Técnico · Repuestos</h2></div>' +
      '<div class="users-card-grid three">' +
      '<article class="users-info-card"><h3>Bitácora local del módulo</h3><p>v0.5.9 · Inventario, kardex, resguardos, fotografías y documentos se conservan en claves localStorage específicas del módulo.</p></article>' +
      '<article class="users-info-card"><h3>Lógica técnica y relaciones</h3><p>Repuestos se relaciona con Equipos, Proveedores y Usuarios; el consumo futuro podrá recibir referencias de Órdenes y Preventivo.</p></article>' +
      '<article class="users-info-card"><h3>Notas de cambio a futuro</h3><p>Sincronización con backend, trazabilidad criptográfica, permisos por rol y conciliación automática de lotes.</p></article>' +
      '</div></article>');
    }
  }
}

/* ---------- Render movimientos ---------- */
function repRenderMovStats() {
  const total = movimientos.length;
  const entradas = movimientos.filter(function (m) { return (m.tipo_movimiento || m.tipo) === "Entrada"; }).length;
  const salidas = movimientos.filter(function (m) { return (m.tipo_movimiento || m.tipo) === "Salida"; }).length;
  const ajustes = movimientos.filter(function (m) { const t = m.tipo_movimiento || m.tipo; return t === "Ajuste" || t === "Devolucion"; }).length;
  const el = document.getElementById("repMovSummary");
  if (!el) return;
  el.innerHTML =
    '<span class="chip"><b>' + total + '</b> movimientos</span>' +
    '<span class="chip"><b>' + entradas + '</b> entradas</span>' +
    '<span class="chip"><b>' + salidas + '</b> salidas</span>' +
    '<span class="chip"><b>' + ajustes + '</b> ajustes / devoluciones</span>';
}

function repFillMovFilters() {
  const repSel = document.getElementById("repMovRepuesto");
  if (repSel) {
    const prev = repSel.value;
    repSel.innerHTML = '<option value="">Todos los repuestos</option>' +
      repuestos.map(function (r) {
        return '<option value="' + esc(r.id_repuesto) + '">' + esc(r.codigo_interno + " · " + r.nombre) + "</option>";
      }).join("");
    repSel.value = prev;
  }
  const eqSel = document.getElementById("repMovEquipo");
  if (eqSel) {
    const prevEq = eqSel.value;
    let eqList = [];
    try {
      const raw = JSON.parse(localStorage.getItem("cmms_biomedico_equipos_v1") || "[]");
      if (Array.isArray(raw) && raw.length) eqList = raw.map(function (e) { return { codigo: e.codigo_interno, nombre: e.nombre_equipo }; });
    } catch (e) {}
    if (!eqList.length) eqList = REP_KNOWN_EQUIPOS;
    eqSel.innerHTML = '<option value="">Todos los equipos</option>' +
      eqList.map(function (e) {
        return '<option value="' + esc(e.codigo) + '">' + esc(e.codigo + " · " + e.nombre) + "</option>";
      }).join("");
    eqSel.value = prevEq;
  }
}

function repGetMovs() {
  const q = repMovFilters.q.trim().toLowerCase();
  const otQ = repMovFilters.ot.trim().toLowerCase();
  return movimientos.filter(function (m) {
    const tipo = m.tipo_movimiento || m.tipo;
    if (repMovFilters.tipo && tipo !== repMovFilters.tipo) return false;
    if (repMovFilters.repuesto && (m.id_repuesto || m.repuesto_id) !== repMovFilters.repuesto) return false;
    if (repMovFilters.equipo && String(m.id_equipo || "") !== repMovFilters.equipo) return false;
    if (otQ && String(m.id_orden_trabajo || "").toLowerCase().indexOf(otQ) === -1) return false;
    if (q) {
      const hay = [
        m.nombre, m.codigo_interno, m.observacion, m.motivo, tipo,
        m.numero_documento, m.lote_repuesto, m.id_orden_trabajo, m.id_equipo,
        repUserName(m.id_usuario || m.by)
      ].join(" ").toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  }).sort(function (a, b) {
    return String(b.fecha_movimiento || b.at || "").localeCompare(String(a.fecha_movimiento || a.at || ""));
  });
}

function repRenderMovs() {
  repFillMovFilters();
  repRenderMovStats();
  const list = repGetMovs();
  const visible = repMovPager.slice(list);
  const count = document.getElementById("repMovCount");
  if (count) count.textContent = list.length + " de " + movimientos.length + " movimientos";
  const body = document.getElementById("repMovBody");
  if (!body) return;
  if (!visible.length) {
    body.innerHTML = '<tr><td colspan="7"><div class="empty"><span class="ic">' + REP_ICONS.swap + '</span><h3>Sin movimientos</h3><p>Registra una entrada, salida, ajuste o devolución desde el catálogo.</p></div></td></tr>';
    return;
  }
  body.innerHTML = visible.map(function (m) {
    const tipo = m.tipo_movimiento || m.tipo;
    const cls = (tipo === "Entrada" || tipo === "Devolucion") ? "b-ok" : (tipo === "Salida" ? "b-blue" : "b-gray");
    const qNum = Number(m.cantidad) || 0;
    const sign = qNum > 0 ? "+" : "";
    const qty = '<span class="mov-qty ' + (qNum > 0 ? "in" : (qNum < 0 ? "out" : "")) + '">' + sign + esc(qNum) + "</span>";
    const links = [
      m.id_orden_trabajo ? "OT: " + m.id_orden_trabajo : "",
      m.id_equipo ? "Eq: " + m.id_equipo : "",
      m.id_proveedor ? repSupplierName(m.id_proveedor) : ""
    ].filter(Boolean).join(" · ");
    const before = m.stock_anterior != null ? m.stock_anterior : m.stock_antes;
    const after = m.stock_posterior != null ? m.stock_posterior : m.stock_despues;
    return '<tr data-id="' + esc(m.id_repuesto || m.repuesto_id) + '">' +
      '<td><div class="cell-main mono">' + esc(fmtDateTime(m.fecha_movimiento || m.at)) + '</div><div class="cell-muted">' + esc(repUserName(m.id_usuario || m.by)) + '</div></td>' +
      '<td><div class="eq-name">' + esc(m.nombre || "Repuesto") + '</div><div class="eq-sub">' + esc(m.codigo_interno || "—") + (m.lote_repuesto ? " · Lote " + esc(m.lote_repuesto) : "") + '</div></td>' +
      '<td><span class="badge ' + cls + '"><i></i>' + esc(tipo === "Devolucion" ? "Devolución" : tipo) + '</span></td>' +
      '<td class="mono">' + qty + '</td>' +
      '<td><div class="cell-main mov-flow mono">' + esc(before) + ' <span class="ic">' + REP_ICONS.arrowRight + '</span> ' + esc(after) + '</div></td>' +
      '<td><div class="cell-main">' + esc(links || "—") + '</div></td>' +
      '<td><div class="cell-main">' + esc(m.observacion || m.motivo || "—") + '</div>' + (m.numero_documento ? '<div class="cell-muted mono">Doc: ' + esc(m.numero_documento) + '</div>' : "") + '</td>' +
    '</tr>';
  }).join("");
}

function repRenderAll() {
  repRenderStats();
  repRenderTable();
  repRenderDictionary();
  repRenderMovs();
  if (typeof repRenderCustody === "function") repRenderCustody();
  renderSolicitudesView();
  renderConsumoView();
}

/* ---------- Overlays ---------- */
function repSyncBodyScroll() {
  const any = document.querySelector(".overlay.open");
  document.body.style.overflow = any ? "hidden" : "";
}
function repOpenOverlay(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add("open");
  el.setAttribute("aria-hidden", "false");
  repSyncBodyScroll();
}
function repCloseOverlay(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove("open");
  el.setAttribute("aria-hidden", "true");
  repSyncBodyScroll();
}
function repToast(message) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.innerHTML = REP_ICONS.check + "<span>" + esc(message) + "</span>";
  el.classList.add("show");
  clearTimeout(repToastTimer);
  repToastTimer = setTimeout(function () { el.classList.remove("show"); }, 2800);
}
function repAskConfirm(opts) {
  repConfirmAction = opts.onConfirm || null;
  document.getElementById("confirmTitle").textContent = opts.title || "Confirmar";
  document.getElementById("confirmBody").innerHTML = opts.message || "";
  const ok = document.getElementById("confirmOk");
  ok.textContent = opts.confirmLabel || "Confirmar";
  ok.className = "btn " + (opts.tone === "primary" ? "primary" : "danger");
  repOpenOverlay("confirmOverlay");
}

function repRequestPurchase(id) {
  repOpenRequestModal(id);
}

function repOpenRequestModal(id, suggested) {
  const select = document.getElementById("repRequestRepuesto");
  if (select) {
    select.innerHTML = '<option value="">Seleccionar repuesto</option>' + repuestos.map(function (r) {
      return '<option value="' + esc(r.id_repuesto) + '"' + (id === r.id_repuesto ? " selected" : "") + '>' +
        esc(r.codigo_interno || "—") + " · " + esc(r.nombre || "Repuesto") + '</option>';
    }).join("");
  }
  let record = repuestos.find(function (r) { return r.id_repuesto === id; });
  if (record) {
    const qty = suggested != null ? Number(suggested) : Math.max(1, (Number(record.stock_minimo) || 0) * 2 - (Number(record.stock_actual) || 0));
    document.getElementById("repRequestCantidad").value = String(qty);
    document.getElementById("repRequestPrioridad").value = isTrue(record.apoyo_vital) ? "Urgente · Apoyo Vital" : "Normal";
  } else {
    document.getElementById("repRequestCantidad").value = "1";
  }
  document.getElementById("repRequestObservacion").value = "";
  repOpenOverlay("repRequestOverlay");
}

function repCreateSolicitude(e) {
  if (e) e.preventDefault();
  const idRepuesto = document.getElementById("repRequestRepuesto").value;
  const record = repuestos.find(function (r) { return r.id_repuesto === idRepuesto; });
  if (!record) { repToast("Selecciona un repuesto."); return; }
  const cantidad = parseInt(document.getElementById("repRequestCantidad").value, 10);
  if (!Number.isFinite(cantidad) || cantidad < 1) { repToast("Ingresa una cantidad válida."); return; }
  let number = 1;
  if (repSolicitudes.length) {
    const numbers = repSolicitudes.map(function (s) {
      const match = String(s.id_solicitud || "").match(/(\d+)$/);
      return match ? parseInt(match[1], 10) : 0;
    });
    number = Math.max.apply(null, numbers) + 1;
  }
  const stamp = nowStamp();
  const solicitud = {
    id_solicitud:"SOL-" + String(number).padStart(3, "0"),
    id_repuesto:record.id_repuesto,
    codigo_repuesto:record.codigo_interno || "",
    nombre_repuesto:record.nombre || "",
    cantidad_solicitada:cantidad,
    prioridad:document.getElementById("repRequestPrioridad").value,
    estado:"Pendiente",
    fecha_solicitud:stamp,
    fecha_actualizacion:stamp,
    creado_por:REP_ADMIN_ID,
    observacion:document.getElementById("repRequestObservacion").value.trim()
  };
  repSolicitudes.unshift(solicitud);
  repSaveSolicitudes();
  repLogAudit("Crear", "Solicitud de reposición creada: " + solicitud.id_solicitud + " · " + solicitud.nombre_repuesto + " · " + cantidad,
    "Solicitud registrada desde el módulo de Repuestos.", "add_shopping_cart");
  repCloseOverlay("repRequestOverlay");
  renderSolicitudesView();
  repToast("Solicitud " + solicitud.id_solicitud + " creada");
}

function repUpdateSolicitude(id, nextState) {
  const solicitud = repSolicitudes.find(function (s) { return s.id_solicitud === id; });
  if (!solicitud) return;
  const previous = solicitud.estado;
  solicitud.estado = nextState;
  solicitud.fecha_actualizacion = nowStamp();
  repSaveSolicitudes();
  repLogAudit("Modificar", "Solicitud " + solicitud.id_solicitud + ": " + previous + " → " + nextState,
    solicitud.nombre_repuesto + " · " + solicitud.cantidad_solicitada + " unidades.", "update");
  renderSolicitudesView();
  repToast("Solicitud actualizada a " + nextState);
}

/* ---------- Navegación ---------- */
function repSwitchView(view) {
  repCurrentView = view;
  if (window.CMMS_SHELL && typeof window.CMMS_SHELL.applyTab === "function") {
    window.CMMS_SHELL.applyTab("repuestos", view);
  }
  if (view === "movimientos") repRenderMovs();
  if (view === "solicitudes") renderSolicitudesView();
  if (view === "consumo") renderConsumoView();
  if (view === "resguardo" && typeof repRenderCustody === "function") repRenderCustody();
  if (view === "diccionario") repRenderDictionary();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ---------- Menú lateral retráctil ---------- */
function repSetSidebarCollapsed(collapsed, persist) {
  document.documentElement.classList.toggle("sidebar-collapsed", collapsed);
  const btn = document.getElementById("sidebarToggle");
  if (btn) {
    const label = collapsed ? "Expandir menú" : "Contraer menú";
    btn.innerHTML = collapsed ? REP_ICONS.panelRight : REP_ICONS.panelLeft;
    btn.title = label;
    btn.setAttribute("aria-label", label);
    btn.setAttribute("aria-expanded", String(!collapsed));
  }
  if (persist) {
    try { localStorage.setItem(REP_SIDEBAR_KEY, collapsed ? "collapsed" : "expanded"); } catch (e) { /* sin almacenamiento */ }
  }
}
function repInitSidebar() {
  let collapsed = document.documentElement.classList.contains("sidebar-collapsed");
  try { collapsed = localStorage.getItem(REP_SIDEBAR_KEY) === "collapsed"; } catch (e) { /* sin almacenamiento */ }
  repSetSidebarCollapsed(collapsed, false);
  const btn = document.getElementById("sidebarToggle");
  if (btn) btn.addEventListener("click", function () {
    repSetSidebarCollapsed(!document.documentElement.classList.contains("sidebar-collapsed"), true);
  });
}

/* ---------- Iconos ---------- */
function repInjectIcons() {
  document.querySelectorAll("[data-icon]").forEach(function (el) {
    const name = el.dataset.icon;
    if (REP_ICONS[name]) el.innerHTML = REP_ICONS[name];
  });
}

/* ---------- Eventos ---------- */
function repBindEvents() {
  const search = document.getElementById("repSearchInput");
  if (search) search.addEventListener("input", function (e) {
    repFilters.q = e.target.value;
    repPager.reset();
    repRenderTable();
  });
  const cat = document.getElementById("repFilterCategoria");
  if (cat) cat.addEventListener("change", function (e) {
    repFilters.categoria = e.target.value;
    repPager.reset();
    repRenderTable();
  });
  const stock = document.getElementById("repFilterStock");
  if (stock) stock.addEventListener("change", function (e) {
    repFilters.stock = e.target.value;
    repPager.reset();
    repRenderTable();
  });
  const prov = document.getElementById("repFilterProveedor");
  if (prov) prov.addEventListener("change", function (e) {
    repFilters.proveedor = e.target.value;
    repPager.reset();
    repRenderTable();
  });
  const clear = document.getElementById("repClearFilters");
  if (clear) clear.addEventListener("click", function () {
    repFilters = { q: "", categoria: "", stock: "", proveedor: "" };
    repQuickFilter = "todos";
    document.querySelectorAll("[data-rep-filter]").forEach(function (b) { b.classList.toggle("active", b.dataset.repFilter === "todos"); });
    repPager.reset();
    document.getElementById("repSearchInput").value = "";
    document.getElementById("repFilterCategoria").value = "";
    document.getElementById("repFilterStock").value = "";
    document.getElementById("repFilterProveedor").value = "";
    repRenderTable();
  });
  document.querySelectorAll("[data-rep-filter]").forEach(function (button) {
    button.addEventListener("click", function () {
      repQuickFilter = button.dataset.repFilter;
      document.querySelectorAll("[data-rep-filter]").forEach(function (b) { b.classList.toggle("active", b === button); });
      repPager.reset();
      repRenderTable();
    });
  });
  document.querySelectorAll("[data-rep-view]").forEach(function (button) {
    button.addEventListener("click", function () {
      repViewMode = button.dataset.repView;
      document.querySelectorAll("[data-rep-view]").forEach(function (b) { b.classList.toggle("active", b === button); });
      repRenderTable();
    });
  });

  document.querySelectorAll(".nav-item[data-view]").forEach(function (btn) {
    btn.addEventListener("click", function () { repSwitchView(btn.dataset.view); });
  });

  const dictSearch = document.getElementById("repDictSearch");
  if (dictSearch) dictSearch.addEventListener("input", function (e) {
    repDictQuery = e.target.value;
    repRenderDictionary();
  });
  const dictChips = document.getElementById("repDictChips");
  if (dictChips) dictChips.addEventListener("click", function (e) {
    const b = e.target.closest("[data-group]");
    if (!b) return;
    repDictGroup = b.dataset.group;
    repRenderDictionary();
  });

  const body = document.getElementById("repuestosBody");
  if (body) body.addEventListener("click", function (e) {
    const btn = e.target.closest("button[data-action]");
    if (btn) {
      e.stopPropagation();
      const id = btn.dataset.id;
      if (btn.dataset.action === "view") repOpenDetail(id);
      else if (btn.dataset.action === "edit") repOpenForm(id);
      else if (btn.dataset.action === "docs") repOpenDocuments(id);
      else if (btn.dataset.action === "photos") repOpenPhotos(id);
      else if (btn.dataset.action === "qr") repOpenQr(id);
      else if (btn.dataset.action === "custody") repOpenCustody(id);
      else if (btn.dataset.action === "consume") repOpenConsume(id);
      else if (btn.dataset.action === "purchase") repRequestPurchase(id);
      else if (btn.dataset.action === "delete") repRequestDelete(id);
      else if (btn.dataset.action === "stock") repOpenStock(id);
      return;
    }
    const tr = e.target.closest("tr[data-id]");
    if (tr) repOpenDetail(tr.dataset.id);
  });

  const cards = document.getElementById("repCardGrid");
  if (cards) cards.addEventListener("click", function (e) {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    e.stopPropagation();
    const id = btn.dataset.id;
    if (btn.dataset.action === "view") repOpenDetail(id);
    else if (btn.dataset.action === "edit") repOpenForm(id);
    else if (btn.dataset.action === "docs") repOpenDocuments(id);
    else if (btn.dataset.action === "photos") repOpenPhotos(id);
    else if (btn.dataset.action === "qr") repOpenQr(id);
    else if (btn.dataset.action === "custody") repOpenCustody(id);
    else if (btn.dataset.action === "consume") repOpenConsume(id);
    else if (btn.dataset.action === "purchase") repRequestPurchase(id);
    else if (btn.dataset.action === "delete") repRequestDelete(id);
  });

  const movSearch = document.getElementById("repMovSearch");
  if (movSearch) movSearch.addEventListener("input", function (e) {
    repMovFilters.q = e.target.value;
    repMovPager.reset();
    repRenderMovs();
  });
  const movType = document.getElementById("repMovType");
  if (movType) movType.addEventListener("change", function (e) {
    repMovFilters.tipo = e.target.value;
    repMovPager.reset();
    repRenderMovs();
  });
  const movRep = document.getElementById("repMovRepuesto");
  if (movRep) movRep.addEventListener("change", function (e) {
    repMovFilters.repuesto = e.target.value;
    repMovPager.reset();
    repRenderMovs();
  });
  const movEq = document.getElementById("repMovEquipo");
  if (movEq) movEq.addEventListener("change", function (e) {
    repMovFilters.equipo = e.target.value;
    repMovPager.reset();
    repRenderMovs();
  });
  const movOT = document.getElementById("repMovOT");
  if (movOT) movOT.addEventListener("input", function (e) {
    repMovFilters.ot = e.target.value;
    repMovPager.reset();
    repRenderMovs();
  });
  const movClear = document.getElementById("repMovClear");
  if (movClear) movClear.addEventListener("click", function () {
    repMovFilters = { q: "", tipo: "", repuesto: "", equipo: "", ot: "" };
    repMovPager.reset();
    ["repMovSearch", "repMovType", "repMovRepuesto", "repMovEquipo", "repMovOT"].forEach(function (id) {
      const el = document.getElementById(id); if (el) el.value = "";
    });
    repRenderMovs();
  });

  const lowStockList = document.getElementById("repLowStockList");
  if (lowStockList) lowStockList.addEventListener("click", function (e) {
    const button = e.target.closest("[data-rep-request]");
    if (!button) return;
    repOpenRequestModal(button.dataset.repRequest, Number(button.dataset.repSuggested));
  });
  const solicitudesBody = document.getElementById("repSolicitudesBody");
  if (solicitudesBody) solicitudesBody.addEventListener("click", function (e) {
    const button = e.target.closest("[data-rep-sol-state]");
    if (!button) return;
    repUpdateSolicitude(button.dataset.repSolState, button.dataset.next);
  });
  const newRequest = document.getElementById("newRepRequestBtn");
  if (newRequest) newRequest.addEventListener("click", function () { repOpenRequestModal(""); });
  const requestForm = document.getElementById("repRequestForm");
  if (requestForm) requestForm.addEventListener("submit", repCreateSolicitude);
  ["repRequestClose", "repRequestCancel"].forEach(function (id) {
    const button = document.getElementById(id);
    if (button) button.addEventListener("click", function () { repCloseOverlay("repRequestOverlay"); });
  });
  const requestOverlay = document.getElementById("repRequestOverlay");
  if (requestOverlay) requestOverlay.addEventListener("click", function (e) {
    if (e.target === requestOverlay) repCloseOverlay("repRequestOverlay");
  });

  const consumoSearch = document.getElementById("repConsumoSearch");
  if (consumoSearch) consumoSearch.addEventListener("input", function (e) {
    repConsumoFilters.q = e.target.value;
    renderConsumoView();
  });
  const consumoEquip = document.getElementById("repConsumoEquipFilter");
  if (consumoEquip) consumoEquip.addEventListener("change", function (e) {
    repConsumoFilters.equipo = e.target.value;
    renderConsumoView();
  });
  const consumoBtn = document.getElementById("repConsumeBtn");
  if (consumoBtn) consumoBtn.addEventListener("click", function () {
    const record = repuestos[0];
    if (!record) { repToast("No hay repuestos disponibles."); return; }
    repOpenConsume(record.id_repuesto);
  });
  const consumoExport = document.getElementById("repConsumoExportBtn");
  if (consumoExport) consumoExport.addEventListener("click", repExportConsumo);

  const reset = document.getElementById("resetBtn");
  if (reset) reset.addEventListener("click", function () {
    repAskConfirm({
      title: "Restablecer datos de ejemplo",
      message: "Se reemplazarán los cambios guardados en este navegador por los <strong>13 repuestos</strong> y sus movimientos de ejemplo del prototipo.",
      confirmLabel: "Restablecer",
      tone: "primary",
      onConfirm: function () {
        repuestos = repSeed();
        movimientos = repSeedMovs();
        repSave();
        repSaveMovs();
        repRenderAll();
        repCloseDetail();
        repToast("Datos de ejemplo restablecidos");
      }
    });
  });

  const ok = document.getElementById("confirmOk");
  if (ok) ok.addEventListener("click", function () {
    const fn = repConfirmAction;
    repCloseOverlay("confirmOverlay");
    repConfirmAction = null;
    if (typeof fn === "function") fn();
  });
  ["confirmCancel", "confirmClose"].forEach(function (id) {
    const el = document.getElementById(id);
    if (el) el.addEventListener("click", function () {
      repCloseOverlay("confirmOverlay");
      repConfirmAction = null;
    });
  });

  ["formOverlay", "detailOverlay", "confirmOverlay", "stockOverlay", "repRequestOverlay"].forEach(function (id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("click", function (e) {
      if (e.target !== el) return;
      if (id === "formOverlay") repCloseForm();
      else if (id === "detailOverlay") repCloseDetail();
      else if (id === "stockOverlay") repCloseStock();
      else {
        repCloseOverlay(id);
        repConfirmAction = null;
      }
    });
  });

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (document.getElementById("confirmOverlay").classList.contains("open")) {
      repCloseOverlay("confirmOverlay");
      repConfirmAction = null;
    } else if (document.getElementById("formOverlay").classList.contains("open")) {
      repCloseForm();
    } else if (document.getElementById("stockOverlay").classList.contains("open")) {
      repCloseStock();
    } else if (document.getElementById("repRequestOverlay").classList.contains("open")) {
      repCloseOverlay("repRequestOverlay");
    } else if (document.getElementById("detailOverlay").classList.contains("open")) {
      repCloseDetail();
    }
  });
}

/* ---------- Inicio ---------- */
function repInit() {
  repInjectIcons();
  repLoad();
  repPager = window.CMMS_Pagination.create("repuestosPagination", repRenderTable);
  repMovPager = window.CMMS_Pagination.create("repMovPagination", repRenderMovs);
  if (typeof repInitDocuments === "function") repInitDocuments();
  if (typeof repInitPhotos === "function") repInitPhotos();
  repFillSelect(document.getElementById("repFilterCategoria"), REP_ENUMS.categoria, "Todas las categorías");
  repFillStockSelect(document.getElementById("repFilterStock"));
  repFillSupplierSelect(document.getElementById("repFilterProveedor"));
  repBindEvents();
  repRenderAll();
  repSwitchView("catalogo");
}

document.addEventListener("DOMContentLoaded", function () {
  repInit();
  if (typeof repInitForm === "function") repInitForm();
  if (typeof repInitExport === "function") repInitExport();
  if (typeof repInitStock === "function") repInitStock();
});
