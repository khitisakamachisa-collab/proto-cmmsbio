(function () {
  "use strict";

  var TOOL_KEY = "cmms_biomedico_herramientas_v1";
  var SUPPLIER_KEY = "cmms_biomedico_proveedores_v1";
  var MAX_DOC_BYTES = 1.2 * 1024 * 1024;
  var categories = [
    "Herramienta Manual",
    "Equipamiento Básico UGEM",
    "Equipamiento Especializado UGEM",
    "Equipo de Ofimática",
    "Otro"
  ];
  var equipmentStates = ["Operativo", "En Calibración", "Fuera de Servicio", "Dado de Baja"];
  var basicNames = [
    "Multímetro", "Soldador/Cautín", "Juego de Alicates", "Pinzas de electrónica",
    "Juego de Destornilladores", "Juego de llaves combinadas", "Juego de llaves Allen",
    "Juego de llaves Torx", "Destornillador eléctrico", "Flexómetro",
    "Juego de cepillos metálicos", "Maletín de herramientas", "Quitas chavetas", "Sierra",
    "Remachadora", "Pinza amperimétrica", "Osciloscopio", "Fuente de alimentación",
    "Estación de soldar", "Amoladora", "Taladro", "Soplador eléctrico",
    "Juego de pesas patrones", "Medidor de presión positiva y negativa",
    "Termómetro de alta temperatura", "Pistola de aire", "Termohigrómetro"
  ];
  var specializedNames = [
    "Analizador de seguridad eléctrica",
    "Simulador de paciente: ECG, PNI, PI, SpO2, T, respiración y otros",
    "Analizador de desfibriladores", "Analizador de electrobisturíes",
    "Analizador ventilatorio y gases medicinales", "Analizador de bombas de infusión",
    "Analizador de incubadoras neonatales", "Analizador de radiodiagnóstico",
    "Medidor de parámetros de referencia para equipo de hemodiálisis",
    "Fantoma para ecografía", "Fantoma para rayos x", "Fantoma para tomografía",
    "Fantoma para mamografía", "Fantoma para resonancia magnética", "Fantoma dental",
    "Luxómetro", "Tacómetro", "Cámara termográfica",
    "Analizador de calidad de energía eléctrica"
  ];
  var tools = [];
  var pager = null;
  var editingToolId = null;
  var detailToolId = null;
  var calibrationToolId = null;
  var searchText = "";
  var filterCategory = "";
  var filterCalibration = "";
  var filterState = "";

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function uuid() {
    return window.crypto && crypto.randomUUID ? crypto.randomUUID() :
      "H-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  function today() {
    var date = new Date();
    return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" +
      String(date.getDate()).padStart(2, "0");
  }

  function toast(message, error) {
    var node = document.getElementById("toast");
    if (!node) return;
    node.innerHTML = '<span class="ic material-symbols-rounded" aria-hidden="true">' +
      (error ? "error" : "check_circle") + '</span><span>' + esc(message) + "</span>";
    node.classList.add("show");
    window.clearTimeout(toast.timer);
    toast.timer = window.setTimeout(function () { node.classList.remove("show"); }, 3000);
  }

  function supplierList() {
    try {
      var list = JSON.parse(localStorage.getItem(SUPPLIER_KEY) || "[]");
      return Array.isArray(list) ? list.filter(function (supplier) {
        return supplier.ofrece_calibracion === true || supplier.ofrece_calibracion === "true" || supplier.ofrece_calibracion === 1;
      }) : [];
    } catch (e) {
      return [];
    }
  }

  function loadTools() {
    try {
      var saved = JSON.parse(localStorage.getItem(TOOL_KEY) || "[]");
      tools = Array.isArray(saved) ? saved : [];
    } catch (e) {
      tools = [];
      toast("No se pudieron leer las herramientas guardadas; se inició una lista vacía.", true);
    }
    tools.forEach(function (tool) {
      if (!tool.id_herramienta) tool.id_herramienta = uuid();
      if (!tool.categoria || categories.indexOf(tool.categoria) < 0) tool.categoria = "Herramienta Manual";
      if (!Array.isArray(tool.documentos)) tool.documentos = [];
      if (!Array.isArray(tool.historial_calibraciones)) tool.historial_calibraciones = [];
      if (tool.requiere_calibracion == null) tool.requiere_calibracion = false;
      if (!tool.estado_equipo) tool.estado_equipo = "Operativo";
      updateCalculatedFields(tool);
    });
  }

  function saveTools() {
    try {
      localStorage.setItem(TOOL_KEY, JSON.stringify(tools));
      return true;
    } catch (e) {
      toast("No hay espacio disponible para guardar las herramientas.", true);
      return false;
    }
  }

  function findTool(id) {
    return tools.find(function (tool) { return tool.id_herramienta === id; });
  }

  function nextCode() {
    var highest = tools.reduce(function (max, tool) {
      var match = String(tool.codigo_interno || "").match(/^HER-(\d+)$/);
      return match ? Math.max(max, Number(match[1])) : max;
    }, 0);
    return "HER-" + String(highest + 1).padStart(4, "0");
  }

  function datePlusMonths(value, months) {
    var match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    var count = Number(months);
    if (!match || !Number.isInteger(count) || count < 1) return "";
    var year = Number(match[1]);
    var month = Number(match[2]) - 1;
    var day = Number(match[3]);
    var date = new Date(year, month, day);
    if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) return "";
    date.setDate(1);
    date.setMonth(date.getMonth() + count);
    var lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    date.setDate(Math.min(day, lastDay));
    return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" +
      String(date.getDate()).padStart(2, "0");
  }

  function datePlusYears(value, years) {
    var count = Number(years);
    if (!value || !Number.isInteger(count) || count < 1) return "";
    return datePlusMonths(value, count * 12);
  }

  function calibrationState(tool) {
    if (!tool.requiere_calibracion) return "No Aplica";
    var next = tool.fecha_proxima_calibracion || datePlusMonths(tool.fecha_ultima_calibracion, tool.frecuencia_calibracion_meses);
    if (!next) return "Vencida";
    var days = Math.ceil((new Date(next + "T00:00:00").getTime() - new Date(today() + "T00:00:00").getTime()) / 86400000);
    if (days < 0) return "Vencida";
    if (days <= 30) return "Por Vencer";
    return "Vigente";
  }

  function updateCalculatedFields(tool) {
    tool.fecha_proxima_calibracion = tool.requiere_calibracion
      ? datePlusMonths(tool.fecha_ultima_calibracion, tool.frecuencia_calibracion_meses) : "";
    tool.estado_calibracion = calibrationState(tool);
    tool.fecha_proxima_renovacion = datePlusYears(tool.fecha_adquisicion, tool.vida_util_anios);
    return tool;
  }

  function calibrationBadgeClass(status) {
    return status === "Vigente" ? "b-ok" : status === "Por Vencer" ? "b-warn" :
      status === "Vencida" ? "b-danger" : "b-gray";
  }

  function equipmentBadgeClass(status) {
    return status === "Operativo" ? "b-ok" : status === "En Calibración" ? "b-warn" :
      status === "Fuera de Servicio" ? "b-danger" : "b-gray";
  }

  function documentCount(tool) {
    return (tool.documentos || []).length;
  }

  function renderHost() {
    var host = document.getElementById("toolInventoryView");
    if (!host) return;
    host.innerHTML =
      '<div class="tools-toolbar">' +
        '<div class="field tools-search"><label for="toolSearch">Buscar por nombre o código</label><input class="input" type="search" id="toolSearch" placeholder="Nombre o código"></div>' +
        '<div class="field"><label for="toolCategoryFilter">Categoría</label><select class="select" id="toolCategoryFilter">' +
          '<option value="">Todas las categorías</option>' + categories.map(function (category) {
            return '<option value="' + esc(category) + '">' + esc(category) + "</option>";
          }).join("") + '</select></div>' +
        '<div class="field"><label for="toolCalibrationFilter">Estado de calibración</label><select class="select" id="toolCalibrationFilter">' +
          '<option value="">Todos</option><option>Vigente</option><option>Por Vencer</option><option>Vencida</option><option>No Aplica</option></select></div>' +
        '<div class="field"><label for="toolStateFilter">Estado del equipo</label><select class="select" id="toolStateFilter">' +
          '<option value="">Todos</option>' + equipmentStates.map(function (status) { return "<option>" + status + "</option>"; }).join("") +
        '</select></div><button class="btn primary" type="button" id="newToolBtn"><span class="ic material-symbols-rounded" aria-hidden="true">add</span>Nueva herramienta</button></div>' +
      '<div class="tools-summary"><span id="toolResultCount"></span><span class="cell-muted">Cada registro representa una herramienta o equipo físico.</span></div>' +
      '<div class="card"><div class="table-wrap"><table class="data tools-table"><thead><tr>' +
        '<th>Código</th><th>Nombre</th><th>Categoría</th><th>Estado de calibración</th><th>Estado del equipo</th><th>Acciones</th>' +
      '</tr></thead><tbody id="toolTableBody"></tbody></table></div><div class="pagination" id="toolsPagination"></div></div>';
    bindInventoryControls();
  }

  function filteredTools() {
    var query = searchText.trim().toLowerCase();
    return tools.filter(function (tool) {
      return (!query || String(tool.nombre_equipo || "").toLowerCase().indexOf(query) >= 0 ||
        String(tool.codigo_interno || "").toLowerCase().indexOf(query) >= 0) &&
        (!filterCategory || tool.categoria === filterCategory) &&
        (!filterCalibration || tool.estado_calibracion === filterCalibration) &&
        (!filterState || tool.estado_equipo === filterState);
    });
  }

  function renderInventory() {
    var body = document.getElementById("toolTableBody");
    if (!body || !pager) return;
    var rows = filteredTools();
    var visible = pager.slice(rows);
    document.getElementById("toolResultCount").textContent = rows.length + (rows.length === 1 ? " herramienta" : " herramientas");
    body.innerHTML = visible.length ? visible.map(function (tool) {
      var count = documentCount(tool);
      return "<tr><td><b>" + esc(tool.codigo_interno) + "</b></td><td>" + esc(tool.nombre_equipo) + "</td>" +
        "<td>" + esc(tool.categoria) + "</td>" +
        '<td><span class="badge ' + calibrationBadgeClass(tool.estado_calibracion) + '">' + esc(tool.estado_calibracion) + "</span></td>" +
        '<td><span class="badge ' + equipmentBadgeClass(tool.estado_equipo) + '">' + esc(tool.estado_equipo) + "</span></td>" +
        '<td class="td-actions"><div class="tool-actions">' +
          '<button class="icon-btn" type="button" data-tool-view="' + esc(tool.id_herramienta) + '" title="Ver" aria-label="Ver"><span class="ic material-symbols-rounded">visibility</span></button>' +
          '<button class="icon-btn" type="button" data-tool-edit="' + esc(tool.id_herramienta) + '" title="Editar" aria-label="Editar"><span class="ic material-symbols-rounded">edit</span></button>' +
          '<button class="icon-btn doc-action" type="button" data-tool-docs="' + esc(tool.id_herramienta) + '" title="Documentos: ' + count + '" aria-label="Documentos: ' + count + '"><span class="ic material-symbols-rounded">attach_file</span>' +
            (count ? '<span class="doc-badge">' + count + "</span>" : "") + "</button>" +
          '<button class="icon-btn" type="button" data-tool-calibrate="' + esc(tool.id_herramienta) + '" title="Calibrar" aria-label="Calibrar"><span class="ic material-symbols-rounded">straighten</span></button>' +
          (tool.estado_equipo !== "Dado de Baja"
            ? '<button class="icon-btn danger" type="button" data-tool-deactivate="' + esc(tool.id_herramienta) + '" title="Desactivar" aria-label="Desactivar"><span class="ic material-symbols-rounded">delete</span></button>'
            : "") +
        "</div></td></tr>";
    }).join("") : '<tr><td colspan="6"><div class="empty"><span class="ic material-symbols-rounded">handyman</span><h3>' +
      (tools.length ? "No hay resultados" : "Aún no hay herramientas registradas") + "</h3><p>" +
      (tools.length ? "Ajusta los filtros o la búsqueda." : "Agrega una herramienta para comenzar el inventario.") + "</p></div></td></tr>";
  }

  function bindInventoryControls() {
    document.getElementById("toolSearch").addEventListener("input", function (event) {
      searchText = event.target.value;
      pager.reset();
      renderInventory();
    });
    document.getElementById("toolCategoryFilter").addEventListener("change", function (event) {
      filterCategory = event.target.value;
      pager.reset();
      renderInventory();
    });
    document.getElementById("toolCalibrationFilter").addEventListener("change", function (event) {
      filterCalibration = event.target.value;
      pager.reset();
      renderInventory();
    });
    document.getElementById("toolStateFilter").addEventListener("change", function (event) {
      filterState = event.target.value;
      pager.reset();
      renderInventory();
    });
    document.getElementById("newToolBtn").addEventListener("click", function () { openToolForm(null); });
    document.getElementById("toolTableBody").addEventListener("click", handleToolAction);
  }

  function nameFieldMarkup(category, value) {
    var options = category === "Equipamiento Básico UGEM" ? basicNames :
      category === "Equipamiento Especializado UGEM" ? specializedNames : null;
    if (!options) {
      return '<input class="input" id="toolName" name="nombre_equipo" required maxlength="120" value="' + esc(value) + '">';
    }
    var list = options.slice();
    if (value && list.indexOf(value) < 0) list.unshift(value);
    return '<select class="select" id="toolName" name="nombre_equipo" required><option value="">Seleccione un equipo</option>' +
      list.map(function (name) { return '<option value="' + esc(name) + '"' + (name === value ? " selected" : "") + ">" + esc(name) + "</option>"; }).join("") + "</select>";
  }

  function calibrationLabOptions(selected) {
    var labs = supplierList();
    var selectedLab = labs.find(function (supplier) { return supplier.id_proveedor === selected; });
    var result = '<option value="">Seleccione laboratorio</option>';
    if (selected && !selectedLab) result += '<option value="' + esc(selected) + '" selected>(Laboratorio guardado no disponible)</option>';
    return result + labs.map(function (supplier) {
      var label = supplier.nombre_comercial || supplier.razon_social || supplier.codigo_interno;
      return '<option value="' + esc(supplier.id_proveedor) + '"' + (supplier.id_proveedor === selected ? " selected" : "") + ">" + esc(label) + "</option>";
    }).join("");
  }

  function ensureOverlays() {
    if (document.getElementById("toolFormOverlay")) return;
    document.body.insertAdjacentHTML("beforeend",
      '<div class="overlay" id="toolFormOverlay" aria-hidden="true"><div class="modal modal-form tools-form-dialog" role="dialog" aria-modal="true" aria-labelledby="toolFormTitle">' +
        '<div class="modal-head"><div><h2 class="modal-title" id="toolFormTitle">Nueva herramienta</h2><div class="modal-sub" id="toolFormCode"></div></div>' +
          '<button class="icon-btn" type="button" data-tool-form-close aria-label="Cerrar"><span class="ic material-symbols-rounded">close</span></button></div>' +
        '<form id="toolForm"><div class="modal-body tools-form-body"><div class="form-grid" id="toolFormFields"></div></div>' +
        '<div class="modal-foot"><span class="cell-muted">Los campos calculados se actualizan automáticamente.</span><div class="modal-foot-actions">' +
          '<button class="btn" type="button" data-tool-form-close>Cancelar</button><button class="btn primary" type="submit">Guardar herramienta</button></div></div></form></div></div>' +
      '<div class="overlay" id="toolCalibrationOverlay" aria-hidden="true"><div class="modal small tools-calibration-dialog" role="dialog" aria-modal="true" aria-labelledby="toolCalibrationTitle">' +
        '<div class="modal-head"><div><h2 class="modal-title" id="toolCalibrationTitle">Registrar calibración</h2><div class="modal-sub" id="toolCalibrationSubtitle"></div></div>' +
          '<button class="icon-btn" type="button" data-calibration-close aria-label="Cerrar"><span class="ic material-symbols-rounded">close</span></button></div>' +
        '<form id="toolCalibrationForm"><div class="confirm-body"><div class="field"><label for="calibrationDate">Fecha de calibración <span class="req">*</span></label><input class="input" type="date" id="calibrationDate" required></div>' +
          '<div class="field" style="margin-top:12px"><label for="calibrationLab">Laboratorio</label><select class="select" id="calibrationLab">' + calibrationLabOptions("") + '</select></div>' +
          '<p class="field-hint">Adjunte el certificado desde la acción Documentos.</p></div><div class="modal-foot"><div></div><div class="modal-foot-actions">' +
          '<button class="btn" type="button" data-calibration-close>Cancelar</button><button class="btn primary" type="submit">Guardar calibración</button></div></div></form></div></div>' +
      '<div class="overlay drawer-overlay" id="toolDetailOverlay" aria-hidden="true"><aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="toolDetailTitle">' +
        '<div class="drawer-head"><div class="drawer-head-row"><div><div class="eyebrow">Inventario de herramientas</div><h2 id="toolDetailTitle"></h2><div class="drawer-sub" id="toolDetailSub"></div></div>' +
          '<button class="icon-btn" type="button" id="toolDetailClose" aria-label="Cerrar"><span class="ic material-symbols-rounded">close</span></button></div><div class="drawer-badges" id="toolDetailBadges"></div></div>' +
        '<div class="drawer-body" id="toolDetailBody"></div><div class="drawer-foot"><button class="btn" type="button" id="toolDetailDocs"><span class="ic material-symbols-rounded">attach_file</span>Documentos</button>' +
          '<button class="btn primary" type="button" id="toolDetailEdit"><span class="ic material-symbols-rounded">edit</span>Editar</button></div></aside></div>');
    document.querySelectorAll("[data-tool-form-close]").forEach(function (button) {
      button.addEventListener("click", closeToolForm);
    });
    document.getElementById("toolFormOverlay").addEventListener("click", function (event) {
      if (event.target === event.currentTarget) closeToolForm();
    });
    document.querySelectorAll("[data-calibration-close]").forEach(function (button) {
      button.addEventListener("click", closeCalibrationForm);
    });
    document.getElementById("toolCalibrationOverlay").addEventListener("click", function (event) {
      if (event.target === event.currentTarget) closeCalibrationForm();
    });
    document.getElementById("toolDetailClose").addEventListener("click", closeToolDetail);
    document.getElementById("toolDetailOverlay").addEventListener("click", function (event) {
      if (event.target === event.currentTarget) closeToolDetail();
    });
    document.getElementById("toolForm").addEventListener("submit", saveToolForm);
    document.getElementById("toolCalibrationForm").addEventListener("submit", saveCalibration);
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        closeToolForm();
        closeCalibrationForm();
        closeToolDetail();
      }
    });
  }

  function overlay(id, open) {
    var node = document.getElementById(id);
    if (!node) return;
    node.classList.toggle("open", open);
    node.setAttribute("aria-hidden", open ? "false" : "true");
    document.body.style.overflow = document.querySelector(".overlay.open") ? "hidden" : "";
  }

  function openToolForm(id) {
    ensureOverlays();
    var tool = id ? findTool(id) : null;
    editingToolId = id || null;
    document.getElementById("toolFormTitle").textContent = tool ? "Editar herramienta" : "Nueva herramienta";
    document.getElementById("toolFormCode").textContent = "Código interno: " + (tool ? tool.codigo_interno : nextCode());
    var category = tool ? tool.categoria : categories[0];
    var name = tool ? tool.nombre_equipo : "";
    document.getElementById("toolFormFields").innerHTML =
      '<div class="field"><label for="toolCategory">Categoría <span class="req">*</span></label><select class="select" id="toolCategory" name="categoria" required>' +
        categories.map(function (item) { return '<option value="' + esc(item) + '"' + (item === category ? " selected" : "") + ">" + esc(item) + "</option>"; }).join("") +
      '</select></div><div class="field"><label for="toolName">Nombre de la herramienta o equipo <span class="req">*</span></label>' +
        nameFieldMarkup(category, name) + '</div>' +
      '<div class="field"><label for="toolBrand">Marca</label><input class="input" id="toolBrand" maxlength="80"></div>' +
      '<div class="field"><label for="toolModel">Modelo</label><input class="input" id="toolModel" maxlength="80"></div>' +
      '<div class="field full"><label class="tool-checkbox-label"><input type="checkbox" id="toolRequiresCalibration"> Requiere calibración</label></div>' +
      '<div class="field"><label for="toolCalibrationFrequency">Frecuencia de calibración (meses)</label><input class="input" type="number" id="toolCalibrationFrequency" min="1" step="1" placeholder="12"></div>' +
      '<div class="field"><label for="toolCalibrationDate">Última calibración</label><input class="input" type="date" id="toolCalibrationDate"></div>' +
      '<div class="field"><label for="toolNextCalibration">Próxima calibración</label><input class="input readonly" type="date" id="toolNextCalibration" readonly></div>' +
      '<div class="field"><label for="toolCalibrationState">Estado de calibración</label><input class="input readonly" id="toolCalibrationState" readonly></div>' +
      '<div class="field full"><label for="toolCalibrationLab">Laboratorio de calibración</label><select class="select" id="toolCalibrationLab">' +
        calibrationLabOptions(tool ? tool.laboratorio_calibracion_id : "") + "</select></div>" +
      '<div class="field"><label for="toolAcquisitionDate">Fecha de adquisición</label><input class="input" type="date" id="toolAcquisitionDate"></div>' +
      '<div class="field"><label for="toolUsefulLife">Vida útil (años)</label><input class="input" type="number" id="toolUsefulLife" min="1" step="1" placeholder="5"></div>' +
      '<div class="field"><label for="toolRenewalDate">Próxima renovación</label><input class="input readonly" type="date" id="toolRenewalDate" readonly></div>' +
      '<div class="field"><label for="toolEquipmentState">Estado del equipo</label><select class="select" id="toolEquipmentState">' +
        equipmentStates.map(function (item) { return '<option value="' + esc(item) + '"' + (item === (tool ? tool.estado_equipo : "Operativo") ? " selected" : "") + ">" + esc(item) + "</option>"; }).join("") +
      "</select></div>" +
      '<div class="field full"><label for="toolNotes">Observaciones</label><textarea class="input" id="toolNotes" rows="2" maxlength="500"></textarea></div>' +
      '<div class="field full tool-certificate-hint"><span class="material-symbols-rounded" aria-hidden="true">attach_file</span>El certificado se adjunta desde la acción Documentos y queda vinculado al registro.</div>';
    document.getElementById("toolBrand").value = tool ? tool.marca || "" : "";
    document.getElementById("toolModel").value = tool ? tool.modelo || "" : "";
    document.getElementById("toolRequiresCalibration").checked = tool ? !!tool.requiere_calibracion : false;
    document.getElementById("toolCalibrationFrequency").value = tool ? tool.frecuencia_calibracion_meses || "" : "";
    document.getElementById("toolCalibrationDate").value = tool ? tool.fecha_ultima_calibracion || "" : "";
    document.getElementById("toolAcquisitionDate").value = tool ? tool.fecha_adquisicion || "" : "";
    document.getElementById("toolUsefulLife").value = tool ? tool.vida_util_anios || "" : "";
    document.getElementById("toolNotes").value = tool ? tool.observaciones || "" : "";
    var categoryControl = document.getElementById("toolCategory");
    categoryControl.addEventListener("change", function () {
      document.getElementById("toolNameField").innerHTML = nameFieldMarkup(categoryControl.value, "");
    });
    document.getElementById("toolName").parentElement.id = "toolNameField";
    document.getElementById("toolRequiresCalibration").addEventListener("change", updateFormCalculations);
    ["toolCalibrationFrequency", "toolCalibrationDate", "toolAcquisitionDate", "toolUsefulLife"].forEach(function (fieldId) {
      document.getElementById(fieldId).addEventListener("input", updateFormCalculations);
      document.getElementById(fieldId).addEventListener("change", updateFormCalculations);
    });
    updateFormCalculations();
    overlay("toolFormOverlay", true);
  }

  function updateFormCalculations() {
    var requires = document.getElementById("toolRequiresCalibration").checked;
    var frequency = document.getElementById("toolCalibrationFrequency");
    var lastDate = document.getElementById("toolCalibrationDate");
    var lab = document.getElementById("toolCalibrationLab");
    frequency.disabled = !requires;
    lastDate.disabled = !requires;
    lab.disabled = !requires;
    var tool = {
      requiere_calibracion: requires,
      frecuencia_calibracion_meses: Number(frequency.value),
      fecha_ultima_calibracion: lastDate.value,
      fecha_adquisicion: document.getElementById("toolAcquisitionDate").value,
      vida_util_anios: Number(document.getElementById("toolUsefulLife").value)
    };
    updateCalculatedFields(tool);
    document.getElementById("toolNextCalibration").value = tool.fecha_proxima_calibracion;
    document.getElementById("toolCalibrationState").value = tool.estado_calibracion;
    document.getElementById("toolRenewalDate").value = tool.fecha_proxima_renovacion;
  }

  function closeToolForm() {
    if (!document.getElementById("toolFormOverlay")) return;
    overlay("toolFormOverlay", false);
    editingToolId = null;
  }

  function collectToolForm() {
    var existing = editingToolId ? findTool(editingToolId) : null;
    var record = Object.assign({}, existing || {});
    record.id_herramienta = existing ? existing.id_herramienta : uuid();
    record.codigo_interno = existing ? existing.codigo_interno : nextCode();
    record.nombre_equipo = document.getElementById("toolName").value.trim();
    record.categoria = document.getElementById("toolCategory").value;
    record.marca = document.getElementById("toolBrand").value.trim();
    record.modelo = document.getElementById("toolModel").value.trim();
    record.requiere_calibracion = document.getElementById("toolRequiresCalibration").checked;
    record.frecuencia_calibracion_meses = record.requiere_calibracion
      ? (document.getElementById("toolCalibrationFrequency").value ? Number(document.getElementById("toolCalibrationFrequency").value) : null)
      : null;
    record.fecha_ultima_calibracion = document.getElementById("toolCalibrationDate").value;
    record.laboratorio_calibracion_id = record.requiere_calibracion ? document.getElementById("toolCalibrationLab").value : "";
    record.fecha_adquisicion = document.getElementById("toolAcquisitionDate").value;
    record.vida_util_anios = document.getElementById("toolUsefulLife").value ? Number(document.getElementById("toolUsefulLife").value) : null;
    record.estado_equipo = document.getElementById("toolEquipmentState").value;
    record.observaciones = document.getElementById("toolNotes").value.trim();
    record.creado_en = existing ? existing.creado_en : new Date().toISOString();
    record.actualizado_en = new Date().toISOString();
    updateCalculatedFields(record);
    return record;
  }

  function saveToolForm(event) {
    event.preventDefault();
    var form = document.getElementById("toolForm");
    if (!form.reportValidity()) return;
    var record = collectToolForm();
    if (!record.nombre_equipo) {
      toast("El nombre de la herramienta es obligatorio.", true);
      return;
    }
    if (record.requiere_calibracion && (!Number.isInteger(record.frecuencia_calibracion_meses) || record.frecuencia_calibracion_meses < 1)) {
      toast("Indique una frecuencia de calibración en meses válida.", true);
      return;
    }
    var index = tools.findIndex(function (tool) { return tool.id_herramienta === record.id_herramienta; });
    var previous = index >= 0 ? Object.assign({}, tools[index]) : null;
    if (index >= 0) tools[index] = record;
    else tools.unshift(record);
    if (!saveTools()) {
      if (index >= 0) tools[index] = previous;
      else tools.shift();
      return;
    }
    closeToolForm();
    renderInventory();
    renderIndicator();
    updateToolMetadata(record);
    notifyToolsUpdated();
    toast(index >= 0 ? "Herramienta actualizada." : "Herramienta registrada.");
  }

  function notifyToolsUpdated() {
    document.dispatchEvent(new CustomEvent("cmms:tools-updated"));
  }

  function detailRow(label, value) {
    var display = value === true ? "Sí" : value === false ? "No" : value;
    if (display == null || display === "") display = "—";
    return '<div class="detail-row"><dt>' + esc(label) + "</dt><dd>" + esc(display) + "</dd></div>";
  }

  function detailGroup(title, rows) {
    return '<section class="detail-group"><h4>' + esc(title) + "</h4><dl>" + rows.join("") + "</dl></section>";
  }

  function openToolDetail(id) {
    ensureOverlays();
    var tool = findTool(id);
    if (!tool) return;
    detailToolId = id;
    document.getElementById("toolDetailTitle").textContent = tool.nombre_equipo;
    document.getElementById("toolDetailSub").textContent = tool.codigo_interno;
    document.getElementById("toolDetailBadges").innerHTML =
      '<span class="badge ' + calibrationBadgeClass(tool.estado_calibracion) + '">' + esc(tool.estado_calibracion) + "</span>" +
      '<span class="badge ' + equipmentBadgeClass(tool.estado_equipo) + '">' + esc(tool.estado_equipo) + "</span>";
    document.getElementById("toolDetailBody").innerHTML =
      detailGroup("Identificación", [
        detailRow("Categoría", tool.categoria), detailRow("Código", tool.codigo_interno),
        detailRow("Nombre", tool.nombre_equipo), detailRow("Marca", tool.marca), detailRow("Modelo", tool.modelo)
      ]) +
      detailGroup("Calibración", [
        detailRow("Requiere calibración", tool.requiere_calibracion),
        detailRow("Frecuencia (meses)", tool.frecuencia_calibracion_meses),
        detailRow("Última calibración", tool.fecha_ultima_calibracion),
        detailRow("Próxima calibración", tool.fecha_proxima_calibracion),
        detailRow("Estado", tool.estado_calibracion),
        detailRow("Laboratorio", labName(tool.laboratorio_calibracion_id)),
        detailRow("Certificado", tool.certificado_calibracion_url)
      ]) +
      detailGroup("Vida útil y estado", [
        detailRow("Fecha de adquisición", tool.fecha_adquisicion),
        detailRow("Vida útil (años)", tool.vida_util_anios),
        detailRow("Próxima renovación", tool.fecha_proxima_renovacion),
        detailRow("Estado del equipo", tool.estado_equipo),
        detailRow("Observaciones", tool.observaciones)
      ]) +
      detailGroup("Historial de calibraciones", (tool.historial_calibraciones || []).slice().reverse().map(function (item) {
        return detailRow(item.fecha, labName(item.laboratorio_calibracion_id));
      }));
    document.getElementById("toolDetailEdit").onclick = function () { closeToolDetail(); openToolForm(id); };
    document.getElementById("toolDetailDocs").onclick = function () { openToolDocuments(id); };
    overlay("toolDetailOverlay", true);
  }

  function closeToolDetail() {
    if (!document.getElementById("toolDetailOverlay")) return;
    overlay("toolDetailOverlay", false);
    detailToolId = null;
  }

  function labName(id) {
    if (!id) return "";
    var supplier = supplierList().find(function (item) { return item.id_proveedor === id; });
    return supplier ? supplier.nombre_comercial || supplier.razon_social || supplier.codigo_interno : "Laboratorio no disponible";
  }

  function handleToolAction(event) {
    var button = event.target.closest("[data-tool-view],[data-tool-edit],[data-tool-docs],[data-tool-calibrate],[data-tool-deactivate]");
    if (!button) return;
    var id = button.getAttribute("data-tool-view") || button.getAttribute("data-tool-edit") ||
      button.getAttribute("data-tool-docs") || button.getAttribute("data-tool-calibrate") ||
      button.getAttribute("data-tool-deactivate");
    if (button.hasAttribute("data-tool-view")) openToolDetail(id);
    else if (button.hasAttribute("data-tool-edit")) openToolForm(id);
    else if (button.hasAttribute("data-tool-docs")) openToolDocuments(id);
    else if (button.hasAttribute("data-tool-calibrate")) openCalibrationForm(id);
    else if (button.hasAttribute("data-tool-deactivate")) deactivateTool(id);
  }

  function deactivateTool(id) {
    var tool = findTool(id);
    if (!tool || tool.estado_equipo === "Dado de Baja") return;
    if (!window.confirm("¿Marcar " + tool.nombre_equipo + " como Dado de Baja?")) return;
    var previousState = tool.estado_equipo;
    var previousUpdated = tool.actualizado_en;
    tool.estado_equipo = "Dado de Baja";
    tool.actualizado_en = new Date().toISOString();
    if (!saveTools()) {
      tool.estado_equipo = previousState;
      tool.actualizado_en = previousUpdated;
      return;
    }
    renderInventory();
    renderIndicator();
    notifyToolsUpdated();
    toast("Herramienta desactivada; el registro se conservó.");
  }

  function openCalibrationForm(id) {
    ensureOverlays();
    var tool = findTool(id);
    if (!tool) return;
    calibrationToolId = id;
    document.getElementById("toolCalibrationSubtitle").textContent = tool.nombre_equipo + " · " + tool.codigo_interno;
    document.getElementById("calibrationDate").value = today();
    var select = document.getElementById("calibrationLab");
    select.innerHTML = calibrationLabOptions(tool.laboratorio_calibracion_id || "");
    overlay("toolCalibrationOverlay", true);
  }

  function closeCalibrationForm() {
    if (!document.getElementById("toolCalibrationOverlay")) return;
    overlay("toolCalibrationOverlay", false);
    calibrationToolId = null;
  }

  function saveCalibration(event) {
    event.preventDefault();
    var tool = findTool(calibrationToolId);
    if (!tool) return;
    var date = document.getElementById("calibrationDate").value;
    if (!date) {
      toast("La fecha de calibración es obligatoria.", true);
      return;
    }
    var previous = Object.assign({}, tool, {
      historial_calibraciones: (tool.historial_calibraciones || []).slice()
    });
    tool.requiere_calibracion = true;
    if (!Number.isInteger(Number(tool.frecuencia_calibracion_meses)) || Number(tool.frecuencia_calibracion_meses) < 1) {
      tool.frecuencia_calibracion_meses = 12;
    }
    tool.fecha_ultima_calibracion = date;
    tool.laboratorio_calibracion_id = document.getElementById("calibrationLab").value;
    tool.historial_calibraciones = tool.historial_calibraciones || [];
    tool.historial_calibraciones.push({
      fecha: date,
      laboratorio_calibracion_id: tool.laboratorio_calibracion_id,
      registrado_en: new Date().toISOString()
    });
    if (tool.estado_equipo === "En Calibración") tool.estado_equipo = "Operativo";
    tool.actualizado_en = new Date().toISOString();
    updateCalculatedFields(tool);
    if (!saveTools()) {
      Object.assign(tool, previous);
      return;
    }
    closeCalibrationForm();
    renderInventory();
    renderIndicator();
    notifyToolsUpdated();
    toast("Calibración registrada.");
  }

  function toolPathRecord(tool) {
    return {
      codigo_interno: tool.codigo_interno,
      nombre_equipo: tool.nombre_equipo,
      id: tool.id_herramienta,
      creado_en: tool.creado_en
    };
  }

  function updateToolMetadata(tool) {
    if (window.CMMSRutas && tool.documentos && tool.documentos.length) {
      window.CMMSRutas.syncEntityMeta("herramienta", toolPathRecord(tool), tool.documentos || []);
    }
  }

  function openToolDocuments(id) {
    var tool = findTool(id);
    if (!tool) return;
    if (!window.GestorDocumentos) {
      toast("El gestor de documentos no está disponible.", true);
      return;
    }
    window.GestorDocumentos.open({
      eyebrow: "Documentos de herramienta",
      title: tool.nombre_equipo,
      subtitle: tool.codigo_interno,
      documents: function () { return tool.documentos || []; },
      id: "id_documento",
      name: "name",
      type: "type",
      mime: "mime",
      size: "size",
      date: function (doc) { return doc.uploaded_at; },
      path: "ruta_relativa",
      accept: ".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.png,.jpg,.jpeg,.webp",
      types: ["Documento general", "Certificado de calibración", "Otro"],
      customName: true,
      multiple: true,
      maxBytes: MAX_DOC_BYTES,
      uploadHelp: "Adjunte manuales o certificados de calibración. Hasta 1,2 MB por archivo.",
      onError: function (message) { toast(message, true); },
      onUpload: function (files, formData) { uploadToolDocuments(id, files, formData); },
      onView: viewToolDocument,
      onDownload: downloadToolDocument,
      onPath: function (doc) { toast(doc.ruta_relativa || "El documento no tiene ruta registrada."); },
      onDelete: function (doc) { deleteToolDocument(id, doc); }
    });
  }

  function uploadToolDocuments(id, files, formData) {
    var tool = findTool(id);
    if (!tool || !files || !files.length) return;
    var customName = formData.type === "Otro" ? String(formData.customName || "").trim() : "";
    if (formData.type === "Otro" && !customName) {
      toast("Escriba el nombre del documento.", true);
      return;
    }
    Array.prototype.forEach.call(files, function (file) {
      if (file.size > MAX_DOC_BYTES) {
        toast("El archivo " + file.name + " supera el límite de 1,2 MB.", true);
        return;
      }
      var reader = new FileReader();
      reader.onload = function (event) {
        var current = findTool(id);
        if (!current) return;
        var previousDocuments = (current.documentos || []).slice();
        var previousCertificate = current.certificado_calibracion_url;
        var used = (current.documentos || []).map(function (doc) {
          return doc.ruta_relativa ? doc.ruta_relativa.split("/").slice(-2).join("/") : "";
        });
        var path = window.CMMSRutas
          ? window.CMMSRutas.buildDocPath("herramienta", toolPathRecord(current), formData.type, file.name, used)
          : null;
        var doc = {
          id_documento: uuid(),
          herramienta_id: current.id_herramienta,
          name: customName || file.name,
          file_name: file.name,
          type: formData.type,
          mime: file.type || "",
          size: file.size,
          uploaded_at: new Date().toISOString(),
          url: event.target.result,
          ruta_relativa: path ? path.relativePath : "",
          subcarpeta: path ? path.subfolder : "DOC"
        };
        current.documentos = current.documentos || [];
        current.documentos.unshift(doc);
        if (formData.type === "Certificado de calibración") current.certificado_calibracion_url = doc.ruta_relativa || doc.url;
        if (!saveTools()) {
          current.documentos = previousDocuments;
          current.certificado_calibracion_url = previousCertificate;
          return;
        }
        updateToolMetadata(current);
        renderInventory();
        renderIndicator();
        if (window.GestorDocumentos) window.GestorDocumentos.refresh();
        notifyToolsUpdated();
        toast("Documento adjuntado.");
      };
      reader.onerror = function () { toast("No se pudo leer el archivo " + file.name + ".", true); };
      reader.readAsDataURL(file);
    });
  }

  function viewToolDocument(doc) {
    if (!doc || !doc.url) {
      toast("No hay contenido disponible para este documento.", true);
      return;
    }
    var tab = window.open(doc.url, "_blank");
    if (tab) tab.opener = null;
    else toast("El navegador bloqueó la nueva pestaña.", true);
  }

  function downloadToolDocument(doc) {
    if (!doc || !doc.url) {
      toast("No hay contenido descargable para este documento.", true);
      return;
    }
    var link = document.createElement("a");
    link.href = doc.url;
    link.download = doc.file_name || doc.name || "documento";
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  function deleteToolDocument(id, doc) {
    var tool = findTool(id);
    if (!tool || !window.confirm("¿Eliminar el documento " + doc.name + "?")) return;
    var previous = tool.documentos.slice();
    var previousCertificate = tool.certificado_calibracion_url;
    tool.documentos = tool.documentos.filter(function (item) { return item.id_documento !== doc.id_documento; });
    if (tool.certificado_calibracion_url === doc.ruta_relativa) tool.certificado_calibracion_url = "";
    if (!saveTools()) {
      tool.documentos = previous;
      tool.certificado_calibracion_url = previousCertificate;
      return;
    }
    updateToolMetadata(tool);
    renderInventory();
    renderIndicator();
    if (window.GestorDocumentos) window.GestorDocumentos.refresh();
    notifyToolsUpdated();
    toast("Documento eliminado.");
  }

  function indicatorStatus(required, existing) {
    if (existing >= required) return ["Cumple", "b-ok", "check_circle"];
    if (existing <= 0) return ["No tiene", "b-danger", "cancel"];
    return ["Insuficiente", "b-warn", "warning"];
  }

  function countExisting(category, name) {
    return tools.filter(function (tool) {
      return tool.categoria === category && tool.nombre_equipo === name && tool.estado_equipo !== "Dado de Baja";
    }).length;
  }

  function indicatorRows(items, category) {
    return items.map(function (item, index) {
      var existing = countExisting(category, item.name);
      var status = indicatorStatus(item.quantity, existing);
      return "<tr><td>" + (index + 1) + "</td><td>" + esc(item.name) + "</td><td>" + item.quantity +
        "</td><td>" + existing + '</td><td><span class="badge ' + status[1] + '">' +
        '<span class="ic material-symbols-rounded" aria-hidden="true">' + status[2] + "</span>" + status[0] +
        "</span></td></tr>";
    }).join("");
  }

  function renderIndicator() {
    var host = document.getElementById("ugemComplianceView");
    if (!host) return;
    var requirements = window.CMMSUGEMEquipment && window.CMMSUGEMEquipment.getRequirements();
    if (!requirements) {
      host.innerHTML = '<div class="card"><p>No se pudo cargar el cálculo normativo de equipamiento.</p></div>';
      return;
    }
    var requiredTotal = requirements.specialized.reduce(function (sum, item) { return sum + item.quantity; }, 0);
    var existingTotal = requirements.specialized.reduce(function (sum, item) {
      return sum + countExisting("Equipamiento Especializado UGEM", item.name);
    }, 0);
    var percent = requiredTotal > 0 ? existingTotal / requiredTotal * 100 : 0;
    var tone = percent >= 100 ? "ok" : percent >= 85 ? "warn" : "danger";
    var label = tone === "ok" ? "Sobresaliente" : tone === "warn" ? "Aceptable" : "No cumplida";
    host.innerHTML =
      '<div class="tools-indicator-head"><div><h2>Equipamiento especializado de la UGEM</h2>' +
        '<p>Indicador de estructura · Meta nacional: 100%</p></div><div class="tools-indicator-actions">' +
          '<button class="btn" type="button" id="refreshToolIndicator"><span class="ic material-symbols-rounded" aria-hidden="true">refresh</span>Actualizar Conteo</button>' +
          '<button class="btn primary" type="button" id="exportToolIndicator"><span class="ic material-symbols-rounded" aria-hidden="true">description</span>Exportar Formulario Oficial (Anexo 1 - Secciones 3 y 4)</button></div></div>' +
      '<div class="ugem-compliance-summary">' +
        '<div class="ugem-compliance-stat"><span>Equipamiento especializado existente</span><b>' + existingTotal + "</b></div>" +
        '<div class="ugem-compliance-stat"><span>Equipamiento especializado requerido</span><b>' + requiredTotal + "</b></div>" +
        '<div class="ugem-compliance-stat"><span>Cumplimiento · existente / requerido × 100</span><b>' + percent.toFixed(1) + "%</b></div></div>" +
      '<div class="ugem-compliance-meter is-' + tone + '"><span style="width:' + Math.min(100, percent) + '%"></span></div>' +
      '<div class="ugem-compliance-status is-' + tone + '">' + label + ' · Meta nacional 100%</div>' +
      '<p class="ugem-equipment-note">El conteo suma registros activos del inventario por categoría y nombre exacto. Los artículos «Dado de Baja» no se cuentan. El requerimiento especializado continúa simulado para las clases de equipos médicos.</p>' +
      '<div class="card ugem-equipment-card"><h3>Sección A: Equipamiento Básico</h3><div class="table-wrap"><table class="data ugem-indicator-table"><thead><tr>' +
        "<th>N°</th><th>Nombre del equipo</th><th>Cantidad requerida</th><th>Cantidad existente</th><th>Estado</th></tr></thead><tbody>" +
        indicatorRows(requirements.basic, "Equipamiento Básico UGEM") + "</tbody></table></div></div>" +
      '<div class="card ugem-equipment-card"><h3>Sección B: Equipamiento Especializado</h3><div class="table-wrap"><table class="data ugem-indicator-table"><thead><tr>' +
        "<th>N°</th><th>Nombre del equipo</th><th>Cantidad requerida</th><th>Cantidad existente</th><th>Estado</th></tr></thead><tbody>" +
        indicatorRows(requirements.specialized, "Equipamiento Especializado UGEM") + "</tbody></table></div></div>";
    document.getElementById("refreshToolIndicator").addEventListener("click", renderIndicator);
    document.getElementById("exportToolIndicator").addEventListener("click", function () {
      if (window.CMMSUGEMEquipment) window.CMMSUGEMEquipment.exportForm();
    });
  }

  function onTab(event) {
    if (!event.detail || event.detail.page !== "herramientas") return;
    if (event.detail.tab === "indicador") renderIndicator();
  }

  document.addEventListener("cmms:tab", onTab);
  document.addEventListener("cmms:requirements-updated", renderIndicator);
  document.addEventListener("DOMContentLoaded", function () {
    ensureOverlays();
    loadTools();
    renderHost();
    pager = window.CMMS_Pagination.create("toolsPagination", renderInventory);
    renderInventory();
    renderIndicator();
    document.addEventListener("cmms:tools-updated", renderIndicator);
  });
})();
