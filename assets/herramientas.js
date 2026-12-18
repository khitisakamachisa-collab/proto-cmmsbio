(function () {
  "use strict";

  var TOOL_KEY = "cmms_biomedico_herramientas_v1";
  var SUPPLIER_KEY = "cmms_biomedico_proveedores_v1";
  var MAX_DOC_BYTES = 1.2 * 1024 * 1024;
  var MAX_PHOTO_BYTES = 1.2 * 1024 * 1024;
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
  var custodyToolId = null;
  var photoToolId = null;
  var qrToolId = null;
  var searchText = "";
  var filterCategory = "";
  var filterCalibration = "";
  var filterState = "";
  var quickFilter = "all";

  function seedTools() {
    var stamp = new Date().toISOString();
    var seed = [
      ["Multímetro Digital","Equipamiento Básico UGEM","Fluke","Fluke 117",12],
      ["Multímetro Digital","Equipamiento Básico UGEM","Fluke","Fluke 87V",12],
      ["Soldador/Cautín","Equipamiento Básico UGEM","Weller","WES51",null],
      ["Estación de Soldar","Equipamiento Básico UGEM","Hakko","FX-888D",null],
      ["Osciloscopio","Equipamiento Básico UGEM","Rigol","DS1054Z",12],
      ["Pinza Amperimétrica","Equipamiento Básico UGEM","Fluke","376 FC",12],
      ["Fuente de Alimentación","Equipamiento Básico UGEM","Keysight","E36311A",12],
      ["Termohigrómetro","Equipamiento Básico UGEM","Testo","Testo 608-H1",12],
      ["Tacómetro","Equipamiento Básico UGEM","Testo","Testo 470",12],
      ["Juego de Pesas Patrones","Equipamiento Básico UGEM","Ohaus","Ohaus-Set-M1",24],
      ["Analizador de Seguridad Eléctrica","Equipamiento Especializado UGEM","Fluke Biomedical","ESA620",12],
      ["Analizador de Seguridad Eléctrica","Equipamiento Especializado UGEM","Rigel Medical","288+",12],
      ["Simulador de Paciente","Equipamiento Especializado UGEM","Fluke Biomedical","Index 2SE",12],
      ["Simulador de Paciente","Equipamiento Especializado UGEM","Datrend","PatientSim LE",12],
      ["Analizador de Desfibriladores","Equipamiento Especializado UGEM","Fluke Biomedical","IDA-5",12],
      ["Analizador de Bombas de Infusión","Equipamiento Especializado UGEM","Fluke Biomedical","IDA-4",12],
      ["Analizador de Ventiladores","Equipamiento Especializado UGEM","Fluke Biomedical","VT650",12],
      ["Analizador de Electrobisturíes","Equipamiento Especializado UGEM","Rigel Medical","277",12],
      ["Analizador de Radiodiagnóstico","Equipamiento Especializado UGEM","RTI","Piranha",12],
      ["Analizador de Incubadoras Neonatales","Equipamiento Especializado UGEM","Fluke Biomedical","IDA-8",12],
      ["Cámara Termográfica","Equipamiento Especializado UGEM","Fluke","TiS75+",12],
      ["Analizador de Calidad de Energía","Equipamiento Especializado UGEM","Fluke","1777",12],
      ["Juego de Destornilladores","Herramienta Manual","Stanley","STMT71649",null],
      ["Juego de Llaves Allen","Herramienta Manual","Wiha","Wiha-36997",null],
      ["Maletín de Herramientas","Herramienta Manual","Milwaukee","48-22-8010",null]
    ];
    return seed.map(function (item, index) {
      var requires = item[4] != null;
      var lastDate = requires
        ? (index % 7 === 0 ? "2025-11-20" : index % 5 === 0 ? "2025-12-20" : "2026-06-15")
        : "";
      var record = {
        id_herramienta: uuid(),
        codigo_interno: "HER-" + String(index + 1).padStart(4, "0"),
        nombre_equipo: item[0],
        categoria: item[1],
        marca: item[2],
        modelo: item[3],
        numero_serie: "SN-" + String(260001 + index),
        cantidad: 1,
        costo_unitario: 0,
        requiere_calibracion: requires,
        frecuencia_calibracion_meses: item[4],
        fecha_ultima_calibracion: lastDate,
        laboratorio_calibracion_id: "",
        laboratorio_calibracion: "",
        fecha_adquisicion: "2026-01-" + String((index % 28) + 1).padStart(2, "0"),
        vida_util_anios: requires ? 5 : null,
        estado_equipo: "Operativo",
        observaciones: "Registro inicial RM 0129/2026.",
        documentos: [],
        historial_calibraciones: [],
        creado_en: stamp,
        actualizado_en: stamp
      };
      updateCalculatedFields(record);
      return record;
    });
  }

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
      var raw = localStorage.getItem(TOOL_KEY);
      var saved = raw == null ? null : JSON.parse(raw);
      tools = Array.isArray(saved) ? saved : (raw == null ? seedTools() : []);
    } catch (e) {
      tools = seedTools();
      toast("No se pudieron leer las herramientas guardadas; se cargaron los datos iniciales.", true);
    }
    tools.forEach(function (tool) {
      if (!tool.id_herramienta) tool.id_herramienta = uuid();
      if (!tool.categoria || categories.indexOf(tool.categoria) < 0) tool.categoria = "Herramienta Manual";
      if (!Array.isArray(tool.documentos)) tool.documentos = [];
      if (!Array.isArray(tool.fotos)) tool.fotos = [];
      if (!Array.isArray(tool.historial_calibraciones)) tool.historial_calibraciones = [];
      if (tool.requiere_calibracion == null) tool.requiere_calibracion = false;
      if (tool.cantidad == null || !Number.isFinite(Number(tool.cantidad))) tool.cantidad = 1;
      if (tool.numero_serie == null) tool.numero_serie = "";
      if (tool.costo_unitario == null) tool.costo_unitario = 0;
      if (!tool.estado_equipo) tool.estado_equipo = "Operativo";
      if (!tool.modalidad_resguardo) tool.modalidad_resguardo = "Sin asignar";
      if (!tool.tipo_responsable) tool.tipo_responsable = "";
      if (!tool.responsable_resguardo) tool.responsable_resguardo = "";
      if (!tool.institucion_resguardo) tool.institucion_resguardo = "";
      if (!tool.fecha_retorno) tool.fecha_retorno = "";
      updateCalculatedFields(tool);
    });
    saveTools();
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

  function custodyLabel(tool) {
    var modality = tool.modalidad_resguardo || "Sin asignar";
    var date = tool.fecha_retorno || "";
    var responsible = tool.tipo_responsable === "Institución"
      ? (tool.institucion_resguardo || tool.responsable_resguardo)
      : tool.responsable_resguardo;
    return esc(modality) + (responsible ? "<br><span class=\"cell-muted\">" + esc(responsible) + "</span>" : "") +
      (date ? "<br><span class=\"cell-muted\">Fecha: " + esc(date) + "</span>" : "");
  }

  function renderHost() {
    var host = document.getElementById("toolInventoryView");
    if (!host) return;
    host.innerHTML =
      '<div class="stats" id="toolStats"></div>' +
      '<div class="tools-action-buttons">' +
        '<button class="btn" type="button" id="templateToolBtn"><span class="ic material-symbols-rounded" aria-hidden="true">download</span>Descargar Datos Demo</button>' +
        '<button class="btn" type="button" id="templateToolCsvBtn"><span class="ic material-symbols-rounded" aria-hidden="true">download</span>Descargar CSV Demo</button>' +
        '<button class="btn" type="button" id="importToolBtn"><span class="ic material-symbols-rounded" aria-hidden="true">upload</span>Importar Excel/CSV</button>' +
        '<button class="btn" type="button" id="exportToolBtn"><span class="ic material-symbols-rounded" aria-hidden="true">download</span>Exportar Excel</button>' +
        '<button class="btn primary" type="button" id="newToolBtn"><span class="ic material-symbols-rounded" aria-hidden="true">add</span>Nueva Herramienta</button>' +
      '</div>' +
      '<input type="file" id="importToolFile" accept=".xlsx,.xls,.csv" hidden>' +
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
        '</select></div></div>' +
      '<div class="tools-summary"><span id="toolResultCount"></span><span class="cell-muted">Cada registro representa una herramienta o equipo físico.</span></div>' +
      '<div class="card"><div class="table-wrap"><table class="data tools-table"><thead><tr>' +
        '<th>Código</th><th>Nombre</th><th>Categoría</th><th>Estado de calibración</th><th>Estado del equipo</th><th>Resguardo / Estado</th><th>Acciones</th>' +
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
        (!filterState || tool.estado_equipo === filterState) &&
        (quickFilter === "all" ||
          (quickFilter === "vigentes" && tool.estado_calibracion === "Vigente") ||
          (quickFilter === "attention" && (tool.estado_calibracion === "Por Vencer" || tool.estado_calibracion === "Vencida")));
    });
  }

  function compliancePercent() {
    var requirements = window.CMMSUGEMEquipment && window.CMMSUGEMEquipment.getRequirements();
    if (!requirements) return 0;
    var required = requirements.specialized.reduce(function (sum, item) { return sum + Number(item.quantity || 0); }, 0);
    var existing = tools.reduce(function (sum, tool) {
      return tool.categoria === "Equipamiento Especializado UGEM" && tool.estado_equipo !== "Dado de Baja"
        ? sum + Math.max(0, Number(tool.cantidad || 0)) : sum;
    }, 0);
    return required > 0 ? existing / required * 100 : 0;
  }

  function renderToolStats() {
    var host = document.getElementById("toolStats");
    if (!host) return;
    var total = tools.length;
    var vigente = tools.filter(function (tool) { return tool.estado_calibracion === "Vigente"; }).length;
    var attention = tools.filter(function (tool) {
      return tool.estado_calibracion === "Por Vencer" || tool.estado_calibracion === "Vencida";
    }).length;
    var percent = compliancePercent();
    var percentTone = percent >= 100 ? "success" : percent >= 85 ? "warning" : "danger";
    var cards = [
      { key:"all", title:"Total de Ítems", value:total, sub:"registros en el inventario", icon:"handyman", tone:"" },
      { key:"vigentes", title:"Calibraciones Vigentes", value:vigente, sub:(total ? Math.round(vigente * 100 / total) : 0) + "% del total", icon:"check_circle", tone:"success" },
      { key:"attention", title:"Requieren Atención", value:attention, sub:"calibraciones pendientes", icon:"warning", tone:"warning" },
      { key:"compliance", title:"Cumplimiento UGEM", value:percent.toFixed(1) + "%", sub:"equipamiento especializado", icon:"analytics", tone:percentTone }
    ];
    host.innerHTML = cards.map(function (card) {
      return '<button class="stat supplier-stat tool-stat'+(quickFilter===card.key?" active":"")+'" type="button" data-tool-quick="'+card.key+'" aria-pressed="'+(quickFilter===card.key)+'">' +
        '<span class="stat-top"><span>'+card.title+'</span><span class="stat-icon supplier-stat-icon '+card.tone+'"><span class="ic material-symbols-rounded" aria-hidden="true">'+card.icon+'</span></span></span>' +
        '<span class="stat-value">'+card.value+'</span><span class="stat-sub">'+card.sub+'</span></button>';
    }).join("");
  }

  function renderInventory() {
    renderToolStats();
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
        "<td>" + custodyLabel(tool) + "</td>" +
        '<td class="td-actions"><div class="action-stack">' +
          '<div class="action-line">' +
            '<button class="icon-btn doc-action" type="button" data-tool-docs="' + esc(tool.id_herramienta) + '" title="Documentos: ' + count + '" aria-label="Documentos: ' + count + '"><span class="ic material-symbols-rounded">folder_open</span>' +
              (count ? '<span class="doc-badge">' + count + "</span>" : "") + "</button>" +
            '<button class="icon-btn" type="button" data-tool-photos="' + esc(tool.id_herramienta) + '" title="Fotografías" aria-label="Fotografías"><span class="ic material-symbols-rounded">photo_camera</span></button>' +
            '<button class="icon-btn" type="button" data-tool-qr="' + esc(tool.id_herramienta) + '" title="Etiqueta QR / Identificación" aria-label="Etiqueta QR o identificación"><span class="ic material-symbols-rounded">qr_code_2</span></button>' +
            '<button class="icon-btn" type="button" data-tool-custody="' + esc(tool.id_herramienta) + '" title="Resguardo / Préstamo" aria-label="Resguardo o préstamo"><span class="ic material-symbols-rounded">swap_horiz</span></button>' +
          '</div><div class="action-line">' +
            '<button class="icon-btn" type="button" data-tool-view="' + esc(tool.id_herramienta) + '" title="Ver" aria-label="Ver"><span class="ic material-symbols-rounded">visibility</span></button>' +
            '<button class="icon-btn" type="button" data-tool-edit="' + esc(tool.id_herramienta) + '" title="Editar" aria-label="Editar"><span class="ic material-symbols-rounded">edit</span></button>' +
            '<button class="icon-btn danger" type="button" data-tool-deactivate="' + esc(tool.id_herramienta) + '" title="' + (tool.estado_equipo === "Dado de Baja" ? "Ya dado de baja" : "Dar de baja") + '" aria-label="' + (tool.estado_equipo === "Dado de Baja" ? "Ya dado de baja" : "Dar de baja") + '" ' + (tool.estado_equipo === "Dado de Baja" ? "disabled" : "") + '><span class="ic material-symbols-rounded">delete</span></button>' +
          '</div></div></td></tr>';
    }).join("") : '<tr><td colspan="7"><div class="empty"><span class="ic material-symbols-rounded">handyman</span><h3>' +
      (tools.length ? "No hay resultados" : "Aún no hay herramientas registradas") + "</h3><p>" +
      (tools.length ? "Ajusta los filtros o la búsqueda." : "Agrega una herramienta para comenzar el inventario.") + "</p></div></td></tr>";
  }

  function bindInventoryControls() {
    document.getElementById("toolSearch").addEventListener("input", function (event) {
      searchText = event.target.value;
      quickFilter = "all";
      pager.reset();
      renderInventory();
    });
    document.getElementById("toolCategoryFilter").addEventListener("change", function (event) {
      filterCategory = event.target.value;
      quickFilter = "all";
      pager.reset();
      renderInventory();
    });
    document.getElementById("toolCalibrationFilter").addEventListener("change", function (event) {
      filterCalibration = event.target.value;
      quickFilter = "all";
      pager.reset();
      renderInventory();
    });
    document.getElementById("toolStateFilter").addEventListener("change", function (event) {
      filterState = event.target.value;
      quickFilter = "all";
      pager.reset();
      renderInventory();
    });
    document.getElementById("newToolBtn").addEventListener("click", function () { openToolForm(null); });
    document.getElementById("templateToolBtn").addEventListener("click", downloadToolTemplate);
    document.getElementById("templateToolCsvBtn").addEventListener("click", downloadToolCsvTemplate);
    document.getElementById("exportToolBtn").addEventListener("click", exportTools);
    document.getElementById("importToolBtn").addEventListener("click", function () {
      document.getElementById("importToolFile").click();
    });
    document.getElementById("importToolFile").addEventListener("change", function (event) {
      importTools(event.target.files[0]);
      event.target.value = "";
    });
    document.getElementById("toolStats").addEventListener("click", function (event) {
      var button = event.target.closest("[data-tool-quick]");
      if (!button) return;
      var key = button.getAttribute("data-tool-quick");
      if (key === "compliance") {
        var complianceTab = document.querySelector('[data-tab="cumplimiento"]');
        if (complianceTab) complianceTab.click();
        return;
      }
      quickFilter = key;
      searchText = "";
      filterCategory = "";
      filterCalibration = "";
      filterState = "";
      document.getElementById("toolSearch").value = "";
      document.getElementById("toolCategoryFilter").value = "";
      document.getElementById("toolCalibrationFilter").value = "";
      document.getElementById("toolStateFilter").value = "";
      pager.reset();
      renderInventory();
    });
    document.getElementById("toolTableBody").addEventListener("click", handleToolAction);
  }

  var TOOL_EXPORT_HEADERS = [
    "Código Interno","Nombre","Categoría","Marca","Modelo","Número de Serie","Cantidad",
    "Requiere Calibración","Frecuencia Calibración (meses)","Fecha Última Calibración",
    "Estado Calibración","Laboratorio de Calibración","Ubicación","Costo Unitario (Bs)"
  ];

  function exportToolRow(tool) {
    return [
      tool.codigo_interno || "", tool.nombre_equipo || "", tool.categoria || "", tool.marca || "",
      tool.modelo || "", tool.numero_serie || "", tool.cantidad == null ? 1 : Number(tool.cantidad),
      tool.requiere_calibracion ? "Sí" : "No", tool.frecuencia_calibracion_meses || "",
      tool.fecha_ultima_calibracion || "", tool.estado_calibracion || "",
      labName(tool.laboratorio_calibracion_id || tool.laboratorio_calibracion) || "",
      tool.ubicacion || "", tool.costo_unitario == null ? "" : Number(tool.costo_unitario)
    ];
  }

  function exportTools() {
    if (typeof XLSX === "undefined") {
      toast("No se encontró el motor de Excel.", true);
      return;
    }
    var name = "Inventario_Herramientas_" + today() + ".xlsx";
    writeToolWorkbook(tools, name);
    toast("Excel descargado: " + name);
  }

  function writeToolWorkbook(records, filename) {
    var ws = XLSX.utils.aoa_to_sheet([TOOL_EXPORT_HEADERS].concat(records.map(exportToolRow)));
    ws["!cols"] = TOOL_EXPORT_HEADERS.map(function (header) { return { wch: Math.min(Math.max(header.length + 3, 15), 38) }; });
    ws["!autofilter"] = { ref: "A1:N" + (records.length + 1) };
    var wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Herramientas");
    XLSX.writeFile(wb, filename);
  }

  function downloadToolTemplate() {
    if (typeof XLSX === "undefined") {
      toast("No se encontró el motor de Excel.", true);
      return;
    }
    var name = "Datos_Demo_Herramientas_" + today() + ".xlsx";
    writeToolWorkbook(seedTools(), name);
    toast("Datos demo descargados: " + name);
  }

  function csvCell(value) {
    var text = value == null ? "" : String(value);
    return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
  }

  function downloadToolCsvTemplate() {
    var rows = [TOOL_EXPORT_HEADERS].concat(seedTools().map(exportToolRow));
    var content = "\uFEFF" + rows.map(function (row) {
      return row.map(csvCell).join(",");
    }).join("\r\n");
    var blob = new Blob([content], { type: "text/csv;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    var name = "Datos_Demo_Herramientas_" + today() + ".csv";
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    toast("Datos demo descargados: " + name);
  }

  function normalizeHeader(value) {
    return String(value == null ? "" : value).normalize("NFD").replace(/[\u0300-\u036f]/g,"")
      .toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
  }

  function parseYesNo(value) {
    return ["si","sí","true","1","yes"].indexOf(normalizeHeader(value)) >= 0;
  }

  function parseExcelDate(value) {
    if (value instanceof Date) {
      return value.getFullYear() + "-" + String(value.getMonth()+1).padStart(2,"0") + "-" + String(value.getDate()).padStart(2,"0");
    }
    var text = String(value == null ? "" : value).trim();
    var match = text.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (match) return match[3] + "-" + String(match[2]).padStart(2,"0") + "-" + String(match[1]).padStart(2,"0");
    return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : "";
  }

  function importTools(file) {
    if (!file || typeof XLSX === "undefined") {
      if (!file) return;
      toast("No se encontró el motor de Excel.", true);
      return;
    }
    var reader = new FileReader();
    reader.onload = function (event) {
      var success = 0;
      var errors = 0;
      try {
        var wb = XLSX.read(event.target.result, { type:"array", cellDates:true });
        var sheetName = wb.SheetNames.find(function (name) { return /herramient/i.test(name); }) || wb.SheetNames[0];
        var rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval:"", raw:true });
        rows.forEach(function (row) {
          var mapped = {};
          Object.keys(row).forEach(function (key) {
            mapped[normalizeHeader(key)] = row[key];
          });
          var name = String(mapped["nombre"] || "").trim();
          var category = String(mapped["categoria"] || "").trim();
          if (!name || categories.indexOf(category) < 0) {
            errors++;
            return;
          }
          var requires = parseYesNo(mapped["requiere calibracion"]);
          var frequency = requires ? Number(mapped["frecuencia calibracion meses"]) : null;
          if (requires && (!Number.isInteger(frequency) || frequency < 1)) {
            errors++;
            return;
          }
          var code = String(mapped["codigo interno"] || "").trim() || nextCode();
          var existingIndex = tools.findIndex(function (tool) { return tool.codigo_interno === code; });
          var existing = existingIndex >= 0 ? tools[existingIndex] : null;
          var quantity = Number(mapped["cantidad"]);
          var cost = Number(String(mapped["costo unitario bs"] == null ? "" : mapped["costo unitario bs"]).replace(",", "."));
          var labText = String(mapped["laboratorio de calibracion"] || "").trim();
          var lab = supplierList().find(function (supplier) {
            var label = supplier.nombre_comercial || supplier.razon_social || supplier.codigo_interno;
            return labText && label === labText;
          });
          var record = Object.assign({}, existing || {});
          record.id_herramienta = existing ? existing.id_herramienta : uuid();
          record.codigo_interno = code;
          record.nombre_equipo = name;
          record.categoria = category;
          record.marca = String(mapped["marca"] || "").trim();
          record.modelo = String(mapped["modelo"] || "").trim();
          record.numero_serie = String(mapped["numero de serie"] || "").trim();
          record.cantidad = Number.isFinite(quantity) && quantity >= 0 ? quantity : 1;
          record.costo_unitario = Number.isFinite(cost) ? cost : 0;
          record.requiere_calibracion = requires;
          record.frecuencia_calibracion_meses = frequency;
          record.fecha_ultima_calibracion = parseExcelDate(mapped["fecha ultima calibracion"]);
          record.laboratorio_calibracion_id = lab ? lab.id_proveedor : (labText || "");
          record.ubicacion = String(mapped["ubicacion"] || "").trim();
          record.estado_equipo = existing ? existing.estado_equipo : "Operativo";
          record.documentos = existing && Array.isArray(existing.documentos) ? existing.documentos : [];
          record.historial_calibraciones = existing && Array.isArray(existing.historial_calibraciones) ? existing.historial_calibraciones : [];
          record.creado_en = existing ? existing.creado_en : new Date().toISOString();
          record.actualizado_en = new Date().toISOString();
          updateCalculatedFields(record);
          if (existingIndex >= 0) tools[existingIndex] = record;
          else tools.unshift(record);
          success++;
        });
        saveTools();
        pager.reset();
        renderInventory();
        renderIndicator();
        notifyToolsUpdated();
        toast("Se importaron " + success + " registros exitosamente, " + errors + " tuvieron errores.");
      } catch (error) {
        toast("No se pudo leer el archivo Excel.", true);
      }
    };
    reader.onerror = function () { toast("No se pudo leer el archivo seleccionado.", true); };
    reader.readAsArrayBuffer(file);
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

  function renderToolEditList(selectedId) {
    var host = document.getElementById("toolEditList");
    if (!host) return;
    host.innerHTML = tools.slice().sort(function (a, b) {
      return String(a.codigo_interno || "").localeCompare(String(b.codigo_interno || ""));
    }).map(function (item) {
      return '<button class="tools-edit-item' + (item.id_herramienta === selectedId ? " active" : "") +
        '" type="button" data-tool-edit-select="' + esc(item.id_herramienta) + '"' +
        (item.id_herramienta === selectedId ? ' aria-current="true"' : "") + ">" +
        "<b>" + esc(item.codigo_interno) + "</b><span>" + esc(item.nombre_equipo) + "</span></button>";
    }).join("");
  }

  function ensureOverlays() {
    if (document.getElementById("toolFormOverlay")) return;
    document.body.insertAdjacentHTML("beforeend",
      '<div class="overlay" id="toolFormOverlay" aria-hidden="true"><div class="modal modal-form tools-form-dialog" role="dialog" aria-modal="true" aria-labelledby="toolFormTitle">' +
        '<div class="modal-head"><div><h2 class="modal-title" id="toolFormTitle">Nueva herramienta</h2><div class="modal-sub" id="toolFormCode"></div></div>' +
          '<button class="icon-btn" type="button" data-tool-form-close aria-label="Cerrar"><span class="ic material-symbols-rounded">close</span></button></div>' +
        '<form id="toolForm"><div class="tools-edit-layout" id="toolEditLayout">' +
          '<aside class="tools-edit-sidebar"><h3>Herramientas registradas</h3><div class="tools-edit-list" id="toolEditList"></div></aside>' +
          '<div class="modal-body tools-form-body"><div class="form-grid" id="toolFormFields"></div></div></div>' +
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
          '<button class="btn primary" type="button" id="toolDetailEdit"><span class="ic material-symbols-rounded">edit</span>Editar</button></div></aside></div>' +
      '<div class="overlay" id="toolCustodyOverlay" aria-hidden="true"><div class="modal tools-custody-dialog" role="dialog" aria-modal="true" aria-labelledby="toolCustodyTitle">' +
        '<div class="modal-head"><div><h2 class="modal-title" id="toolCustodyTitle">Resguardo / Préstamo</h2><div class="modal-sub" id="toolCustodySub"></div></div><button class="icon-btn" type="button" data-tool-custody-close aria-label="Cerrar"><span class="ic material-symbols-rounded">close</span></button></div>' +
        '<form id="toolCustodyForm"><div class="modal-body form-grid tools-custody-body">' +
          '<div class="field full"><label for="custodyMode">Tipo de movimiento</label><select class="select" id="custodyMode"><option value="Resguardo fijo">Resguardo fijo</option><option value="Préstamo interno">Préstamo interno</option><option value="Préstamo externo saliente">Préstamo externo</option><option value="Préstamo recibido entrante">Préstamo recibido</option></select></div>' +
          '<div class="field"><label for="custodyType">Tipo de responsable</label><select class="select" id="custodyType"><option>Persona UGEM</option><option>Institución</option></select></div>' +
          '<div class="field"><label for="custodyResponsible">Persona / Institución</label><input class="input" id="custodyResponsible" maxlength="120"></div>' +
          '<div class="field full"><label for="custodyDate">Fecha de retorno / devolución</label><input class="input" type="date" id="custodyDate"></div>' +
        '</div><div class="modal-foot"><div></div><div class="modal-foot-actions"><button class="btn" type="button" data-tool-custody-close>Cancelar</button><button class="btn primary" type="submit">Guardar movimiento</button></div></div></form></div></div>' +
      '<div class="overlay" id="toolPhotosOverlay" aria-hidden="true"><div class="modal tools-photo-dialog" role="dialog" aria-modal="true" aria-labelledby="toolPhotosTitle">' +
        '<div class="modal-head"><div><h2 class="modal-title" id="toolPhotosTitle">Fotografías de herramienta</h2><div class="modal-sub" id="toolPhotosSub"></div></div><button class="icon-btn" type="button" data-tool-photos-close aria-label="Cerrar"><span class="ic material-symbols-rounded">close</span></button></div>' +
        '<div class="modal-body tools-photo-body" id="toolPhotoBody"></div>' +
        '<div class="modal-foot"><div></div><div class="modal-foot-actions"><button class="btn" type="button" data-tool-photos-close>Cerrar</button></div></div></div></div>' +
      '<div class="overlay" id="toolQrOverlay" aria-hidden="true"><div class="modal small" role="dialog" aria-modal="true" aria-labelledby="toolQrTitle">' +
        '<div class="modal-head"><div><h2 class="modal-title" id="toolQrTitle">Etiqueta QR / Identificación</h2><div class="modal-sub" id="toolQrSub"></div></div><button class="icon-btn" type="button" data-tool-qr-close aria-label="Cerrar"><span class="ic material-symbols-rounded">close</span></button></div>' +
        '<div class="modal-body" id="toolQrBody"></div>' +
        '<div class="modal-foot"><button class="btn" type="button" data-tool-qr-close>Cerrar</button><div class="modal-foot-actions"><button class="btn primary" type="button" id="printToolQr"><span class="ic material-symbols-rounded">print</span>Imprimir etiqueta</button></div></div></div></div>');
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
    document.querySelectorAll("[data-tool-custody-close]").forEach(function (button) { button.addEventListener("click", closeToolCustody); });
    document.getElementById("toolCustodyForm").addEventListener("submit", saveToolCustody);
    document.getElementById("toolForm").addEventListener("submit", saveToolForm);
    document.getElementById("toolCalibrationForm").addEventListener("submit", saveCalibration);
    document.getElementById("toolEditList").addEventListener("click", function (event) {
      var button = event.target.closest("[data-tool-edit-select]");
      if (!button) return;
      var form = document.getElementById("toolForm");
      if (form.dataset.dirty === "true" && !window.confirm("¿Descartar los cambios sin guardar de esta herramienta?")) return;
      openToolForm(button.getAttribute("data-tool-edit-select"));
    });
    document.getElementById("toolForm").addEventListener("input", function () {
      document.getElementById("toolForm").dataset.dirty = "true";
    });
    document.getElementById("toolForm").addEventListener("change", function () {
      document.getElementById("toolForm").dataset.dirty = "true";
    });
    document.getElementById("toolPhotoBody").addEventListener("click", handleToolPhotoAction);
    document.getElementById("toolPhotoBody").addEventListener("change", handleToolPhotoUpload);
    document.getElementById("printToolQr").addEventListener("click", printToolQr);
    document.querySelectorAll("[data-tool-photos-close]").forEach(function (button) { button.addEventListener("click", closeToolPhotos); });
    document.querySelectorAll("[data-tool-qr-close]").forEach(function (button) { button.addEventListener("click", closeToolQr); });
    document.getElementById("toolPhotosOverlay").addEventListener("click", function (event) {
      if (event.target === event.currentTarget) closeToolPhotos();
    });
    document.getElementById("toolQrOverlay").addEventListener("click", function (event) {
      if (event.target === event.currentTarget) closeToolQr();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        closeToolForm();
        closeCalibrationForm();
        closeToolDetail();
        closeToolCustody();
        closeToolPhotos();
        closeToolQr();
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
    document.getElementById("toolEditLayout").classList.toggle("is-editing", !!tool);
    renderToolEditList(id);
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
      '<div class="field"><label for="toolSerial">Número de Serie</label><input class="input" id="toolSerial" maxlength="80"></div>' +
      '<div class="field"><label for="toolQuantity">Cantidad</label><input class="input" type="number" id="toolQuantity" min="0" step="1" value="1"></div>' +
      '<div class="field"><label for="toolCost">Costo Unitario (Bs)</label><input class="input" type="number" id="toolCost" min="0" step="0.01"></div>' +
      '<div class="field"><label for="toolLocation">Ubicación</label><input class="input" id="toolLocation" maxlength="120"></div>' +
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
      '<div class="field full"><label for="toolCustodyMode">Modalidad de Resguardo / Préstamo</label><select class="select" id="toolCustodyMode">' +
        ["Sin asignar","Resguardo fijo","Préstamo interno","Préstamo externo saliente","Préstamo recibido entrante"].map(function (item) {
          return '<option value="' + esc(item) + '"' + (item === (tool ? tool.modalidad_resguardo || "Sin asignar" : "Sin asignar") ? " selected" : "") + ">" + esc(item) + "</option>";
        }).join("") + "</select></div>" +
      '<div class="field"><label for="toolResponsableType">Responsable</label><select class="select" id="toolResponsableType"><option' + (tool && tool.tipo_responsable === "Institución" ? "" : " selected") + '>Persona UGEM</option><option' + (tool && tool.tipo_responsable === "Institución" ? " selected" : "") + '>Institución</option></select></div>' +
      '<div class="field"><label for="toolResponsibleName">Persona / institución responsable</label><input class="input" id="toolResponsibleName" maxlength="120" value="' + esc(tool ? (tool.tipo_responsable === "Institución" ? tool.institucion_resguardo : tool.responsable_resguardo) : "") + '"></div>' +
      '<div class="field"><label for="toolCustodyDate">Fecha de retorno / devolución</label><input class="input" type="date" id="toolCustodyDate" value="' + esc(tool ? tool.fecha_retorno || "" : "") + '"></div>' +
      '<div class="field full"><label for="toolNotes">Observaciones</label><textarea class="input" id="toolNotes" rows="2" maxlength="500"></textarea></div>' +
      '<div class="field full tool-certificate-hint"><span class="material-symbols-rounded" aria-hidden="true">attach_file</span>El certificado se adjunta desde la acción Documentos y queda vinculado al registro.</div>';
    document.getElementById("toolBrand").value = tool ? tool.marca || "" : "";
    document.getElementById("toolModel").value = tool ? tool.modelo || "" : "";
    document.getElementById("toolSerial").value = tool ? tool.numero_serie || "" : "";
    document.getElementById("toolQuantity").value = tool ? (tool.cantidad == null ? 1 : tool.cantidad) : 1;
    document.getElementById("toolCost").value = tool ? (tool.costo_unitario == null ? "" : tool.costo_unitario) : "";
    document.getElementById("toolLocation").value = tool ? tool.ubicacion || "" : "";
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
    document.getElementById("toolForm").dataset.dirty = "false";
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
    record.numero_serie = document.getElementById("toolSerial").value.trim();
    var quantity = Number(document.getElementById("toolQuantity").value);
    record.cantidad = Number.isInteger(quantity) && quantity >= 0 ? quantity : 1;
    var cost = Number(document.getElementById("toolCost").value);
    record.costo_unitario = Number.isFinite(cost) && cost >= 0 ? cost : 0;
    record.ubicacion = document.getElementById("toolLocation").value.trim();
    record.requiere_calibracion = document.getElementById("toolRequiresCalibration").checked;
    record.frecuencia_calibracion_meses = record.requiere_calibracion
      ? (document.getElementById("toolCalibrationFrequency").value ? Number(document.getElementById("toolCalibrationFrequency").value) : null)
      : null;
    record.fecha_ultima_calibracion = document.getElementById("toolCalibrationDate").value;
    record.laboratorio_calibracion_id = record.requiere_calibracion ? document.getElementById("toolCalibrationLab").value : "";
    record.fecha_adquisicion = document.getElementById("toolAcquisitionDate").value;
    record.vida_util_anios = document.getElementById("toolUsefulLife").value ? Number(document.getElementById("toolUsefulLife").value) : null;
    record.estado_equipo = document.getElementById("toolEquipmentState").value;
    record.modalidad_resguardo = document.getElementById("toolCustodyMode").value;
    record.tipo_responsable = document.getElementById("toolResponsableType").value;
    record.responsable_resguardo = record.tipo_responsable === "Persona UGEM" ? document.getElementById("toolResponsibleName").value.trim() : "";
    record.institucion_resguardo = record.tipo_responsable === "Institución" ? document.getElementById("toolResponsibleName").value.trim() : "";
    record.fecha_retorno = document.getElementById("toolCustodyDate").value;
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
        detailRow("Nombre", tool.nombre_equipo), detailRow("Marca", tool.marca), detailRow("Modelo", tool.modelo),
        detailRow("Número de Serie", tool.numero_serie), detailRow("Cantidad", tool.cantidad),
        detailRow("Ubicación", tool.ubicacion), detailRow("Costo Unitario (Bs)", tool.costo_unitario)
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

  function openToolCustody(id) {
    ensureOverlays();
    var tool = findTool(id);
    if (!tool) return;
    custodyToolId = id;
    document.getElementById("toolCustodySub").textContent = tool.codigo_interno + " · " + tool.nombre_equipo;
    document.getElementById("custodyMode").value = tool.modalidad_resguardo && tool.modalidad_resguardo !== "Sin asignar"
      ? tool.modalidad_resguardo : "Resguardo fijo";
    document.getElementById("custodyType").value = tool.tipo_responsable === "Institución" ? "Institución" : "Persona UGEM";
    document.getElementById("custodyResponsible").value = tool.tipo_responsable === "Institución"
      ? (tool.institucion_resguardo || "") : (tool.responsable_resguardo || "");
    document.getElementById("custodyDate").value = tool.fecha_retorno || "";
    overlay("toolCustodyOverlay", true);
  }

  function closeToolCustody() {
    overlay("toolCustodyOverlay", false);
    custodyToolId = null;
  }

  function saveToolCustody(event) {
    event.preventDefault();
    var tool = custodyToolId ? findTool(custodyToolId) : null;
    if (!tool) return;
    var type = document.getElementById("custodyType").value;
    var previous = {
      modalidad_resguardo: tool.modalidad_resguardo,
      tipo_responsable: tool.tipo_responsable,
      responsable_resguardo: tool.responsable_resguardo,
      institucion_resguardo: tool.institucion_resguardo,
      fecha_retorno: tool.fecha_retorno,
      actualizado_en: tool.actualizado_en
    };
    tool.modalidad_resguardo = document.getElementById("custodyMode").value;
    tool.tipo_responsable = type;
    tool.responsable_resguardo = type === "Persona UGEM" ? document.getElementById("custodyResponsible").value.trim() : "";
    tool.institucion_resguardo = type === "Institución" ? document.getElementById("custodyResponsible").value.trim() : "";
    tool.fecha_retorno = document.getElementById("custodyDate").value;
    tool.actualizado_en = new Date().toISOString();
    if (!saveTools()) {
      Object.assign(tool, previous);
      return;
    }
    closeToolCustody();
    renderInventory();
    notifyToolsUpdated();
    toast("Resguardo / préstamo actualizado.");
  }

  function openToolPhotos(id) {
    ensureOverlays();
    var tool = findTool(id);
    if (!tool) return;
    photoToolId = id;
    document.getElementById("toolPhotosSub").textContent = tool.codigo_interno + " · " + tool.nombre_equipo;
    renderToolPhotos();
    overlay("toolPhotosOverlay", true);
  }

  function closeToolPhotos() {
    overlay("toolPhotosOverlay", false);
    photoToolId = null;
  }

  function renderToolPhotos() {
    var tool = photoToolId ? findTool(photoToolId) : null;
    if (!tool) return;
    var body = document.getElementById("toolPhotoBody");
    body.innerHTML =
      '<div class="field"><label for="toolPhotoInput">Subir fotografía (estado, placa o accesorios)</label><input class="input" type="file" id="toolPhotoInput" accept="image/*"><small class="field-hint">Máximo 1,2 MB por imagen.</small></div>' +
      (tool.fotos && tool.fotos.length
        ? '<div class="tools-photo-grid">' + tool.fotos.map(function (photo) {
          var photoId = photo.id_documento || photo.id_foto || "";
          return '<article class="tools-photo-card"><img src="' + esc(photo.url) + '" alt="Fotografía de ' + esc(tool.nombre_equipo) + '">' +
            '<div class="tools-photo-card-foot"><span class="tools-photo-name" title="' + esc(photo.name) + '">' + esc(photo.name || "Fotografía") + '</span>' +
            '<span class="action-line"><button class="icon-btn" type="button" data-tool-photo-view="' + esc(photoId) + '" title="Ver fotografía" aria-label="Ver fotografía"><span class="ic material-symbols-rounded">visibility</span></button>' +
            '<button class="icon-btn danger" type="button" data-tool-photo-delete="' + esc(photoId) + '" title="Eliminar fotografía" aria-label="Eliminar fotografía"><span class="ic material-symbols-rounded">delete</span></button></span></div></article>';
        }).join("") + "</div>"
        : '<div class="empty"><span class="ic material-symbols-rounded">photo_camera</span><h3>Sin fotografías</h3><p>Agrega una imagen del estado, placa o accesorios.</p></div>');
  }

  function handleToolPhotoAction(event) {
    var button = event.target.closest("[data-tool-photo-view],[data-tool-photo-delete]");
    if (!button) return;
    var tool = photoToolId ? findTool(photoToolId) : null;
    if (!tool) return;
    var photoId = button.getAttribute("data-tool-photo-view") || button.getAttribute("data-tool-photo-delete");
    var photo = (tool.fotos || []).find(function (item) {
      return (item.id_documento || item.id_foto) === photoId;
    });
    if (!photo) return;
    if (button.hasAttribute("data-tool-photo-view")) {
      var tab = window.open(photo.url, "_blank");
      if (tab) tab.opener = null;
      else toast("El navegador bloqueó la nueva pestaña.", true);
      return;
    }
    if (!window.confirm("¿Eliminar la fotografía " + (photo.name || "") + "?")) return;
    var previous = tool.fotos.slice();
    tool.fotos = tool.fotos.filter(function (item) {
      return (item.id_documento || item.id_foto) !== photoId;
    });
    if (!saveTools()) {
      tool.fotos = previous;
      return;
    }
    renderToolPhotos();
    renderInventory();
    notifyToolsUpdated();
    toast("Fotografía eliminada.");
  }

  function handleToolPhotoUpload(event) {
    if (event.target.id !== "toolPhotoInput") return;
    var file = event.target.files && event.target.files[0];
    if (!file) return;
    if (file.size > MAX_PHOTO_BYTES) {
      toast("La fotografía supera el límite de 1,2 MB.", true);
      event.target.value = "";
      return;
    }
    var reader = new FileReader();
    reader.onload = function (loadEvent) {
      var tool = photoToolId ? findTool(photoToolId) : null;
      if (!tool) return;
      var previous = (tool.fotos || []).slice();
      tool.fotos = tool.fotos || [];
      tool.fotos.unshift({
        id_foto: uuid(),
        name: file.name,
        url: loadEvent.target.result,
        uploaded_at: new Date().toISOString()
      });
      if (!saveTools()) {
        tool.fotos = previous;
        return;
      }
      renderToolPhotos();
      renderInventory();
      notifyToolsUpdated();
      toast("Fotografía agregada.");
    };
    reader.onerror = function () { toast("No se pudo leer la fotografía seleccionada.", true); };
    reader.readAsDataURL(file);
  }

  function openToolQr(id) {
    ensureOverlays();
    var tool = findTool(id);
    if (!tool) return;
    qrToolId = id;
    document.getElementById("toolQrSub").textContent = tool.codigo_interno + " · " + tool.nombre_equipo;
    document.getElementById("toolQrBody").innerHTML =
      '<div class="tool-qr-preview"><span class="material-symbols-rounded" aria-hidden="true">qr_code_2</span>' +
      '<b>UGEM-' + esc(tool.codigo_interno || tool.id_herramienta) + "</b><span>" + esc(tool.nombre_equipo) + "</span>" +
      '<span class="cell-muted">Identificador único para la etiqueta del activo.</span></div>';
    overlay("toolQrOverlay", true);
  }

  function closeToolQr() {
    overlay("toolQrOverlay", false);
    qrToolId = null;
  }

  function printToolQr() {
    var tool = qrToolId ? findTool(qrToolId) : null;
    if (!tool) return;
    var label = "UGEM-" + (tool.codigo_interno || tool.id_herramienta);
    var win = window.open("", "_blank");
    if (!win) {
      toast("El navegador bloqueó la ventana de impresión.", true);
      return;
    }
    win.document.open();
    win.document.write('<!doctype html><html lang="es"><head><meta charset="utf-8"><title>' + esc(label) +
      '</title><link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded&display=block" rel="stylesheet"><style>' +
      'body{font-family:Arial,sans-serif;margin:0;padding:16px;text-align:center}main{border:1px solid #dbe3ea;padding:18px;max-width:320px;margin:auto}' +
      '.material-symbols-rounded{display:block;color:#0D5C53;font-size:72px}b{display:block;font:600 16px monospace;margin:10px 0}p{font-size:13px}</style></head>' +
      '<body><main><span class="material-symbols-rounded">qr_code_2</span><b>' + esc(label) + "</b><p>" + esc(tool.nombre_equipo) +
      "</p></main></body></html>");
    win.document.close();
    win.focus();
    window.setTimeout(function () { win.print(); }, 250);
  }

  function labName(id) {
    if (!id) return "";
    var supplier = supplierList().find(function (item) { return item.id_proveedor === id; });
    return supplier ? supplier.nombre_comercial || supplier.razon_social || supplier.codigo_interno : "Laboratorio no disponible";
  }

  function handleToolAction(event) {
    var button = event.target.closest("[data-tool-view],[data-tool-edit],[data-tool-docs],[data-tool-calibrate],[data-tool-deactivate],[data-tool-photos],[data-tool-qr],[data-tool-custody]");
    if (!button) return;
    var id = button.getAttribute("data-tool-view") || button.getAttribute("data-tool-edit") ||
      button.getAttribute("data-tool-docs") || button.getAttribute("data-tool-calibrate") ||
      button.getAttribute("data-tool-deactivate") || button.getAttribute("data-tool-photos") ||
      button.getAttribute("data-tool-qr") || button.getAttribute("data-tool-custody");
    if (button.hasAttribute("data-tool-view")) openToolDetail(id);
    else if (button.hasAttribute("data-tool-edit")) openToolForm(id);
    else if (button.hasAttribute("data-tool-docs")) openToolDocuments(id);
    else if (button.hasAttribute("data-tool-calibrate")) openCalibrationForm(id);
    else if (button.hasAttribute("data-tool-photos")) openToolPhotos(id);
    else if (button.hasAttribute("data-tool-qr")) openToolQr(id);
    else if (button.hasAttribute("data-tool-custody")) openToolCustody(id);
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
      eyebrow: "Expediente de herramienta",
      title: "Documentos y Certificados",
      subtitle: tool.codigo_interno + " · " + tool.nombre_equipo,
      documents: function () { return tool.documentos || []; },
      id: "id_documento",
      name: "name",
      type: "type",
      mime: "mime",
      size: "size",
      date: function (doc) { return doc.uploaded_at; },
      path: "ruta_relativa",
      accept: ".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.png,.jpg,.jpeg,.webp",
      types: ["Certificado de calibración", "Acta", "Manual", "Otro"],
      customName: true,
      multiple: true,
      maxBytes: MAX_DOC_BYTES,
      uploadHelp: "Suba certificados, actas o manuales. Hasta 1,2 MB por archivo.",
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
    return tools.reduce(function (sum, tool) {
      if (tool.categoria === category && tool.nombre_equipo === name && tool.estado_equipo !== "Dado de Baja") {
        return sum + Math.max(0, Number(tool.cantidad || 0));
      }
      return sum;
    }, 0);
  }

  function indicatorRows(items, category) {
    return items.map(function (item, index) {
      var existing = countExisting(category, item.name);
      var status = indicatorStatus(item.quantity, existing);
      var breach = Math.max(0, item.quantity - existing);
      var base = category === "Equipamiento Básico UGEM" ? "Tabla 8 · Anexo 1" : "Tabla 9 · Anexo 1";
      return "<tr><td>" + esc(item.name) + "</td><td>" + base + "</td><td>" + item.quantity +
        "</td><td>" + existing + "</td><td>" + breach + '</td><td><span class="badge ' + status[1] + '">' +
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
    var combined = requirements.basic.map(function (item) { return { item:item, category:"Equipamiento Básico UGEM" }; })
      .concat(requirements.specialized.map(function (item) { return { item:item, category:"Equipamiento Especializado UGEM" }; }));
    var requiredTotal = combined.reduce(function (sum, row) { return sum + Number(row.item.quantity || 0); }, 0);
    var existingTotal = combined.reduce(function (sum, row) { return sum + countExisting(row.category, row.item.name); }, 0);
    var breachTotal = combined.reduce(function (sum, row) { return sum + Math.max(0, Number(row.item.quantity || 0) - countExisting(row.category, row.item.name)); }, 0);
    var technicians = 0;
    try {
      var users = JSON.parse(localStorage.getItem("cmms_biomedico_usuarios_v1") || "[]");
      technicians = Array.isArray(users) ? users.filter(function (u) { return u && u.estado !== "Inactivo" && /técnico.*mantenimiento/i.test(String(u.rol || "")); }).length : 0;
    } catch (e) {}
    var medicalInventory = tools.filter(function (tool) { return tool.estado_equipo !== "Dado de Baja"; }).reduce(function (sum, tool) { return sum + Math.max(0, Number(tool.cantidad || 0)); }, 0);
    var percent = requiredTotal > 0 ? existingTotal / requiredTotal * 100 : 0;
    var tone = percent >= 100 ? "ok" : percent >= 85 ? "warn" : "danger";
    var label = tone === "ok" ? "Sobresaliente" : tone === "warn" ? "Aceptable" : "No cumplida";
    host.innerHTML =
      '<div class="tools-indicator-head"><div><h2>Cumplimiento Normativo (Anexo 1)</h2>' +
        '<p>Comparación 1×1 · Tablas 8 y 9 · Meta nacional: 100%</p></div><div class="tools-indicator-actions">' +
          '<button class="btn" type="button" id="refreshToolIndicator"><span class="ic material-symbols-rounded" aria-hidden="true">refresh</span>Actualizar Conteo</button>' +
          '<button class="btn primary" type="button" id="exportToolIndicator"><span class="ic material-symbols-rounded" aria-hidden="true">description</span>Exportar Formulario Oficial (Anexo 1 - Secciones 3 y 4)</button></div></div>' +
      '<div class="ugem-compliance-summary">' +
        '<div class="ugem-compliance-stat"><span>Técnicos activos</span><b>' + technicians + "</b></div>" +
        '<div class="ugem-compliance-stat"><span>Equipos Médicos en inventario</span><b>' + medicalInventory + "</b></div>" +
        '<div class="ugem-compliance-stat"><span>Cumplimiento global</span><b>' + percent.toFixed(1) + "% · " + existingTotal + " / " + requiredTotal + "</b></div>" +
        '<div class="ugem-compliance-stat"><span>Brecha total detectada</span><b>' + breachTotal + "</b></div></div>" +
      '<div class="ugem-compliance-meter is-' + tone + '"><span style="width:' + Math.min(100, percent) + '%"></span></div>' +
      '<div class="ugem-compliance-status is-' + tone + '">' + label + ' · Meta nacional 100%</div>' +
      '<p class="ugem-equipment-note">El stock real se calcula por nombre exacto y excluye los registros «Dado de Baja». La brecha es Requerido menos En Stock.</p>' +
      '<div class="card ugem-equipment-card"><div class="table-wrap"><table class="data ugem-indicator-table"><thead><tr>' +
        "<th>Ítem</th><th>Base Normativa</th><th>Requerido</th><th>En Stock</th><th>Brecha</th><th>Estado</th></tr></thead><tbody>" +
        indicatorRows(requirements.basic, "Equipamiento Básico UGEM") +
        indicatorRows(requirements.specialized, "Equipamiento Especializado UGEM") + "</tbody></table></div></div>";
    document.getElementById("refreshToolIndicator").addEventListener("click", renderIndicator);
    document.getElementById("exportToolIndicator").addEventListener("click", function () {
      if (window.CMMSUGEMEquipment) window.CMMSUGEMEquipment.exportForm();
    });
  }

  function onTab(event) {
    if (!event.detail || event.detail.page !== "herramientas") return;
    if (event.detail.tab === "cumplimiento") renderIndicator();
    else if (event.detail.tab === "requerimientos" && window.CMMSUGEMEquipment) window.CMMSUGEMEquipment.refresh();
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
    window.addEventListener("storage", function (event) {
      if (event.key === "cmms_biomedico_usuarios_v1") renderIndicator();
    });
  });
})();
