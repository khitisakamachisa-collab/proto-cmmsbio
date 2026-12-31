(function () {
  "use strict";

  var DAILY_KEY = "cmms_biomedico_bitacora_cuidado_diario_v1";
  var USE_KEY = "cmms_biomedico_bitacora_tecnovigilancia_v1";
  var mode = "";

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function now() {
    var d = new Date();
    var p = function (n) { return String(n).padStart(2, "0"); };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + "T" + p(d.getHours()) + ":" + p(d.getMinutes());
  }
  function load(key) {
    try { var v = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
  }
  function role() {
    var keys = ["cmms_biomedico_cuenta", "cmms_biomedico_modo", "cmms_biomedico_role", "cmms_biomedico_rol"];
    for (var i = 0; i < keys.length; i++) {
      try { var v = localStorage.getItem(keys[i]); if (v) return v; } catch (e) {}
    }
    return "Usuario UGEM";
  }
  function auditEvents() {
    var events = load("cmms_biomedico_historial_v1");
    if (!events.length) events = load("cmms_biomedico_history_v1");
    if (!events.length) return [
      { at: "2026-12-30T22:48:30", type: "Modificar", user: "Sistema CMMS-BioAI", module: "Equipos / Historial", action: "v0.6.5 · Calculadora GE Fennigkoh-Smith (Anexo 12) y consolidación de Hoja de Vida (Anexo 7)" },
      { at: "2026-12-29T21:51:00", type: "Modificar", user: "Sistema CMMS-BioAI", module: "Global / Equipos", action: "v0.6.4 · Reglas Universales UI/UX, uniformidad Documentos/Fotos y normalización comercial de Proveedor" },
      { at: "2026-12-28T23:42:00", type: "Modificar", user: "Sistema CMMS-BioAI", module: "Equipos", action: "v0.6.3 · Clasificación inteligente, badges de herencia/override y hook fuente_clasificacion (clasificador_medico)" },
      { at: "2026-12-28T00:05:00", type: "Crear", user: "Sistema CMMS-BioAI", module: "Equipos / Catálogo Anexo 1", action: "v0.6.2 · Catálogo Oficial Anexo 1 (239 ítems) y vínculo opcional id_catalogo en EQUIPO" },
      { at: "2026-12-28T00:05:00", type: "Crear", user: "Sistema CMMS-BioAI", module: "Herramientas", action: "v0.6.2 · Entidad inmutable calibracion (17 campos) y pestaña Historial de Calibraciones" },
      { at: "2026-12-28T00:05:00", type: "Crear", user: "Sistema CMMS-BioAI", module: "Repuestos", action: "v0.6.2 · Entidad inmutable movimiento_repuesto (14 campos) y alerta automática Stock bajo" },
      { at: now(), type: "Acceso", user: role(), module: "Bitácora", action: "Consulta del registro clínico-normativo" }
    ];
    return events.map(function (item) {
      var type = item.type === "delete" ? "Eliminar" : item.type === "create" ? "Crear" :
        item.type === "edit" || item.type === "update" ? "Modificar" : item.type === "export" ? "Exportar" : "Acceso";
      return { at: item.at || now(), type: type, user: item.by || role(), module: item.module || "Sistema", action: item.title || item.detail || "Acción registrada" };
    });
  }
  function renderAudit() {
    var q = (document.getElementById("auditSearch").value || "").toLowerCase();
    var type = document.getElementById("auditType").value;
    var rows = auditEvents().filter(function (item) {
      if (type && item.type !== type) return false;
      return !q || [item.user, item.module, item.action].join(" ").toLowerCase().indexOf(q) >= 0;
    }).sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
    document.getElementById("auditBody").innerHTML = rows.length ? rows.map(function (item) {
      return "<tr><td>" + esc(item.at) + "</td><td>" + esc(item.user) + "</td><td>" + esc(item.module) + "</td><td><span class=\"badge b-gray\">" + esc(item.type) + "</span></td><td>" + esc(item.action) + "</td></tr>";
    }).join("") : '<tr><td colspan="5"><div class="empty"><p>Sin registros que coincidan.</p></div></td></tr>';
  }
  function renderDaily() {
    var rows = load(DAILY_KEY);
    document.getElementById("dailyBody").innerHTML = rows.length ? rows.map(function (r) {
      return "<tr><td>" + esc(r.date) + " / " + esc(r.turno) + "</td><td>" + esc(r.equipment) + "</td><td>" + esc(r.service) + "</td><td>" + esc(r.cleaning) + "</td><td>" + esc(r.disinfection) + "</td><td>" + esc(r.verification) + "</td><td>" + esc(r.responsible) + "</td><td>" + esc(r.note || "—") + "</td></tr>";
    }).join("") : '<tr><td colspan="8"><div class="empty"><span class="ic material-symbols-rounded">health_and_safety</span><h3>Sin registros diarios</h3><p>Agrega la primera verificación del Anexo 11.</p></div></td></tr>';
  }
  function renderUse() {
    var rows = load(USE_KEY);
    document.getElementById("useBody").innerHTML = rows.length ? rows.map(function (r) {
      return "<tr><td>" + esc(r.date) + "</td><td>" + esc(r.equipment) + "</td><td>" + esc(r.hours) + "</td><td>" + esc(r.incident || "—") + "</td><td>" + esc(r.classification) + "</td><td>" + esc(r.action || "—") + "</td><td>" + esc(r.responsible) + "</td></tr>";
    }).join("") : '<tr><td colspan="7"><div class="empty"><span class="ic material-symbols-rounded">report</span><h3>Sin registros de uso</h3><p>Agrega horas de uso, incidentes o eventos adversos del Anexo 15.</p></div></td></tr>';
  }
  function openForm(kind) {
    mode = kind;
    document.getElementById("normRecordTitle").textContent = kind === "daily" ? "Cuidado Diario · Anexo 11" : "Uso y Tecnovigilancia · Anexo 15";
    document.getElementById("normRecordSub").textContent = kind === "daily" ? "Limpieza, desinfección y verificación diaria" : "Horas de uso e incidentes";
    document.getElementById("normRecordBody").innerHTML = kind === "daily"
      ? '<div class="form-grid">' +
        '<div class="field"><label for="nrDate">Fecha / hora</label><input class="input" id="nrDate" type="datetime-local" value="' + esc(now()) + '" required></div>' +
        '<div class="field"><label for="nrTurno">Turno</label><select class="select" id="nrTurno"><option>Mañana</option><option>Tarde</option><option>Noche</option></select></div>' +
        '<div class="field"><label for="nrEquipment">Equipo / código</label><input class="input" id="nrEquipment" required></div>' +
        '<div class="field"><label for="nrService">Servicio</label><input class="input" id="nrService" required></div>' +
        '<div class="field"><label for="nrCleaning">Limpieza</label><select class="select" id="nrCleaning"><option>Realizada</option><option>Pendiente</option><option>No aplica</option></select></div>' +
        '<div class="field"><label for="nrDisinfection">Desinfección</label><select class="select" id="nrDisinfection"><option>Realizada</option><option>Pendiente</option><option>No aplica</option></select></div>' +
        '<div class="field full"><label for="nrVerification">Verificación operativa</label><select class="select" id="nrVerification"><option>Aprobada</option><option>Observada</option><option>Fuera de servicio</option></select></div>' +
        '<div class="field full"><label for="nrNote">Observación</label><textarea class="input" id="nrNote" rows="3"></textarea></div>' +
        '</div>'
      : '<div class="form-grid">' +
        '<div class="field"><label for="nrDate">Fecha</label><input class="input" id="nrDate" type="date" value="' + esc(now().slice(0, 10)) + '" required></div>' +
        '<div class="field"><label for="nrHours">Horas de uso</label><input class="input" id="nrHours" type="number" min="0" step="0.25" required></div>' +
        '<div class="field full"><label for="nrEquipment">Equipo / código</label><input class="input" id="nrEquipment" required></div>' +
        '<div class="field full"><label for="nrIncident">Incidente / evento adverso</label><textarea class="input" id="nrIncident" rows="3"></textarea></div>' +
        '<div class="field"><label for="nrClassification">Clasificación</label><select class="select" id="nrClassification"><option>Sin incidente</option><option>Casi falla</option><option>Incidente leve</option><option>Incidente grave</option><option>Evento adverso</option></select></div>' +
        '<div class="field"><label for="nrAction">Acción / reporte</label><input class="input" id="nrAction"></div>' +
        '</div>';
    document.getElementById("normRecordOverlay").classList.add("open");
    document.getElementById("normRecordOverlay").setAttribute("aria-hidden", "false");
  }
  function closeForm() {
    document.getElementById("normRecordOverlay").classList.remove("open");
    document.getElementById("normRecordOverlay").setAttribute("aria-hidden", "true");
  }
  function submitForm(event) {
    event.preventDefault();
    var responsible = role();
    if (mode === "daily") {
      var rows = load(DAILY_KEY);
      rows.unshift({ date: document.getElementById("nrDate").value, turno: document.getElementById("nrTurno").value, equipment: document.getElementById("nrEquipment").value, service: document.getElementById("nrService").value, cleaning: document.getElementById("nrCleaning").value, disinfection: document.getElementById("nrDisinfection").value, verification: document.getElementById("nrVerification").value, responsible: responsible, note: document.getElementById("nrNote").value });
      if (!save(DAILY_KEY, rows)) return;
      renderDaily();
    } else {
      var uses = load(USE_KEY);
      uses.unshift({ date: document.getElementById("nrDate").value, equipment: document.getElementById("nrEquipment").value, hours: document.getElementById("nrHours").value, incident: document.getElementById("nrIncident").value, classification: document.getElementById("nrClassification").value, action: document.getElementById("nrAction").value, responsible: responsible });
      if (!save(USE_KEY, uses)) return;
      renderUse();
    }
    closeForm();
  }

  document.addEventListener("DOMContentLoaded", function () {
    renderAudit(); renderDaily(); renderUse();
    document.getElementById("auditSearch").addEventListener("input", renderAudit);
    document.getElementById("auditType").addEventListener("change", renderAudit);
    document.getElementById("dailyAdd").addEventListener("click", function () { openForm("daily"); });
    document.getElementById("useAdd").addEventListener("click", function () { openForm("use"); });
    document.getElementById("normRecordForm").addEventListener("submit", submitForm);
    document.getElementById("normRecordClose").addEventListener("click", closeForm);
    document.getElementById("normRecordCancel").addEventListener("click", closeForm);
  });
})();
