(function () {
  "use strict";

  var TOOL_KEY = "cmms_biomedico_herramientas_v1";
  var CAL_KEY = "cmms_biomedico_calibraciones_v1";
  var HIST_KEY = "cmms_biomedico_historial_v1";
  var SUPPLIER_KEY = "cmms_biomedico_proveedores_v1";
  var ADMIN_USER_ID = "c3d4e5f6-0000-4000-8000-abcdef123456";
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
  var calibrations = [];
  var pager = null;
  var calPager = null;
  var calFilters = { q: "", toolId: "", labId: "", resultado: "", desde: "", hasta: "" };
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
  var filterAvailableOnly = false;
  var quickFilter = "all";
  var toolViewMode = "tabla";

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
        costo_unitario: [850,720,450,1200,2400,680,1850,950,780,3200][index % 10] || 600,
        ubicacion: ["Taller UGEM / Banco A","Taller UGEM / Banco B","Almacén UGEM","Laboratorio móvil"][index % 4],
        desgaste_acumulado: index % 6 === 0 ? 25 : index % 4 === 0 ? 12 : 4,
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

  function parseLocalDate(value) {
    var raw = String(value || "").trim();
    if (!raw) return null;
    var iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ].*)?$/);
    if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    var dmy = raw.match(/^(\d{2})[/-](\d{2})[/-](\d{4})$/);
    if (dmy) return new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));
    var parsed = new Date(raw);
    return isNaN(parsed.getTime()) ? null : new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  }

  function midnightLocal(value) {
    var date = parseLocalDate(value);
    if (!date) return null;
    return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  }

  function fmtDateDMY(value) {
    var m = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? m[3] + "/" + m[2] + "/" + m[1] : String(value || "");
  }

  function stripLeadingSlash(path) {
    return String(path || "").trim().replace(/^\/+/, "");
  }

  function logToolAudit(type, title, detail, icon) {
    try {
      var list = JSON.parse(localStorage.getItem(HIST_KEY) || "[]");
      if (!Array.isArray(list)) list = [];
      var d = new Date();
      var p = function (n) { return String(n).padStart(2, "0"); };
      var stamp = d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) +
        "T" + p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds());
      list.unshift({
        id: uuid(),
        type: type,
        at: stamp,
        title: title,
        detail: detail || "",
        icon: icon || "verified",
        module: "Herramientas"
      });
      if (list.length > 400) list.length = 400;
      localStorage.setItem(HIST_KEY, JSON.stringify(list));
    } catch (e) {}
  }

  function currentUserId() {
    try {
      var raw = JSON.parse(localStorage.getItem("cmms_biomedico_usuarios_v1") || "[]");
      if (Array.isArray(raw) && raw[0] && raw[0].id_usuario) return raw[0].id_usuario;
    } catch (e) {}
    return ADMIN_USER_ID;
  }

  function slugAscii(value) {
    return String(value || "herramienta")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40) || "Herramienta";
  }

  function defaultCalCertPath(tool, fileName) {
    var code = String(tool.codigo_interno || "H0001").replace(/[^a-zA-Z0-9_-]/g, "");
    var name = slugAscii(tool.nombre_equipo || "Herramienta");
    var file = String(fileName || "certificado.pdf").replace(/^\/+/, "");
    return "uploads/HERRAMIENTAS/" + code + "_" + name + "/CALIBRACION/" + file;
  }

  function calEstadoByExpiry(expiryIso) {
    if (!expiryIso) return "Vencida";
    var days = Math.ceil((new Date(expiryIso + "T00:00:00").getTime() - new Date(today() + "T00:00:00").getTime()) / 86400000);
    if (days < 0) return "Vencida";
    if (days <= 30) return "Por Vencer";
    return "Vigente";
  }

  function seedCalibrations() {
    var list = [];
    var labs = supplierList();
    var labId = labs.length ? labs[0].id_proveedor : "b2c3d4e5-0000-4000-8000-abcdef123456";
    var samples = tools.filter(function (t) { return t.requiere_calibracion; }).slice(0, 5);
    samples.forEach(function (t, i) {
      var issue = t.fecha_ultima_calibracion || "2026-06-15";
      var expiry = t.fecha_proxima_calibracion || datePlusMonths(issue, t.frecuencia_calibracion_meses || 12) || "2027-06-15";
      var certPath = defaultCalCertPath(t, "cert_" + issue.slice(0, 4) + "_" + (i + 1) + ".pdf");
      list.push({
        id_calibracion: uuid(),
        id_herramienta: t.id_herramienta,
        id_laboratorio: labId,
        nombre_tecnico_responsable: ["Ing. Carlos Mendoza", "Ing. María Fernández", "Ing. Daniela Paz"][i % 3],
        numero_certificado: "CERT-IBM-2026-" + String(101 + i),
        fecha_emision: issue,
        fecha_vencimiento: expiry,
        certificado_url: certPath,
        resultado: i === 2 ? "Con_observaciones" : "Aprobado",
        observaciones: i === 2 ? "Deriva menor dentro de tolerancia aceptable; verificar en 6 meses." : "Trazabilidad metrológica verificada según ISO/IEC 17025.",
        norma_aplicada: "ISO/IEC 17025 / IEC 60601-1",
        incertidumbre_medicion: i % 2 === 0 ? "±0.05 % (k=2)" : "±0.2 % (k=2)",
        puntos_calibrados: i % 2 === 0 ? "0 / 25% / 50% / 75% / 100% escala" : "3 puntos nominales",
        costo_calibracion_bs: 650 + i * 150,
        moneda: "BOB",
        creado_en: issue + "T10:30:00",
        creado_por: currentUserId()
      });
      t.certificado_calibracion_url = t.certificado_calibracion_url || certPath;
    });
    return list;
  }

  function loadCalibrations() {
    try {
      var raw = localStorage.getItem(CAL_KEY);
      if (raw !== null) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          calibrations = parsed;
          return;
        }
      }
    } catch (e) {}
    calibrations = seedCalibrations();
    saveCalibrations();
  }

  function saveCalibrations() {
    try {
      localStorage.setItem(CAL_KEY, JSON.stringify(calibrations));
      return true;
    } catch (e) {
      toast("No se pudo guardar el historial de calibraciones.", true);
      return false;
    }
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
      if (!Array.isArray(tool.historial_prestamos)) tool.historial_prestamos = [];
      if (tool.requiere_calibracion == null) tool.requiere_calibracion = false;
      if (tool.cantidad == null || !Number.isFinite(Number(tool.cantidad))) tool.cantidad = 1;
      if (tool.numero_serie == null) tool.numero_serie = "";
      if (tool.costo_unitario == null) tool.costo_unitario = 0;
      if (tool.ubicacion == null) tool.ubicacion = "";
      if (tool.desgaste_acumulado == null) tool.desgaste_acumulado = 0;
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

  function calibrationCell(tool) {
    var isFantoma = tool.categoria === "Equipamiento Especializado UGEM" &&
      /fantoma/i.test(String(tool.nombre_equipo || ""));
    var isBasic = tool.categoria === "Herramienta Manual" ||
      tool.categoria === "Equipamiento Básico UGEM";
    if (isFantoma) {
      return '<div><b>Exento (p. 50)</b></div><span class="badge b-ok">Operativo</span>' +
        '<div class="tool-vigencia" title="Fantoma exento de calibración"><span class="green" style="width:100%"></span></div>';
    }
    if (isBasic && !tool.requiere_calibracion) {
      return '<div><b>No aplica</b></div><span class="badge b-ok">Operativo</span>' +
        '<div class="tool-vigencia" title="Herramienta básica operativa"><span class="green" style="width:100%"></span></div>';
    }
    var next = tool.fecha_proxima_calibracion || "";
    var days = next ? Math.ceil((new Date(next + "T00:00:00").getTime() - new Date(today() + "T00:00:00").getTime()) / 86400000) : -999;
    var status = days < 0 ? "Vencida" : days <= 30 ? "Vence ≤ 30d" : "Calibrado";
    var tone = days < 0 ? "red" : days <= 30 ? "amber" : "green";
    var pct = days < 0 ? 100 : days >= 365 ? 100 : Math.max(8, Math.round(days / 365 * 100));
    return '<div><b class="mono">' + esc(next ? fmtDateDMY(next) : "Sin fecha") + '</b></div><span class="badge ' +
      (tone === "red" ? "b-danger" : tone === "amber" ? "b-warn" : "b-ok") + '">' + status + "</span>" +
      '<div class="tool-vigencia" title="' + (days < 0 ? "Vigencia vencida" : days + " días restantes") +
      '"><span class="' + tone + '" style="width:' + pct + '%"></span></div>';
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
      (date ? "<br><span class=\"cell-muted\">Fecha: " + esc(fmtDateDMY(date)) + "</span>" : "");
  }

  function renderHost() {
    var host = document.getElementById("toolInventoryView");
    if (!host) return;
    host.innerHTML =
      '<div class="stats" id="toolStats"></div>' +
      '<div class="rep-view-row">' +
        '<div class="segmented rep-view-toggle" aria-label="Vista del inventario">' +
          '<button class="segment active" type="button" data-tool-view="tabla" aria-pressed="true"><span class="ic material-symbols-rounded" aria-hidden="true">table_rows</span>Tabla</button>' +
          '<button class="segment" type="button" data-tool-view="tarjetas" aria-pressed="false"><span class="ic material-symbols-rounded" aria-hidden="true">grid_view</span>Tarjetas</button>' +
        '</div>' +
        '<div class="rep-action-buttons" aria-label="Acciones principales de Herramientas">' +
          '<button class="btn" type="button" id="importToolBtn"><span class="ic material-symbols-rounded" aria-hidden="true">upload</span>Importar</button>' +
          '<button class="btn" type="button" id="exportToolBtn"><span class="ic material-symbols-rounded" aria-hidden="true">download</span>Exportar</button>' +
          '<button class="btn primary" type="button" id="newToolBtn"><span class="ic material-symbols-rounded" aria-hidden="true">add</span>Nueva herramienta</button>' +
        '</div>' +
      '</div>' +
      '<input type="file" id="importToolFile" accept=".xlsx,.xls,.csv" hidden>' +
      '<div class="filters">' +
        '<div class="search">' +
          '<span class="ic material-symbols-rounded" aria-hidden="true">search</span>' +
          '<input class="input" type="search" id="toolSearch" placeholder="Buscar por nombre, código o serie…" autocomplete="off">' +
        '</div>' +
        '<div class="filters-controls">' +
          '<select class="select filter-select" id="toolCategoryFilter" aria-label="Filtrar por categoría">' +
            '<option value="">Todas las categorías</option>' + categories.map(function (category) {
              return '<option value="' + esc(category) + '">' + esc(category) + "</option>";
            }).join("") + '</select>' +
          '<select class="select filter-select" id="toolCalibrationFilter" aria-label="Filtrar por estado de calibración">' +
            '<option value="">Toda calibración</option><option>Vigente</option><option>Por Vencer</option><option>Vencida</option><option>No Aplica</option></select>' +
          '<select class="select filter-select" id="toolStateFilter" aria-label="Filtrar por estado del equipo">' +
            '<option value="">Todos los estados</option>' + equipmentStates.map(function (status) { return "<option>" + status + "</option>"; }).join("") +
          '</select>' +
          '<button class="gchip" type="button" id="toolAvailableFilter" data-tool-available="false" aria-pressed="false">' +
            '<span class="material-symbols-rounded" aria-hidden="true">check_circle</span>' +
            'Disponibles ahora <span id="toolAvailableCount">(0)</span>' +
          '</button>' +
          '<button class="link-btn" type="button" id="toolClearFilters">Limpiar</button>' +
          '<div class="result-count" id="toolResultCount"></div>' +
        '</div>' +
      '</div>' +
      '<div class="card" id="toolTableCard"><div class="table-wrap"><table class="data tools-table"><thead><tr>' +
        '<th>Código / N° de Serie</th><th>Nombre / Modelo</th><th>Categoría</th><th class="text-right">Precio (Bs)</th><th>Próx. Calibración</th><th>Resguardo / Estado</th><th class="th-actions">Acciones</th>' +
      '</tr></thead><tbody id="toolTableBody"></tbody></table></div></div>' +
      '<div class="rep-card-grid" id="toolCardGrid" hidden></div>' +
      '<div class="pagination" id="toolsPagination"></div>';
    bindInventoryControls();
  }

  function isToolAvailableNow(tool) {
    var validCalibration = ["Vigente", "Exento", "No Aplica"];
    var activeModalities = ["prestamo", "externo", "prestamo interno", "prestamo externo"];
    var modality = String(tool.modalidad_resguardo || "").trim().toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ");
    return tool.estado_equipo === "Operativo" &&
      validCalibration.indexOf(tool.estado_calibracion) >= 0 &&
      activeModalities.indexOf(modality) < 0;
  }

  function availableToolsCount() {
    return tools.filter(isToolAvailableNow).length;
  }

  function filteredTools() {
    var query = searchText.trim().toLowerCase();
    return tools.filter(function (tool) {
      return (!query || String(tool.nombre_equipo || "").toLowerCase().indexOf(query) >= 0 ||
        String(tool.codigo_interno || "").toLowerCase().indexOf(query) >= 0) &&
        (!filterCategory || tool.categoria === filterCategory) &&
        (!filterCalibration || tool.estado_calibracion === filterCalibration) &&
        (!filterState || tool.estado_equipo === filterState) &&
        (!filterAvailableOnly || isToolAvailableNow(tool)) &&
        (quickFilter === "all" ||
          (quickFilter === "vigentes" && tool.estado_calibracion === "Vigente") ||
          (quickFilter === "attention" && (tool.estado_calibracion === "Por Vencer" || tool.estado_calibracion === "Vencida")));
    });
  }

  function compliancePercent() {
    var summary = getComplianceSummary();
    return summary.required > 0 ? summary.existing / summary.required * 100 : 0;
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
      { key:"compliance", title:"Cumplimiento Anexo 1", value:percent.toFixed(1) + "%", sub:summaryComplianceSub(), icon:"analytics", tone:percentTone }
    ];
    host.innerHTML = cards.map(function (card) {
      return '<button class="stat supplier-stat tool-stat'+(quickFilter===card.key?" active":"")+'" type="button" data-tool-quick="'+card.key+'" aria-pressed="'+(quickFilter===card.key)+'">' +
        '<span class="stat-top"><span>'+card.title+'</span><span class="stat-icon supplier-stat-icon '+card.tone+'"><span class="ic material-symbols-rounded" aria-hidden="true">'+card.icon+'</span></span></span>' +
        '<span class="stat-value">'+card.value+'</span><span class="stat-sub">'+card.sub+'</span></button>';
    }).join("");
  }

  function toolActionStack(tool, count, extraClass) {
    var id = esc(tool.id_herramienta);
    var photoCount = Array.isArray(tool.fotos) ? tool.fotos.length : 0;
    return '<div class="row-actions-stack' + (extraClass ? " " + extraClass : "") + '">' +
      '<div class="action-line">' +
        '<button class="icon-btn doc-action" type="button" data-tool-docs="' + id + '" title="Documentos: ' + count + '" aria-label="Documentos: ' + count + '"><span class="ic material-symbols-rounded" aria-hidden="true">attach_file</span>' +
          (count ? '<span class="doc-badge">' + count + "</span>" : "") + "</button>" +
        '<button class="icon-btn doc-action" type="button" data-tool-photos="' + id + '" title="Fotos (' + photoCount + ')" aria-label="Fotos: ' + photoCount + '"><span class="ic material-symbols-rounded" aria-hidden="true">photo_camera</span>' + (photoCount ? '<span class="doc-badge">' + photoCount + '</span>' : '') + '</button>' +
        '<button class="icon-btn" type="button" data-tool-qr="' + id + '" title="Etiqueta QR / Identificación" aria-label="Etiqueta QR o identificación"><span class="ic material-symbols-rounded" aria-hidden="true">qr_code_2</span></button>' +
        '<button class="icon-btn" type="button" data-tool-custody="' + id + '" title="Resguardo / Préstamo" aria-label="Resguardo o préstamo"><span class="ic material-symbols-rounded" aria-hidden="true">swap_horiz</span></button>' +
        '<button class="icon-btn" type="button" data-tool-calibrate="' + id + '" title="Registrar calibración" aria-label="Registrar calibración"><span class="ic material-symbols-rounded" aria-hidden="true">add_circle</span></button>' +
      '</div><div class="action-line">' +
        '<button class="icon-btn" type="button" data-tool-view="' + id + '" title="Ver" aria-label="Ver"><span class="ic material-symbols-rounded" aria-hidden="true">visibility</span></button>' +
        '<button class="icon-btn" type="button" data-tool-edit="' + id + '" title="Editar" aria-label="Editar"><span class="ic material-symbols-rounded" aria-hidden="true">edit</span></button>' +
        '<button class="icon-btn danger" type="button" data-tool-deactivate="' + id + '" title="' + (tool.estado_equipo === "Dado de Baja" ? "Ya dado de baja" : "Dar de baja") + '" aria-label="' + (tool.estado_equipo === "Dado de Baja" ? "Ya dado de baja" : "Dar de baja") + '" ' + (tool.estado_equipo === "Dado de Baja" ? "disabled" : "") + '><span class="ic material-symbols-rounded" aria-hidden="true">delete</span></button>' +
      '</div></div>';
  }

  function renderInventory() {
    renderToolStats();
    var availableCount = document.getElementById("toolAvailableCount");
    if (availableCount) availableCount.textContent = "(" + availableToolsCount() + ")";
    var availableFilter = document.getElementById("toolAvailableFilter");
    if (availableFilter) {
      availableFilter.setAttribute("aria-pressed", filterAvailableOnly ? "true" : "false");
      availableFilter.setAttribute("data-tool-available", filterAvailableOnly ? "true" : "false");
      availableFilter.classList.toggle("active", filterAvailableOnly);
    }
    var body = document.getElementById("toolTableBody");
    var tableCard = document.getElementById("toolTableCard");
    var cardGrid = document.getElementById("toolCardGrid");
    if (!body || !pager) return;
    if (tableCard) tableCard.hidden = toolViewMode !== "tabla";
    if (cardGrid) cardGrid.hidden = toolViewMode !== "tarjetas";
    var rows = filteredTools();
    var visible = pager.slice(rows);
    document.getElementById("toolResultCount").textContent = rows.length + " de " + tools.length + " herramientas";
    body.innerHTML = visible.length ? visible.map(function (tool) {
      var count = documentCount(tool);
      var calibration = calibrationCell(tool);
      var wear = Math.max(0, Math.min(100, Number(tool.desgaste_acumulado || 0)));
      return "<tr><td><b>" + esc(tool.codigo_interno) + "</b><div class=\"cell-muted\">" + esc(tool.numero_serie || "Sin N° de serie") + "</div></td>" +
        "<td><b>" + esc(tool.nombre_equipo) + "</b><div class=\"cell-muted\">" + esc(tool.marca || "") + (tool.marca && tool.modelo ? " · " : "") + esc(tool.modelo || "") + "</div>" +
        '<div class="cell-muted tool-location">Ubicación: ' + esc(tool.ubicacion || "Sin ubicación") + " · Desgaste " + wear + "%</div></td>" +
        "<td>" + esc(tool.categoria) + "</td>" +
        '<td class="text-right tabular-nums">Bs ' + Number(tool.costo_unitario || 0).toLocaleString("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + "</td>" +
        "<td>" + calibration + "</td>" +
        "<td>" + custodyLabel(tool) + "</td>" +
        '<td class="td-actions">' + toolActionStack(tool, count, "") + '</td></tr>';
    }).join("") : '<tr><td colspan="7"><div class="empty"><span class="ic material-symbols-rounded">handyman</span><h3>' +
      (tools.length ? "No hay resultados" : "Aún no hay herramientas registradas") + "</h3><p>" +
      (tools.length ? "Ajusta los filtros o la búsqueda." : "Agrega una herramienta para comenzar el inventario.") + "</p></div></td></tr>";
    if (cardGrid) {
      cardGrid.innerHTML = visible.length ? visible.map(function (tool) {
        var count = documentCount(tool);
        var wear = Math.max(0, Math.min(100, Number(tool.desgaste_acumulado || 0)));
        return '<article class="rep-card">' +
          '<div class="rep-card-head"><div><span class="rep-card-pn">' + esc(tool.codigo_interno) + (tool.numero_serie ? " · " + esc(tool.numero_serie) : "") + '</span><h3>' + esc(tool.nombre_equipo) + '</h3></div>' +
            '<span class="badge ' + equipmentBadgeClass(tool.estado_equipo) + '">' + esc(tool.estado_equipo || "Operativo") + '</span></div>' +
          '<dl class="rep-card-meta">' +
            '<div><dt>Categoría</dt><dd>' + esc(tool.categoria) + '</dd></div>' +
            '<div><dt>Marca / modelo</dt><dd>' + esc([tool.marca, tool.modelo].filter(Boolean).join(" · ") || "—") + '</dd></div>' +
            '<div><dt>Ubicación / desgaste</dt><dd>' + esc(tool.ubicacion || "Sin ubicación") + " · " + wear + '%</dd></div>' +
            '<div><dt>Calibración</dt><dd><span class="badge ' + calibrationBadgeClass(tool.estado_calibracion) + '">' + esc(tool.estado_calibracion || "No Aplica") + '</span>' + (tool.fecha_proxima_calibracion ? " · " + esc(fmtDateDMY(tool.fecha_proxima_calibracion)) : "") + '</dd></div>' +
          '</dl>' +
          '<div class="rep-card-bottom"><span><b>Bs ' + Number(tool.costo_unitario || 0).toLocaleString("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '</b></span><span>' + esc(tool.modalidad_resguardo || "Sin asignar") + '</span></div>' +
          toolActionStack(tool, count, "rep-card-actions") +
        '</article>';
      }).join("") : '<div class="empty" style="grid-column:1/-1"><span class="ic material-symbols-rounded">handyman</span><h3>' +
        (tools.length ? "No hay resultados" : "Aún no hay herramientas registradas") + '</h3><p>' +
        (tools.length ? "Ajusta los filtros o la búsqueda." : "Agrega una herramienta para comenzar el inventario.") + '</p></div>';
    }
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
    var availableFilter = document.getElementById("toolAvailableFilter");
    if (availableFilter) availableFilter.addEventListener("click", function () {
      filterAvailableOnly = !filterAvailableOnly;
      quickFilter = "all";
      pager.reset();
      renderInventory();
    });
    document.getElementById("newToolBtn").addEventListener("click", function () { openToolForm(null); });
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
      filterAvailableOnly = false;
      document.getElementById("toolSearch").value = "";
      document.getElementById("toolCategoryFilter").value = "";
      document.getElementById("toolCalibrationFilter").value = "";
      document.getElementById("toolStateFilter").value = "";
      pager.reset();
      renderInventory();
    });
    document.getElementById("toolClearFilters").addEventListener("click", function () {
      quickFilter = "all";
      searchText = "";
      filterCategory = "";
      filterCalibration = "";
      filterState = "";
      filterAvailableOnly = false;
      document.getElementById("toolSearch").value = "";
      document.getElementById("toolCategoryFilter").value = "";
      document.getElementById("toolCalibrationFilter").value = "";
      document.getElementById("toolStateFilter").value = "";
      pager.reset();
      renderInventory();
    });
    document.querySelectorAll("[data-tool-view]").forEach(function (button) {
      button.addEventListener("click", function () {
        toolViewMode = button.getAttribute("data-tool-view");
        document.querySelectorAll("[data-tool-view]").forEach(function (b) {
          var active = b === button;
          b.classList.toggle("active", active);
          b.setAttribute("aria-pressed", active ? "true" : "false");
        });
        renderInventory();
      });
    });
    document.getElementById("toolTableBody").addEventListener("click", handleToolAction);
    var toolCardGrid = document.getElementById("toolCardGrid");
    if (toolCardGrid) toolCardGrid.addEventListener("click", handleToolAction);
  }

  var TOOL_EXPORT_HEADERS = [
    "id_herramienta","codigo_interno","nombre_equipo","categoria","marca","modelo","numero_serie",
    "cantidad","costo_unitario","ubicacion","requiere_calibracion","frecuencia_calibracion_meses",
    "fecha_ultima_calibracion","fecha_proxima_calibracion","estado_calibracion",
    "laboratorio_calibracion_id","fecha_adquisicion","vida_util_anios","fecha_proxima_renovacion",
    "desgaste_pct","estado_equipo","modalidad_resguardo","responsable_resguardo","observaciones"
  ];

  function exportToolRow(tool) {
    return [
      tool.id_herramienta || "", tool.codigo_interno || "", tool.nombre_equipo || "", tool.categoria || "",
      tool.marca || "", tool.modelo || "", tool.numero_serie || "",
      tool.cantidad == null ? 1 : Number(tool.cantidad), tool.costo_unitario == null ? 0 : Number(tool.costo_unitario),
      tool.ubicacion || "", tool.requiere_calibracion ? "Sí" : "No", tool.frecuencia_calibracion_meses || "",
      tool.fecha_ultima_calibracion || "", tool.fecha_proxima_calibracion || "", tool.estado_calibracion || "",
      tool.laboratorio_calibracion_id || "", tool.fecha_adquisicion || "",
      tool.vida_util_anios == null ? "" : Number(tool.vida_util_anios), tool.fecha_proxima_renovacion || "",
      tool.desgaste_acumulado == null ? 0 : Number(tool.desgaste_acumulado),
      tool.estado_equipo || "Operativo", tool.modalidad_resguardo || "Sin asignar",
      tool.responsable_resguardo || tool.institucion_resguardo || "", tool.observaciones || ""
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
    ws["!autofilter"] = { ref: "A1:X" + (records.length + 1) };
    var wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Herramientas");
    var calHeaders = [
      "id_calibracion", "id_herramienta", "codigo_herramienta", "id_laboratorio", "nombre_tecnico_responsable",
      "numero_certificado", "fecha_emision", "fecha_vencimiento", "certificado_url", "resultado",
      "observaciones", "norma_aplicada", "incertidumbre_medicion", "puntos_calibrados",
      "costo_calibracion_bs", "moneda", "creado_en", "creado_por"
    ];
    var calRows = [calHeaders].concat(calibrations.map(function (c) {
      var t = findTool(c.id_herramienta);
      return [
        c.id_calibracion, c.id_herramienta, t ? t.codigo_interno : "", c.id_laboratorio,
        c.nombre_tecnico_responsable, c.numero_certificado, c.fecha_emision, c.fecha_vencimiento,
        c.certificado_url, c.resultado, c.observaciones, c.norma_aplicada,
        c.incertidumbre_medicion, c.puntos_calibrados, c.costo_calibracion_bs, c.moneda,
        c.creado_en, c.creado_por
      ];
    }));
    var wsCal = XLSX.utils.aoa_to_sheet(calRows);
    wsCal["!cols"] = calHeaders.map(function (h) { return { wch: Math.max(h.length + 3, 16) }; });
    XLSX.utils.book_append_sheet(wb, wsCal, "Calibraciones");
    var dictRows = [["Entidad", "Grupo", "Campo", "Tipo", "Obligatorio", "Clave", "Descripción", "Valores / regla", "Fase"]]
      .concat(TOOL_DICTIONARY.map(function (r) { return ["Herramienta"].concat(r); }))
      .concat(CAL_DICTIONARY.map(function (r) { return ["Calibracion"].concat(r); }));
    var wsDict = XLSX.utils.aoa_to_sheet(dictRows);
    wsDict["!cols"] = [{ wch: 14 }, { wch: 22 }, { wch: 28 }, { wch: 14 }, { wch: 13 }, { wch: 12 }, { wch: 42 }, { wch: 36 }, { wch: 10 }];
    XLSX.utils.book_append_sheet(wb, wsDict, "Diccionario");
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
    var isCsv = /\.csv$/i.test(file.name || "");
    var reader = new FileReader();
    reader.onload = function (event) {
      var success = 0;
      var errors = 0;
      var previousTools = tools.slice();
      try {
        var wb = XLSX.read(event.target.result, { type:isCsv ? "string" : "array", cellDates:true, codepage:65001 });
        if (!wb.SheetNames || !wb.SheetNames.length) throw new Error("El archivo no contiene hojas de datos.");
        var sheetName = wb.SheetNames.find(function (name) { return /herramient/i.test(name); }) || wb.SheetNames[0];
        var rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval:"", raw:true });
        if (!rows.length) throw new Error("La hoja seleccionada no contiene filas para importar.");
        rows.forEach(function (row) {
          var mapped = {};
          Object.keys(row).forEach(function (key) {
            mapped[normalizeHeader(key)] = row[key];
          });
          var name = String(mapped["nombreequipo"] || mapped["nombre"] || mapped["nombre equipo"] || "").trim();
          var category = String(mapped["categoria"] || "").trim();
          if (!name || categories.indexOf(category) < 0) {
            errors++;
            return;
          }
          var requires = parseYesNo(mapped["requiere calibracion"] || mapped["requierecalibracion"]);
          var frequency = requires ? Number(mapped["frecuencia calibracion meses"] || mapped["frecuenciacalibracionmeses"]) : null;
          if (requires && (!Number.isInteger(frequency) || frequency < 1)) {
            errors++;
            return;
          }
          var code = String(mapped["codigointerno"] || mapped["codigo interno"] || mapped["codigo"] || "").trim() || nextCode();
          var serial = String(mapped["numeroserie"] || mapped["numero de serie"] || "").trim();
          if (!serial) {
            errors++;
            return;
          }
          var existingIndex = tools.findIndex(function (tool) { return tool.codigo_interno === code; });
          var existing = existingIndex >= 0 ? tools[existingIndex] : null;
          var cost = Number(String(mapped["costo unitario"] == null ? (mapped["costounitario"] == null ? (mapped["costo"] == null ? "" : mapped["costo"]) : mapped["costounitario"]) : mapped["costo unitario"]).replace(",", "."));
          var labText = String(mapped["laboratorio calibracion id"] || mapped["laboratoriocalibracionid"] || mapped["laboratorio de calibracion"] || mapped["laboratoriocalibracion"] || "").trim();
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
          record.numero_serie = String(mapped["numeroserie"] || mapped["numero de serie"] || "").trim();
          record.cantidad = 1;
          record.costo_unitario = Number.isFinite(cost) ? cost : 0;
          record.requiere_calibracion = requires;
          record.frecuencia_calibracion_meses = frequency;
          record.fecha_ultima_calibracion = parseExcelDate(mapped["fecha ultima calibracion"] || mapped["fechaultimacalibracion"]);
          record.laboratorio_calibracion_id = lab ? lab.id_proveedor : (labText || "");
          record.ubicacion = String(mapped["ubicacion"] || "").trim();
          var life = Number(mapped["vida util anios"] == null ? (mapped["vidautilanios"] == null ? mapped["vidautil"] : mapped["vidautilanios"]) : mapped["vida util anios"]);
          record.vida_util_anios = Number.isFinite(life) && life > 0 ? life : null;
          var wear = Number(mapped["desgaste pct"] == null ? (mapped["desgastepct"] == null ? mapped["desgaste"] : mapped["desgastepct"]) : mapped["desgaste pct"]);
          record.desgaste_acumulado = Number.isFinite(wear) ? Math.max(0, Math.min(100, wear)) : 0;
          record.fecha_adquisicion = parseExcelDate(mapped["fechaadquisicion"] || mapped["fecha adquisicion"]);
          record.fecha_proxima_calibracion = parseExcelDate(mapped["fechaproximacalibracion"] || mapped["fecha proxima calibracion"]);
          record.estado_calibracion = String(mapped["estadocalibracion"] || "").trim();
          record.fecha_proxima_renovacion = parseExcelDate(mapped["fechaproximarenovacion"] || mapped["fecha proxima renovacion"]);
          record.estado_equipo = String(mapped["estadoequipo"] || mapped["estado equipo"] || (existing ? existing.estado_equipo : "") || "Operativo");
          record.modalidad_resguardo = String(mapped["modalidadresguardo"] || mapped["modalidad resguardo"] || (existing ? existing.modalidad_resguardo : "") || "Sin asignar").trim();
          record.tipo_responsable = String(mapped["tipo responsable"] || "").trim();
          record.responsable_resguardo = String(mapped["responsableresguardo"] || mapped["responsable resguardo"] || "").trim();
          record.institucion_resguardo = String(mapped["institucionresguardo"] || mapped["institucion resguardo"] || "").trim();
          record.fecha_retorno = parseExcelDate(mapped["fecharetorno"] || mapped["fecha retorno"]);
          record.observaciones = String(mapped["observaciones"] || "").trim();
          record.documentos = existing && Array.isArray(existing.documentos) ? existing.documentos : [];
          record.historial_calibraciones = existing && Array.isArray(existing.historial_calibraciones) ? existing.historial_calibraciones : [];
          record.creado_en = existing ? existing.creado_en : new Date().toISOString();
          record.actualizado_en = new Date().toISOString();
          updateCalculatedFields(record);
          if (existingIndex >= 0) tools[existingIndex] = record;
          else tools.unshift(record);
          success++;
        });
        if (!success) {
          toast("No se importó ningún registro. Verifique que el archivo incluya nombre y categoría válidos.", true);
          return;
        }
        if (!saveTools()) {
          tools = previousTools;
          renderInventory();
          return;
        }
        pager.reset();
        renderInventory();
        renderIndicator();
        notifyToolsUpdated();
        toast("Se importaron " + success + " registros exitosamente, " + errors + " tuvieron errores.");
      } catch (error) {
        tools = previousTools;
        toast("No se pudo importar el archivo: " + (error && error.message ? error.message : "formato no válido."), true);
      }
    };
    reader.onerror = function () { toast("No se pudo leer el archivo seleccionado.", true); };
    if (isCsv) reader.readAsText(file, "UTF-8");
    else reader.readAsArrayBuffer(file);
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
        '<form id="toolForm"><div class="tools-edit-layout" id="toolEditLayout">' +
          '<aside class="tools-edit-sidebar"><h3>Secciones</h3><nav class="tools-edit-list" id="toolFormGroups"></nav></aside>' +
          '<div class="modal-body tools-form-body form-scroll" id="toolFormScroll"><div id="toolFormFields"></div></div></div>' +
        '<div class="modal-foot"><span class="cell-muted">Los campos calculados se actualizan automáticamente.</span><div class="modal-foot-actions">' +
          '<button class="btn" type="button" data-tool-form-close>Cancelar</button><button class="btn primary" type="submit">Guardar herramienta</button></div></div></form></div></div>' +
      '<div class="overlay" id="toolCalibrationOverlay" aria-hidden="true"><div class="modal modal-form" role="dialog" aria-modal="true" aria-labelledby="toolCalibrationTitle">' +
        '<div class="modal-head"><div><div class="eyebrow">Registro metrológico inmutable</div><h2 class="modal-title" id="toolCalibrationTitle">Registrar calibración</h2><div class="modal-sub" id="toolCalibrationSubtitle"></div></div>' +
          '<button class="icon-btn" type="button" data-calibration-close aria-label="Cerrar"><span class="ic material-symbols-rounded">close</span></button></div>' +
        '<div class="modal-body"><form class="form-layout" id="toolCalibrationForm">' +
          '<nav class="form-groups" aria-label="Secciones de calibración">' +
            '<button type="button" class="form-group-btn active"><span>Certificado</span><span class="count">6</span></button>' +
            '<button type="button" class="form-group-btn"><span>Trazabilidad</span><span class="count">5</span></button>' +
            '<button type="button" class="form-group-btn"><span>Costo y notas</span><span class="count">3</span></button>' +
          '</nav>' +
          '<div class="form-scroll">' +
            '<div class="cal-immutable-note"><span class="ic material-symbols-rounded" aria-hidden="true">lock</span><span>Las calibraciones son <b>inmutables</b> tras guardarse. Para corregir un error, registre una nueva calibración de ajuste.</span></div>' +
            '<section class="form-section"><h3>Datos del certificado</h3><div class="form-grid">' +
              '<div class="field full"><label for="calibrationLab">Laboratorio acreditado (ofrece calibración) <span class="req">*</span></label><select class="select" id="calibrationLab" required>' + calibrationLabOptions("") + '</select></div>' +
              '<div class="field"><label for="calibrationTech">Técnico responsable <span class="req">*</span></label><input class="input" type="text" id="calibrationTech" maxlength="120" required placeholder="Ej.: Ing. Carlos Mendoza"></div>' +
              '<div class="field"><label for="calibrationCertNum">N° de certificado <span class="req">*</span></label><input class="input mono" type="text" id="calibrationCertNum" maxlength="80" required placeholder="Ej.: CERT-IBM-2026-105"></div>' +
              '<div class="field"><label for="calibrationDate">Fecha de emisión <span class="req">*</span></label><input class="input" type="date" id="calibrationDate" required></div>' +
              '<div class="field"><label for="calibrationExpiry">Fecha de vencimiento <span class="req">*</span></label><input class="input" type="date" id="calibrationExpiry" required><div class="field-hint">Debe ser posterior a la fecha de emisión.</div></div>' +
              '<div class="field full"><label for="calibrationResult">Resultado <span class="req">*</span></label><select class="select" id="calibrationResult" required><option value="Aprobado">Aprobado</option><option value="Con_observaciones">Con observaciones</option><option value="Rechazado">Rechazado</option></select></div>' +
            '</div></section>' +
            '<section class="form-section"><h3>Trazabilidad técnica y archivo</h3><div class="form-grid">' +
              '<div class="field full"><label for="calibrationCertUrl">Ruta relativa del certificado (sin barra inicial)</label><input class="input mono" type="text" id="calibrationCertUrl" maxlength="250" placeholder="uploads/HERRAMIENTAS/H0001_Nombre/CALIBRACION/cert_2026.pdf"><div class="field-hint">La carga física se gestiona desde Documentos (attach_file) en la columna Acciones.</div></div>' +
              '<div class="field"><label for="calibrationNorm">Norma aplicada</label><input class="input" type="text" id="calibrationNorm" maxlength="120" placeholder="Ej.: ISO/IEC 17025 / IEC 60601-1"></div>' +
              '<div class="field"><label for="calibrationUncertainty">Incertidumbre de medición</label><input class="input" type="text" id="calibrationUncertainty" maxlength="80" placeholder="Ej.: ±0.05 % (k=2)"></div>' +
              '<div class="field full"><label for="calibrationPoints">Puntos calibrados</label><input class="input" type="text" id="calibrationPoints" maxlength="240" placeholder="Ej.: 0 / 25% / 50% / 75% / 100% escala"></div>' +
            '</div></section>' +
            '<section class="form-section"><h3>Costo y observaciones</h3><div class="form-grid">' +
              '<div class="field"><label for="calibrationCost">Costo de calibración</label><input class="input" type="number" id="calibrationCost" min="0" step="0.01" placeholder="0.00"></div>' +
              '<div class="field"><label for="calibrationCurrency">Moneda</label><select class="select" id="calibrationCurrency"><option value="BOB">BOB</option><option value="USD">USD</option></select></div>' +
              '<div class="field full"><label for="calibrationObs">Observaciones</label><textarea class="input" id="calibrationObs" rows="3" maxlength="600" placeholder="Hallazgos, tolerancias, recomendaciones o referencia a ajuste previo."></textarea></div>' +
            '</div></section>' +
          '</div>' +
        '</form></div>' +
        '<div class="modal-foot"><span class="cell-muted">Al guardar se actualizan fechas, estado y certificado vigente de la herramienta.</span><div class="modal-foot-actions">' +
          '<button class="btn" type="button" data-calibration-close>Cancelar</button><button class="btn primary" type="submit" form="toolCalibrationForm">Guardar calibración</button></div></div></div></div>' +
      '<div class="overlay drawer-overlay" id="toolDetailOverlay" aria-hidden="true"><aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="toolDetailTitle">' +
        '<div class="drawer-head"><div class="drawer-head-row"><div><div class="eyebrow">Inventario de herramientas</div><h2 id="toolDetailTitle"></h2><div class="drawer-sub" id="toolDetailSub"></div></div>' +
          '<button class="icon-btn" type="button" id="toolDetailClose" aria-label="Cerrar"><span class="ic material-symbols-rounded">close</span></button></div><div class="drawer-badges" id="toolDetailBadges"></div></div>' +
        '<div class="drawer-body" id="toolDetailBody"></div><div class="drawer-foot"><button class="btn" type="button" id="toolDetailFootClose">Cerrar</button></div></aside></div>' +
      '<div class="overlay" id="toolCustodyOverlay" aria-hidden="true"><div class="modal tools-custody-dialog" role="dialog" aria-modal="true" aria-labelledby="toolCustodyTitle">' +
        '<div class="modal-head"><div><h2 class="modal-title" id="toolCustodyTitle">Resguardo / Préstamo</h2><div class="modal-sub" id="toolCustodySub"></div></div><button class="icon-btn" type="button" data-tool-custody-close aria-label="Cerrar"><span class="ic material-symbols-rounded">close</span></button></div>' +
        '<form id="toolCustodyForm"><div class="modal-body form-grid tools-custody-body">' +
          '<div class="field full"><label for="custodyStage">Tipo de movimiento</label><select class="select" id="custodyStage"><option value="Salida / Entrega">Salida / Entrega</option><option value="Retorno / Devolución">Retorno / Devolución</option></select></div>' +
          '<div class="field full"><label for="custodyMode">Tipo de movimiento</label><select class="select" id="custodyMode"><option value="Resguardo fijo">Resguardo fijo</option><option value="Préstamo interno">Préstamo interno</option><option value="Préstamo externo saliente">Préstamo externo</option><option value="Préstamo recibido entrante">Préstamo recibido</option></select></div>' +
          '<div class="field"><label for="custodyType">Tipo de responsable</label><select class="select" id="custodyType"><option>Persona UGEM</option><option>Institución</option></select></div>' +
          '<div class="field"><label for="custodyResponsible">Persona / Institución</label><input class="input" id="custodyResponsible" maxlength="120"></div>' +
          '<div class="field"><label for="custodyDate">Fecha / plazo</label><input class="input" type="date" id="custodyDate"></div>' +
          '<div class="field"><label for="custodyPhysicalState">Estado físico</label><select class="select" id="custodyPhysicalState"><option>Óptimo</option><option>Con desgaste leve</option><option>Incompleto</option><option>Observado</option></select></div>' +
          '<div class="field full"><label for="custodyNote">Nota operativa</label><textarea class="input" id="custodyNote" rows="3" maxlength="1000" placeholder="Motivo del préstamo, falla atendida, accesorios incluidos"></textarea></div>' +
          '<div class="field"><label for="custodyPhotos">Fotos de estado</label><input class="input" id="custodyPhotos" type="file" accept="image/*" multiple></div>' +
          '<div class="field"><label for="custodyDocument">Documento / Acta</label><input class="input" id="custodyDocument" type="file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"></div>' +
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
    document.getElementById("toolDetailFootClose").addEventListener("click", closeToolDetail);
    document.getElementById("toolDetailOverlay").addEventListener("click", function (event) {
      if (event.target === event.currentTarget) closeToolDetail();
    });
    document.querySelectorAll("[data-tool-custody-close]").forEach(function (button) { button.addEventListener("click", closeToolCustody); });
    document.getElementById("toolCustodyForm").addEventListener("submit", saveToolCustody);
    document.getElementById("toolForm").addEventListener("submit", saveToolForm);
    document.getElementById("toolCalibrationForm").addEventListener("submit", saveCalibration);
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

  function toolFormSection(id, title, fields) {
    return '<section class="form-section" id="tool-section-' + id + '"><h3>' + esc(title) + "</h3><div class=\"form-grid\" style=\"margin-top:12px\">" + fields + "</div></section>";
  }

  function toolFormMarkup(tool, category, name) {
    var identification =
      '<div class="field"><label for="toolId">ID herramienta</label><input class="input" id="toolId" readonly value="' + esc(tool ? tool.id_herramienta : "") + '"></div>' +
      '<div class="field"><label for="toolCode">Código interno <span class="req">*</span></label><input class="input" id="toolCode" maxlength="40" required></div>' +
      '<div class="field full"><label for="toolName">Nombre de la herramienta o equipo <span class="req">*</span></label>' + nameFieldMarkup(category, name) + "</div>" +
      '<div class="field"><label for="toolBrand">Marca</label><input class="input" id="toolBrand" maxlength="80"></div>' +
      '<div class="field"><label for="toolModel">Modelo</label><input class="input" id="toolModel" maxlength="80"></div>' +
      '<div class="field full"><label for="toolSerial">Número de Serie <span class="req">*</span></label><input class="input" id="toolSerial" maxlength="80" required></div>';
    var classification =
      '<div class="field"><label for="toolCategory">Categoría <span class="req">*</span></label><select class="select" id="toolCategory" required>' +
      categories.map(function (item) { return '<option value="' + esc(item) + '"' + (item === category ? " selected" : "") + ">" + esc(item) + "</option>"; }).join("") + "</select></div>" +
      '<div class="field full"><label class="tool-checkbox-label"><input type="checkbox" id="toolRequiresCalibration"> Requiere calibración</label></div>' +
      '<div class="field full"><label for="toolEquipmentState">Estado del equipo</label><select class="select" id="toolEquipmentState">' +
      equipmentStates.map(function (item) { return '<option value="' + esc(item) + '"' + (item === (tool ? tool.estado_equipo : "Operativo") ? " selected" : "") + ">" + esc(item) + "</option>"; }).join("") + "</select></div>";
    var metrology =
      '<div class="field"><label for="toolCalibrationFrequency">Frecuencia de calibración (meses)</label><input class="input" type="number" id="toolCalibrationFrequency" min="1" step="1"></div>' +
      '<div class="field"><label for="toolCalibrationDate">Última calibración</label><input class="input" type="date" id="toolCalibrationDate"></div>' +
      '<div class="field"><label for="toolNextCalibration">Próxima calibración</label><input class="input readonly" type="date" id="toolNextCalibration" readonly></div>' +
      '<div class="field"><label for="toolCalibrationState">Estado de calibración</label><input class="input readonly" id="toolCalibrationState" readonly></div>' +
      '<div class="field full"><label for="toolCalibrationLab">Laboratorio de calibración</label><select class="select" id="toolCalibrationLab">' + calibrationLabOptions(tool ? tool.laboratorio_calibracion_id : "") + "</select></div>";
    var inventory =
      '<div class="field"><label for="toolQuantity">Cantidad</label><input class="input" type="number" id="toolQuantity" min="1" max="1" step="1" value="1" readonly></div>' +
      '<div class="field"><label for="toolCost">Costo Unitario (Bs)</label><input class="input" type="number" id="toolCost" min="0" step="0.01"></div>' +
      '<div class="field"><label for="toolLocation">Ubicación</label><input class="input" id="toolLocation" maxlength="120"></div>' +
      '<div class="field"><label for="toolAcquisitionDate">Fecha de adquisición</label><input class="input" type="date" id="toolAcquisitionDate"></div>' +
      '<div class="field"><label for="toolUsefulLife">Vida útil (años)</label><input class="input" type="number" id="toolUsefulLife" min="1" step="1"></div>' +
      '<div class="field"><label for="toolRenewalDate">Próxima renovación</label><input class="input readonly" type="date" id="toolRenewalDate" readonly></div>' +
      '<div class="field"><label for="toolWear">Desgaste (%)</label><input class="input" type="number" id="toolWear" min="0" max="100" step="1"></div>';
    var custody =
      '<div class="field full"><label for="toolCustodyMode">Modalidad de Resguardo / Préstamo</label><select class="select" id="toolCustodyMode">' +
      ["Sin asignar","Resguardo fijo","Préstamo interno","Préstamo externo saliente","Préstamo recibido entrante"].map(function (item) {
        return '<option value="' + esc(item) + '"' + (item === (tool ? tool.modalidad_resguardo || "Sin asignar" : "Sin asignar") ? " selected" : "") + ">" + esc(item) + "</option>";
      }).join("") + "</select></div>" +
      '<div class="field full"><label for="toolResponsibleName">Responsable de resguardo</label><input class="input" id="toolResponsibleName" maxlength="120"></div>' +
      '<div class="field full"><label for="toolNotes">Observaciones</label><textarea class="input" id="toolNotes" rows="3" maxlength="500"></textarea></div>';
    return toolFormSection("identificacion","Identificación",identification) +
      toolFormSection("clasificacion","Clasificación y Norma",classification) +
      toolFormSection("metrologia","Metrología",metrology) +
      toolFormSection("inventario","Inventario y Vida Útil",inventory) +
      toolFormSection("resguardo","Resguardo y Custodia",custody);
  }

  function openToolForm(id) {
    ensureOverlays();
    var tool = id ? findTool(id) : null;
    editingToolId = id || null;
    document.getElementById("toolEditLayout").classList.toggle("is-editing", !!tool);
    document.getElementById("toolFormTitle").textContent = tool ? "Editar herramienta" : "Nueva herramienta";
    document.getElementById("toolFormCode").textContent = "Código interno: " + (tool ? tool.codigo_interno : nextCode());
    var category = tool ? tool.categoria : categories[0];
    var name = tool ? tool.nombre_equipo : "";
    document.getElementById("toolFormFields").innerHTML = toolFormMarkup(tool, category, name);
    var groups = [
      ["identificacion","Identificación"],["clasificacion","Clasificación"],
      ["metrologia","Metrología"],["inventario","Inventario"],["resguardo","Resguardo"]
    ];
    document.getElementById("toolFormGroups").innerHTML = groups.map(function (group) {
      var count = TOOL_FORM_COUNTS[group[0]];
      return '<button type="button" class="form-group-btn" data-tool-group="' + group[0] + '"><span>' + group[1] + "</span><span class=\"count\">" + count + "</span></button>";
    }).join("");
    document.getElementById("toolCode").value = tool ? tool.codigo_interno || "" : nextCode();
    document.getElementById("toolName").value = name;
    document.getElementById("toolBrand").value = tool ? tool.marca || "" : "";
    document.getElementById("toolModel").value = tool ? tool.modelo || "" : "";
    document.getElementById("toolSerial").value = tool ? tool.numero_serie || "" : "";
    document.getElementById("toolQuantity").value = 1;
    document.getElementById("toolCost").value = tool ? tool.costo_unitario || 0 : "";
    document.getElementById("toolLocation").value = tool ? tool.ubicacion || "" : "";
    document.getElementById("toolRequiresCalibration").checked = !!(tool && tool.requiere_calibracion);
    document.getElementById("toolCalibrationFrequency").value = tool ? tool.frecuencia_calibracion_meses || "" : "";
    document.getElementById("toolCalibrationDate").value = tool ? tool.fecha_ultima_calibracion || "" : "";
    document.getElementById("toolAcquisitionDate").value = tool ? tool.fecha_adquisicion || "" : "";
    document.getElementById("toolUsefulLife").value = tool ? tool.vida_util_anios || "" : "";
    document.getElementById("toolWear").value = tool ? tool.desgaste_acumulado || 0 : 0;
    document.getElementById("toolEquipmentState").value = tool ? tool.estado_equipo : "Operativo";
    document.getElementById("toolCustodyMode").value = tool ? tool.modalidad_resguardo || "Sin asignar" : "Sin asignar";
    document.getElementById("toolResponsibleName").value = tool
      ? (tool.tipo_responsable === "Institución" ? tool.institucion_resguardo || "" : tool.responsable_resguardo || "")
      : "";
    document.getElementById("toolNotes").value = tool ? tool.observaciones || "" : "";
    document.getElementById("toolCategory").addEventListener("change", function () {
      var nameWrap = document.getElementById("toolName").parentElement;
      nameWrap.innerHTML = '<label for="toolName">Nombre de la herramienta o equipo <span class="req">*</span></label>' + nameFieldMarkup(this.value, "");
    });
    document.getElementById("toolRequiresCalibration").addEventListener("change", updateFormCalculations);
    ["toolCalibrationFrequency","toolCalibrationDate","toolAcquisitionDate","toolUsefulLife"].forEach(function (fieldId) {
      document.getElementById(fieldId).addEventListener("input", updateFormCalculations);
      document.getElementById(fieldId).addEventListener("change", updateFormCalculations);
    });
    document.getElementById("toolFormGroups").addEventListener("click", function (event) {
      var button = event.target.closest("[data-tool-group]");
      if (!button) return;
      var section = document.getElementById("tool-section-" + button.getAttribute("data-tool-group"));
      if (section) section.scrollIntoView({ block:"start", behavior:"smooth" });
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
    record.codigo_interno = document.getElementById("toolCode").value.trim();
    record.nombre_equipo = document.getElementById("toolName").value.trim();
    record.categoria = document.getElementById("toolCategory").value;
    record.marca = document.getElementById("toolBrand").value.trim();
    record.modelo = document.getElementById("toolModel").value.trim();
    record.numero_serie = document.getElementById("toolSerial").value.trim();
    record.cantidad = 1;
    var cost = Number(document.getElementById("toolCost").value);
    record.costo_unitario = Number.isFinite(cost) && cost >= 0 ? cost : 0;
    record.ubicacion = document.getElementById("toolLocation").value.trim();
    record.requiere_calibracion = document.getElementById("toolRequiresCalibration").checked;
    record.frecuencia_calibracion_meses = record.requiere_calibracion && document.getElementById("toolCalibrationFrequency").value
      ? Number(document.getElementById("toolCalibrationFrequency").value) : null;
    record.fecha_ultima_calibracion = record.requiere_calibracion ? document.getElementById("toolCalibrationDate").value : "";
    record.laboratorio_calibracion_id = record.requiere_calibracion ? document.getElementById("toolCalibrationLab").value : "";
    record.fecha_adquisicion = document.getElementById("toolAcquisitionDate").value;
    record.vida_util_anios = document.getElementById("toolUsefulLife").value ? Number(document.getElementById("toolUsefulLife").value) : null;
    record.desgaste_acumulado = Math.max(0, Math.min(100, Number(document.getElementById("toolWear").value || 0)));
    record.estado_equipo = document.getElementById("toolEquipmentState").value;
    record.modalidad_resguardo = document.getElementById("toolCustodyMode").value;
    record.tipo_responsable = record.tipo_responsable || "Persona UGEM";
    record.responsable_resguardo = document.getElementById("toolResponsibleName").value.trim();
    record.institucion_resguardo = existing ? existing.institucion_resguardo || "" : "";
    record.observaciones = document.getElementById("toolNotes").value.trim();
    record.creado_en = existing ? existing.creado_en : new Date().toISOString();
    record.actualizado_en = new Date().toISOString();
    updateCalculatedFields(record);
    if (existing && document.getElementById("toolNextCalibration")) {
      record.fecha_proxima_calibracion = document.getElementById("toolNextCalibration").value;
      record.estado_calibracion = calibrationState(record);
    }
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
    if (!record.codigo_interno) {
      toast("El código de la herramienta es obligatorio.", true);
      return;
    }
    if (!record.numero_serie) {
      toast("El número de serie es obligatorio para individualizar la unidad física.", true);
      return;
    }
    if (tools.some(function (tool) {
      return tool.codigo_interno === record.codigo_interno && tool.id_herramienta !== record.id_herramienta;
    })) {
      toast("El código ya está asignado a otra herramienta.", true);
      return;
    }
    if (tools.some(function (tool) {
      return String(tool.numero_serie || "").trim() === record.numero_serie && tool.id_herramienta !== record.id_herramienta;
    })) {
      toast("El número de serie ya está asignado a otra unidad física.", true);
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
      '<section class="detail-group" id="tool-detail-identificacion"><h4>Identificación</h4><dl>' +
      detailRow("ID herramienta", tool.id_herramienta) + detailRow("Código interno", tool.codigo_interno) +
      detailRow("Nombre", tool.nombre_equipo) + detailRow("Marca", tool.marca) + detailRow("Modelo", tool.modelo) +
      detailRow("Número de Serie", tool.numero_serie) + "</dl></section>" +
      '<section class="detail-group" id="tool-detail-clasificacion"><h4>Clasificación y Norma</h4><dl>' +
      detailRow("Categoría", tool.categoria) + detailRow("Requiere calibración", tool.requiere_calibracion) +
      detailRow("Estado del equipo", tool.estado_equipo) + "</dl></section>" +
      '<section class="detail-group" id="tool-detail-metrologia"><h4>Metrología (Resumen vigente)</h4><dl>' +
      detailRow("Frecuencia (meses)", tool.frecuencia_calibracion_meses) + detailRow("Última calibración", fmtDateDMY(tool.fecha_ultima_calibracion)) +
      detailRow("Próxima calibración", fmtDateDMY(tool.fecha_proxima_calibracion)) + detailRow("Estado de calibración", tool.estado_calibracion) +
      detailRow("Laboratorio", labName(tool.laboratorio_calibracion_id)) +
      detailRow("Certificado vigente (ruta)", tool.certificado_calibracion_url || "—") + "</dl></section>" +
      '<section class="detail-group" id="tool-detail-inventario"><h4>Inventario y Vida Útil</h4><dl>' +
      detailRow("Cantidad", tool.cantidad) + detailRow("Costo Unitario (Bs)", tool.costo_unitario) +
      detailRow("Ubicación", tool.ubicacion) + detailRow("Fecha de adquisición", fmtDateDMY(tool.fecha_adquisicion)) +
      detailRow("Vida útil (años)", tool.vida_util_anios) + detailRow("Próxima renovación", fmtDateDMY(tool.fecha_proxima_renovacion)) +
      detailRow("Desgaste (%)", tool.desgaste_acumulado) + "</dl></section>" +
      '<section class="detail-group" id="tool-detail-resguardo"><h4>Resguardo y Custodia</h4><dl>' +
      detailRow("Modalidad", tool.modalidad_resguardo) + detailRow("Responsable", tool.tipo_responsable === "Institución" ? tool.institucion_resguardo : tool.responsable_resguardo) +
      detailRow("Observaciones", tool.observaciones) + "</dl></section>";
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
    document.getElementById("custodyStage").value = "Salida / Entrega";
    document.getElementById("custodyPhysicalState").value = "Óptimo";
    document.getElementById("custodyNote").value = "";
    document.getElementById("custodyPhotos").value = "";
    document.getElementById("custodyDocument").value = "";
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
    var stage = document.getElementById("custodyStage").value;
    var physicalState = document.getElementById("custodyPhysicalState").value;
    var note = document.getElementById("custodyNote").value.trim();
    var responsible = document.getElementById("custodyResponsible").value.trim();
    var mode = document.getElementById("custodyMode").value;
    var photoFiles = document.getElementById("custodyPhotos").files;
    var docFiles = document.getElementById("custodyDocument").files;
    var evidence = [];
    Array.prototype.forEach.call(photoFiles, function (file) { evidence.push(file.name + " (foto)"); });
    Array.prototype.forEach.call(docFiles, function (file) { evidence.push(file.name + " (documento)"); });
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
    if (!Array.isArray(tool.historial_prestamos)) tool.historial_prestamos = [];
    var previousEntry = tool.historial_prestamos.slice().reverse().find(function (entry) { return entry && entry.stage !== "Retorno / Devolución"; });
    var origin = type === "Institución" ? (tool.institucion_resguardo || "Institución") : (tool.responsable_resguardo || "Persona UGEM");
    var entry = {
      id: uuid(),
      fecha: today(),
      plazo: tool.fecha_retorno || "",
      fecha_devolucion_esperada: stage === "Salida / Entrega" ? (tool.fecha_retorno || "") : (previousEntry ? (previousEntry.fecha_devolucion_esperada || previousEntry.plazo || "") : (tool.fecha_retorno || "")),
      fecha_devolucion_real: stage === "Retorno / Devolución" ? today() : "",
      stage: stage,
      mode: mode,
      origin: stage === "Salida / Entrega" ? "Taller UGEM" : (responsible || "Origen"),
      destination: stage === "Salida / Entrega" ? (responsible || "Sin destino") : "Taller UGEM",
      salida: stage === "Salida / Entrega" ? physicalState : (previousEntry ? previousEntry.salida : physicalState),
      retorno: stage === "Retorno / Devolución" ? physicalState : "",
      nota: note,
      evidence: evidence
    };
    tool.historial_prestamos.push(entry);
    if (!saveTools()) {
      Object.assign(tool, previous);
      return;
    }
    closeToolCustody();
    renderInventory();
    renderLoanHistory();
    notifyToolsUpdated();
    toast("Resguardo / préstamo actualizado.");
  }

  function openToolPhotos(id) {
    var tool = findTool(id);
    if (!tool) return;
    if (!window.GestorDocumentos) {
      toast("El gestor de archivos no está disponible.", true);
      return;
    }
    var folderPath = "uploads/HERRAMIENTAS/" + (tool.codigo_interno || tool.id_herramienta) + "/FOTOS";
    window.GestorDocumentos.open({
      eyebrow: "Fotografías de herramienta",
      title: tool.nombre_equipo || "Herramienta",
      subtitle: function (count) { return tool.codigo_interno + " · " + count + " fotografía(s)"; },
      folder: folderPath,
      isPhoto: true,
      documents: function () {
        return (tool.fotos || []).map(function (p) {
          return {
            id: p.id_documento || p.id_foto || "",
            name: p.name || "Fotografía",
            type: p.type || "Fotografía",
            url: p.url,
            path: p.ruta_relativa || (folderPath + "/" + (p.name || "foto.jpg")),
            size: p.size || 0,
            date: p.uploaded_at ? fmtDateDMY(p.uploaded_at) : ""
          };
        });
      },
      id: "id",
      name: "name",
      type: "type",
      size: "size",
      date: "date",
      path: "path",
      accept: "image/*",
      types: ["Fotografía de la herramienta", "Etiqueta QR", "Estado envío / retorno", "Otro"],
      multiple: false,
      maxBytes: MAX_PHOTO_BYTES,
      uploadHelp: "Formatos de imagen (.png, .jpg, .webp). Hasta 1,2 MB por archivo.",
      onError: function (msg) { toast(msg, true); },
      onUpload: function (files, formData) {
        var file = files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function (loadEvent) {
          var current = findTool(id);
          if (!current) return;
          var previous = (current.fotos || []).slice();
          current.fotos = current.fotos || [];
          current.fotos.unshift({
            id_foto: uuid(),
            name: file.name,
            type: formData.type || "Fotografía de la herramienta",
            url: loadEvent.target.result,
            ruta_relativa: folderPath + "/" + file.name.replace(/\s+/g, "_"),
            size: file.size,
            uploaded_at: new Date().toISOString()
          });
          if (!saveTools()) {
            current.fotos = previous;
            return;
          }
          renderInventory();
          if (window.GestorDocumentos) window.GestorDocumentos.refresh();
          notifyToolsUpdated();
          toast("Fotografía adjuntada.");
        };
        reader.onerror = function () { toast("No se pudo leer la fotografía seleccionada.", true); };
        reader.readAsDataURL(file);
      },
      onView: function (item) {
        if (!item || !item.url) return;
        var tab = window.open(item.url, "_blank");
        if (tab) tab.opener = null;
        else toast("El navegador bloqueó la nueva pestaña.", true);
      },
      onDownload: function (item) {
        if (!item || !item.url) return;
        var a = document.createElement("a");
        a.href = item.url;
        a.download = item.name || "fotografia";
        document.body.appendChild(a);
        a.click();
        a.remove();
      },
      onDelete: function (item) {
        if (!item || !window.confirm("¿Eliminar la fotografía " + (item.name || "") + "?")) return;
        var current = findTool(id);
        if (!current) return;
        var previous = (current.fotos || []).slice();
        current.fotos = (current.fotos || []).filter(function (f) {
          return (f.id_documento || f.id_foto) !== item.id;
        });
        if (!saveTools()) {
          current.fotos = previous;
          return;
        }
        renderInventory();
        if (window.GestorDocumentos) window.GestorDocumentos.refresh();
        notifyToolsUpdated();
        toast("Fotografía eliminada.");
      }
    });
  }

  function closeToolPhotos() {
    overlay("toolPhotosOverlay", false);
    photoToolId = null;
  }

  function renderToolPhotos() {
    var tool = photoToolId ? findTool(photoToolId) : null;
    if (!tool) return;
    var body = document.getElementById("toolPhotoBody");
    var folderPath = "uploads/HERRAMIENTAS/" + (tool.codigo_interno || tool.id_herramienta);
    var folderBar = '<div class="media-folder-path"><span class="ic material-symbols-rounded" aria-hidden="true">folder_open</span><div><small>Carpeta contenedora</small><code>' + esc(folderPath) + '</code></div></div>';
    body.innerHTML =
      folderBar +
      '<div class="field"><label for="toolPhotoInput">Subir fotografía (estado, placa o accesorios)</label><input class="input" type="file" id="toolPhotoInput" accept="image/*"><small class="field-hint">Máximo 1,2 MB por imagen.</small></div>' +
      (tool.fotos && tool.fotos.length
        ? '<div class="tools-photo-grid">' + tool.fotos.map(function (photo) {
          var photoId = photo.id_documento || photo.id_foto || "";
          return '<article class="tools-photo-card"><img src="' + esc(photo.url) + '" alt="Fotografía de ' + esc(tool.nombre_equipo) + '">' +
            '<div class="tools-photo-card-foot"><span class="tools-photo-name" title="' + esc(photo.name) + '">' + esc(photo.name || "Fotografía") + '</span>' +
            '<span class="action-line"><button class="icon-btn" type="button" data-tool-photo-view="' + esc(photoId) + '" title="Ver fotografía" aria-label="Ver fotografía"><span class="ic material-symbols-rounded">visibility</span></button>' +
            '<a class="icon-btn" href="' + esc(photo.url) + '" download="' + esc(photo.name || "fotografia") + '" title="Descargar" aria-label="Descargar fotografía"><span class="ic material-symbols-rounded">download</span></a>' +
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
    var issue = today();
    var freq = Number(tool.frecuencia_calibracion_meses);
    var defaultExpiry = datePlusMonths(issue, Number.isInteger(freq) && freq >= 1 ? freq : 12);
    document.getElementById("toolCalibrationSubtitle").textContent = tool.nombre_equipo + " · " + tool.codigo_interno + " (" + (tool.numero_serie || "Sin N° serie") + ")";
    document.getElementById("calibrationLab").innerHTML = calibrationLabOptions(tool.laboratorio_calibracion_id || "");
    document.getElementById("calibrationTech").value = "";
    document.getElementById("calibrationCertNum").value = "";
    document.getElementById("calibrationDate").value = issue;
    document.getElementById("calibrationExpiry").value = defaultExpiry;
    document.getElementById("calibrationResult").value = "Aprobado";
    document.getElementById("calibrationCertUrl").value = defaultCalCertPath(tool, "cert_" + issue.slice(0, 4) + ".pdf");
    document.getElementById("calibrationNorm").value = "ISO/IEC 17025 / IEC 60601-1";
    document.getElementById("calibrationUncertainty").value = "";
    document.getElementById("calibrationPoints").value = "";
    document.getElementById("calibrationCost").value = "";
    document.getElementById("calibrationCurrency").value = "BOB";
    document.getElementById("calibrationObs").value = "";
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
    var labId = document.getElementById("calibrationLab").value;
    var tech = document.getElementById("calibrationTech").value.trim();
    var certNum = document.getElementById("calibrationCertNum").value.trim();
    var date = document.getElementById("calibrationDate").value;
    var expiry = document.getElementById("calibrationExpiry").value;
    var result = document.getElementById("calibrationResult").value;
    var certUrl = stripLeadingSlash(document.getElementById("calibrationCertUrl").value);
    var norm = document.getElementById("calibrationNorm").value.trim();
    var uncertainty = document.getElementById("calibrationUncertainty").value.trim();
    var points = document.getElementById("calibrationPoints").value.trim();
    var costRaw = document.getElementById("calibrationCost").value;
    var cost = costRaw === "" ? 0 : Number(costRaw);
    var currency = document.getElementById("calibrationCurrency").value || "BOB";
    var obs = document.getElementById("calibrationObs").value.trim();

    if (!labId) { toast("Seleccione un laboratorio acreditado (ofrece calibración).", true); return; }
    if (!tech) { toast("Ingrese el nombre del técnico responsable.", true); return; }
    if (!certNum) { toast("Ingrese el número de certificado.", true); return; }
    if (!date || !expiry) { toast("Las fechas de emisión y vencimiento son obligatorias.", true); return; }
    if (expiry <= date) { toast("La fecha de vencimiento debe ser posterior a la fecha de emisión.", true); return; }
    if (certUrl && certUrl.indexOf("uploads/HERRAMIENTAS/") !== 0) {
      toast("La ruta del certificado debe ser relativa bajo uploads/HERRAMIENTAS/.../CALIBRACION/ sin barra inicial.", true);
      return;
    }
    if (!Number.isFinite(cost) || cost < 0) { toast("El costo debe ser un número no negativo.", true); return; }

    var calRecord = {
      id_calibracion: uuid(),
      id_herramienta: tool.id_herramienta,
      id_laboratorio: labId,
      nombre_tecnico_responsable: tech,
      numero_certificado: certNum,
      fecha_emision: date,
      fecha_vencimiento: expiry,
      certificado_url: certUrl,
      resultado: result,
      observaciones: obs,
      norma_aplicada: norm,
      incertidumbre_medicion: uncertainty,
      puntos_calibrados: points,
      costo_calibracion_bs: cost,
      moneda: currency,
      creado_en: new Date().toISOString(),
      creado_por: currentUserId()
    };

    var previousTool = Object.assign({}, tool, {
      historial_calibraciones: (tool.historial_calibraciones || []).slice()
    });
    calibrations.unshift(calRecord);
    if (!saveCalibrations()) {
      calibrations.shift();
      return;
    }

    tool.requiere_calibracion = true;
    tool.fecha_ultima_calibracion = date;
    tool.fecha_proxima_calibracion = (Number.isInteger(Number(tool.frecuencia_calibracion_meses)) && Number(tool.frecuencia_calibracion_meses) >= 1)
      ? datePlusMonths(date, Number(tool.frecuencia_calibracion_meses))
      : expiry;
    tool.estado_calibracion = calEstadoByExpiry(expiry);
    tool.certificado_calibracion_url = certUrl;
    tool.laboratorio_calibracion_id = labId;
    tool.historial_calibraciones = tool.historial_calibraciones || [];
    tool.historial_calibraciones.push({
      id_calibracion: calRecord.id_calibracion,
      fecha: date,
      fecha_vencimiento: expiry,
      numero_certificado: certNum,
      resultado: result,
      laboratorio_calibracion_id: labId,
      registrado_en: calRecord.creado_en
    });
    if (tool.estado_equipo === "En Calibración") tool.estado_equipo = "Operativo";
    tool.actualizado_en = calRecord.creado_en;
    if (!saveTools()) {
      Object.assign(tool, previousTool);
      return;
    }

    logToolAudit("create", "Calibración registrada: " + tool.codigo_interno + " (" + certNum + ")",
      tool.nombre_equipo + " · Emisión " + fmtDateDMY(date) + " · Vence " + fmtDateDMY(expiry) + " · Resultado: " + result + ".", "verified");
    closeCalibrationForm();
    renderInventory();
    renderIndicator();
    renderCalibrationHistory();
    notifyToolsUpdated();
    toast("Calibración inmutable registrada. Estado herramienta: " + tool.estado_calibracion + ".");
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
      folder: "uploads/HERRAMIENTAS/" + (tool.codigo_interno || tool.id_herramienta),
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
        return sum + 1;
      }
      return sum;
    }, 0);
  }

  function getComplianceSummary() {
    var requirements = window.CMMSUGEMEquipment && window.CMMSUGEMEquipment.getRequirements();
    if (!requirements) return { existing:0, required:0 };
    var rows = requirements.basic.map(function (item) { return { item:item, category:"Equipamiento Básico UGEM" }; })
      .concat(requirements.specialized.map(function (item) { return { item:item, category:"Equipamiento Especializado UGEM" }; }));
    return rows.reduce(function (summary, row) {
      var required = Number(row.item.quantity || 0);
      summary.required += required;
      summary.existing += Math.min(required, countExisting(row.category, row.item.name));
      return summary;
    }, { existing:0, required:0 });
  }

  function summaryComplianceSub() {
    var summary = getComplianceSummary();
    return summary.existing + " / " + summary.required + " unid. evaluadas";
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
    var shared = getComplianceSummary();
    var requiredTotal = shared.required;
    var existingTotal = shared.existing;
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
      '<div class="stats">' +
        '<article class="stat"><div class="stat-top"><span>Técnicos Activos MOF</span><span class="stat-icon"><span class="ic material-symbols-rounded" aria-hidden="true">engineering</span></span></div><div class="stat-value">' + technicians + '</div><div class="stat-sub">personal activo disponible</div></article>' +
        '<article class="stat"><div class="stat-top"><span>Requerido Anexo 1</span><span class="stat-icon"><span class="ic material-symbols-rounded" aria-hidden="true">rule</span></span></div><div class="stat-value">' + requiredTotal + '</div><div class="stat-sub">ítems normativos requeridos</div></article>' +
        '<article class="stat"><div class="stat-top"><span>Cumplimiento Global %</span><span class="stat-icon"><span class="ic material-symbols-rounded" aria-hidden="true">fact_check</span></span></div><div class="stat-value">' + percent.toFixed(1) + '%</div><div class="stat-sub">' + existingTotal + ' / ' + requiredTotal + ' ítems en stock</div></article>' +
        '<article class="stat"><div class="stat-top"><span>Brecha Normativa</span><span class="stat-icon"><span class="ic material-symbols-rounded" aria-hidden="true">warning</span></span></div><div class="stat-value">' + breachTotal + '</div><div class="stat-sub">requerido menos en stock</div></article>' +
      '</div>' +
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

  function stateRank(state) {
    var ranks = { "Óptimo":0, "Con desgaste leve":1, "Desgaste leve":1, "Incompleto":2, "Observado":3, "Dañado / Observado":3, "Pérdida":4 };
    return ranks[state] == null ? -1 : ranks[state];
  }

  var TOOL_DICTIONARY = [
    ["Identificación","id_herramienta","UUID","No","PK","Identificador único persistente.","UUID generado por CMMS","MVP"],
    ["Identificación","codigo_interno","Texto","Sí","Única","Código UGEM usado en inventario y QR.","HER-0001","MVP"],
    ["Identificación","nombre_equipo","Texto","Sí","FK normativa","Nombre normalizado del activo.","Coincide con Tablas 8 y 9","MVP"],
    ["Identificación","marca","Texto","No","—","Marca comercial del fabricante.","Texto libre","MVP"],
    ["Identificación","modelo","Texto","No","—","Modelo comercial del activo.","Texto libre","MVP"],
    ["Identificación","numero_serie","Texto","Sí","Única","Individualiza la unidad física y genera QR UGEM-CODIGO.","N° único por unidad","MVP"],
    ["Clasificación y Norma","categoria","Lista","Sí","—","Clasifica herramienta o equipamiento UGEM.","Manual / Básico / Especializado / Ofimática / Otro","MVP"],
    ["Clasificación y Norma","requiere_calibracion","Booleano","Sí","—","Determina si aplica metrología.","Sí / No","MVP"],
    ["Clasificación y Norma","estado_equipo","Lista","Sí","—","Estado operativo de la unidad.","Operativo / En Calibración / Fuera de Servicio / Dado de Baja","MVP"],
    ["Metrología","frecuencia_calibracion_meses","Entero","Condicional","—","Meses entre calibraciones.","≥ 1; obligatorio si requiere calibración","MVP"],
    ["Metrología","fecha_ultima_calibracion","Fecha ISO","Condicional","—","Última verificación registrada.","AAAA-MM-DD","MVP"],
    ["Metrología","fecha_proxima_calibracion","Fecha ISO","Calculado","—","Última calibración más frecuencia.","Calculado automáticamente","MVP"],
    ["Metrología","estado_calibracion","Lista","Calculado","—","Estado de vigencia.","Vigente / Por Vencer / Vencida / No Aplica","MVP"],
    ["Metrología","laboratorio_calibracion_id","UUID / Texto","Condicional","FK","Proveedor o laboratorio autorizado.","Proveedor con ofrece_calibracion","MVP"],
    ["Inventario y Vida Útil","cantidad","Entero","Sí","—","Cantidad física representada por el registro.","Siempre 1","MVP"],
    ["Inventario y Vida Útil","costo_unitario","Decimal Bs","No","—","Costo unitario de adquisición.","Número ≥ 0","MVP"],
    ["Inventario y Vida Útil","ubicacion","Texto","No","—","Ubicación física actual.","Texto libre","MVP"],
    ["Inventario y Vida Útil","fecha_adquisicion","Fecha ISO","No","—","Fecha de incorporación.","AAAA-MM-DD","MVP"],
    ["Inventario y Vida Útil","vida_util_anios","Entero","No","—","Vida útil estimada.","Número entero ≥ 1","MVP"],
    ["Inventario y Vida Útil","fecha_proxima_renovacion","Fecha ISO","Calculado","—","Adquisición más vida útil.","Calculado automáticamente","MVP"],
    ["Inventario y Vida Útil","desgaste_pct","Porcentaje","No","—","Desgaste acumulado editable.","0 a 100","MVP"],
    ["Resguardo y Custodia","modalidad_resguardo","Lista","No","—","Asignación o modalidad de préstamo.","Sin asignar / fijo / interno / externo / entrante","MVP"],
    ["Resguardo y Custodia","responsable_resguardo","Texto","Condicional","—","Persona o institución responsable.","Obligatorio si hay resguardo","MVP"],
    ["Resguardo y Custodia","observaciones","Texto largo","No","—","Notas operativas adicionales.","Máximo 500 caracteres","MVP"]
  ];

  var CAL_DICTIONARY = [
    ["Calibraciones (inmutable)","id_calibracion","UUID","Sí","PK","Identificador único de la calibración.","UUID generado automáticamente","MVP"],
    ["Calibraciones (inmutable)","id_herramienta","UUID","Sí","FK","Herramienta calibrada.","Tabla herramienta","MVP"],
    ["Calibraciones (inmutable)","id_laboratorio","UUID","Sí","FK","Laboratorio acreditado ejecutor.","Proveedor con ofrece_calibracion = true","MVP"],
    ["Calibraciones (inmutable)","nombre_tecnico_responsable","Texto","Sí","—","Técnico responsable del proceso metrológico.","Texto libre","MVP"],
    ["Calibraciones (inmutable)","numero_certificado","Texto","Sí","—","Número oficial del certificado emitido.","Ej.: CERT-IBM-2026-101","MVP"],
    ["Calibraciones (inmutable)","fecha_emision","Fecha ISO","Sí","—","Fecha de emisión del certificado.","YYYY-MM-DD (mostrada DD/MM/YYYY)","MVP"],
    ["Calibraciones (inmutable)","fecha_vencimiento","Fecha ISO","Sí","—","Fecha de vencimiento del certificado.","YYYY-MM-DD (> fecha_emision)","MVP"],
    ["Calibraciones (inmutable)","certificado_url","Texto","No","—","Ruta relativa del certificado sin barra inicial.","uploads/HERRAMIENTAS/.../CALIBRACION/...","MVP"],
    ["Calibraciones (inmutable)","resultado","Lista","Sí","—","Dictamen final de la calibración.","Aprobado / Rechazado / Con_observaciones","MVP"],
    ["Calibraciones (inmutable)","observaciones","Texto largo","No","—","Notas, hallazgos o referencia de ajuste.","Texto libre","MVP"],
    ["Calibraciones (inmutable)","norma_aplicada","Texto","No","—","Norma metrológica de referencia.","Ej.: ISO/IEC 17025 / IEC 60601-1","MVP"],
    ["Calibraciones (inmutable)","incertidumbre_medicion","Texto","No","—","Incertidumbre expandida reportada.","Ej.: ±0.05 % (k=2)","MVP"],
    ["Calibraciones (inmutable)","puntos_calibrados","Texto","No","—","Puntos o rango de prueba calibrado.","Texto libre","MVP"],
    ["Calibraciones (inmutable)","costo_calibracion_bs","Decimal","No","—","Costo del servicio de calibración.","Número ≥ 0","MVP"],
    ["Calibraciones (inmutable)","moneda","Lista","No","—","Moneda del costo de calibración.","BOB / USD","MVP"],
    ["Calibraciones (inmutable)","creado_en","Timestamp","Sí","—","Fecha y hora de registro (inmutable).","Automático ISO 8601","MVP"],
    ["Calibraciones (inmutable)","creado_por","UUID","Sí","FK","Usuario que registró la calibración.","Tabla usuario","MVP"]
  ];

  var TOOL_DICT_GROUPS = [
    ["todos","Todos",41],["identificacion","Identificación",6],
    ["clasificacion","Clasificación y Norma",3],["metrologia","Metrología",5],
    ["inventario","Inventario y Vida Útil",7],["resguardo","Resguardo y Custodia",3],
    ["calibracion","Calibraciones (inmutable)",17]
  ];
  var TOOL_FORM_COUNTS = { identificacion:6, clasificacion:3, metrologia:5, inventario:7, resguardo:3 };
  var toolDictGroup = "todos";
  var toolDictQuery = "";

  function isDeveloperMode() {
    if (window.CMMS_SHELL && typeof window.CMMS_SHELL.isDeveloperRole === "function") {
      return window.CMMS_SHELL.isDeveloperRole();
    }
    var keys = ["cmms_biomedico_cuenta","cmms_biomedico_rol","cmms_biomedico_modo","cmms_biomedico_role"];
    var hasExplicit = false;
    for (var i = 0; i < keys.length; i++) {
      try {
        var raw = localStorage.getItem(keys[i]);
        if (raw !== null && String(raw).trim() !== "") {
          hasExplicit = true;
          var value = String(raw).toLowerCase();
          if (/desarrollador|developer/.test(value)) return true;
        }
      } catch (e) {}
    }
    return !hasExplicit;
  }

  function renderToolDictionary() {
    var host = document.getElementById("toolDictionaryView");
    if (!host) return;
    var groupMap = {
      identificacion:"Identificación",
      clasificacion:"Clasificación y Norma", metrologia:"Metrología",
      inventario:"Inventario y Vida Útil", resguardo:"Resguardo y Custodia",
      calibracion:"Calibraciones (inmutable)"
    };
    var allDictFields = TOOL_DICTIONARY.concat(CAL_DICTIONARY);
    var chips = TOOL_DICT_GROUPS.map(function (group) {
      return '<button type="button" class="gchip' + (toolDictGroup === group[0] ? " active" : "") +
        '" data-tool-dict-group="' + group[0] + '">' + esc(group[1]) + " · " + group[2] + "</button>";
    }).join("");
    var selectedGroups = toolDictGroup === "todos" ? null : [groupMap[toolDictGroup]];
    var sections = (selectedGroups || ["Identificación","Clasificación y Norma","Metrología","Inventario y Vida Útil","Resguardo y Custodia","Calibraciones (inmutable)"]).map(function (groupName) {
      var fields = allDictFields.filter(function (field) {
        if (field[0] !== groupName) return false;
        return !toolDictQuery || normalizeHeader(field.join(" ")).indexOf(toolDictQuery) >= 0;
      });
      if (!fields.length) return "";
      var rows = fields.map(function (field) {
        return "<tr><td><code>" + esc(field[1]) + "</code></td><td>" + esc(field[2]) + "</td><td>" + esc(field[3]) +
          "</td><td>" + esc(field[4]) + "</td><td>" + esc(field[5]) + "</td><td>" + esc(field[6]) +
          "</td><td><span class=\"mini-badge mvp\">" + esc(field[7]) + "</span></td></tr>";
      }).join("");
      return '<div class="dict-group"><div class="dict-group-head"><div><h3>' + esc(groupName) + '</h3></div><span class="count">' + fields.length + " campos</span></div>" +
        '<div class="dict-table-wrap"><table class="dict-table"><thead><tr><th>Campo</th><th>Tipo</th><th>Obligatorio</th><th>Clave</th><th>Descripción</th><th>Valores / regla</th><th>Fase</th></tr></thead><tbody>' + rows + "</tbody></table></div></div>";
    }).join("");
    var developer = "";
    if (isDeveloperMode()) {
      developer =
        '<details class="dev-panel" data-tool-developer>' +
          '<summary><span class="dev-summary-left"><span class="ic material-symbols-rounded" aria-hidden="true">code</span>Modo Desarrollador · Panel Técnico de Herramientas</span><span class="ic material-symbols-rounded dev-chevron" aria-hidden="true">expand_more</span></summary>' +
          '<div class="dev-panel-body"><div class="users-card-grid three">' +
            '<article class="users-info-card"><h3>Bitácora local del módulo</h3><p>Cambios propios de Herramientas, calibraciones, resguardos e importaciones quedan en localStorage y se pueden auditar desde este panel.</p></article>' +
            '<article class="users-info-card"><h3>Lógica técnica y relaciones</h3><p>Herramientas lee proveedores/laboratorios y usuarios UGEM; alimenta el Anexo 1 y puede vincularse a Órdenes de Trabajo. Los cálculos se persisten en la clave <code>cmms_biomedico_herramientas_v1</code>.</p></article>' +
            '<article class="users-info-card"><h3>Notas de cambio a futuro</h3><p>API backend, certificados criptográficos, sincronización de resguardos y permisos por rol institucional.</p></article>' +
          '</div></div></details>';
    }
    host.innerHTML =
      '<article class="card users-section-card"><div class="users-section-head"><span class="users-info-label">Ficha Técnica del Módulo</span><h2>Gestión de Herramientas</h2></div>' +
      '<div class="users-card-grid three"><article class="users-info-card"><h3>Propósito normativo</h3><p>Inventario trazable para RM 0129/2026, Tablas 8 y 9.</p></article>' +
      '<article class="users-info-card"><h3>Alcance</h3><p>Una unidad física por registro, con código interno y número de serie único.</p></article>' +
      '<article class="users-info-card"><h3>Reglas de cálculo</h3><p>Próxima calibración = última + frecuencia; renovación = adquisición + vida útil.</p></article></div></article>' +
      '<article class="card users-section-card" style="margin-top:14px"><div class="users-section-head"><span class="users-info-label">Esquema de datos · 24 campos Herramienta + 17 campos Calibración</span><h2>Diccionario de Datos de Herramientas</h2></div>' +
      '<div class="dict-toolbar"><div class="search"><span class="ic material-symbols-rounded" aria-hidden="true">search</span><input class="input" id="toolDictSearch" type="search" placeholder="Buscar campo, descripción o regla..." value="' + esc(toolDictQuery) + '"></div></div>' +
      '<div class="group-chips" id="toolDictChips">' + chips + "</div><div id=\"toolDictGroups\">" + (sections || '<div class="card"><p>Sin resultados.</p></div>') + "</div></article>" + developer;
    document.getElementById("toolDictChips").addEventListener("click", function (event) {
      var button = event.target.closest("[data-tool-dict-group]");
      if (!button) return;
      toolDictGroup = button.getAttribute("data-tool-dict-group");
      renderToolDictionary();
    });
    document.getElementById("toolDictSearch").addEventListener("input", function (event) {
      toolDictQuery = normalizeHeader(event.target.value);
      renderToolDictionary();
      var search = document.getElementById("toolDictSearch");
      if (search) { search.focus(); search.setSelectionRange(search.value.length, search.value.length); }
    });
  }

  function renderLoanHistory() {
    var host = document.getElementById("toolLoanHistoryView");
    if (!host) return;
    var entries = [];
    var todayMs = midnightLocal(today());
    var overdueCount = 0;
    tools.forEach(function (tool) {
      (tool.historial_prestamos || []).forEach(function (entry) {
        entries.push({ tool:tool, entry:entry });
      });
    });
    entries.sort(function (a, b) {
      return String(b.entry.fecha || "").localeCompare(String(a.entry.fecha || ""));
    });
    var rows = entries.length ? entries.map(function (row) {
      var entry = row.entry;
      var expected = entry.fecha_devolucion_esperada || entry.plazo || entry.fecha_retorno || row.tool.fecha_retorno || "";
      var real = entry.fecha_devolucion_real || (entry.stage === "Retorno / Devolución" ? entry.fecha : "");
      var expectedMs = midnightLocal(expected);
      var realMs = midnightLocal(real);
      var statusBadge = "";
      var overdue = false;
      var rowLateClass = "";
      if (realMs != null && expectedMs != null && realMs > expectedMs) {
        statusBadge = '<span class="badge b-warn"><i></i>Devuelto con retraso</span>';
      } else if (!real && expectedMs != null && todayMs != null && todayMs > expectedMs && entry.stage !== "Retorno / Devolución") {
        var delayDays = Math.floor((todayMs - expectedMs) / 86400000);
        overdueCount += 1;
        overdue = true;
        rowLateClass = " loan-row-overdue";
        statusBadge = '<span class="badge b-danger"><i></i>Vencido · +' + delayDays + 'd</span>';
      } else if (real) {
        statusBadge = '<span class="badge b-ok"><i></i>Devuelto a tiempo</span>';
      } else {
        statusBadge = '<span class="badge b-blue"><i></i>En curso</span>';
      }
      var exit = entry.salida || "No registrado";
      var returned = entry.retorno || "Pendiente";
      var worsened = entry.retorno && stateRank(entry.retorno) > stateRank(entry.salida);
      var evidence = (entry.evidence || []).join("<br>");
      var note = entry.nota ? esc(entry.nota) : "Sin nota operativa";
      return '<tr class="' + (worsened ? "loan-row-worsened" : "") + rowLateClass + '">' +
        "<td>" + esc(entry.fecha || "") + '<div class="cell-muted">Plazo: ' + esc(fmtDateDMY(expected) || "Sin plazo") + "</div>" + statusBadge + "</td>" +
        "<td><b>" + esc(row.tool.nombre_equipo) + '</b><div class="cell-muted">' + esc(row.tool.codigo_interno) + " · " + esc(row.tool.numero_serie || "Sin serie") + "</div></td>" +
        "<td>" + esc(entry.origin || "Taller UGEM") + " → " + esc(entry.destination || "Sin destino") + "</td>" +
        "<td>" + esc(exit) + " → " + esc(returned) + (worsened ? '<div class="loan-alert"><span class="ic material-symbols-rounded">warning</span>Empeoró al retorno</div>' : "") + "</td>" +
        "<td>" + note + (evidence ? '<div class="cell-muted">' + esc(evidence.replace(/<br>/g, " · ")) + "</div>" : "") + "</td></tr>";
    }).join("") : '<tr><td colspan="5"><div class="empty"><span class="ic material-symbols-rounded">swap_horiz</span><h3>Sin movimientos registrados</h3><p>Las entradas de resguardo y préstamo aparecerán aquí.</p></div></td></tr>';
    host.innerHTML =
      '<div class="dict-toolbar">' +
        '<div><h2 class="modal-title">Historial de Préstamos</h2><p class="panel-intro">Seguimiento de devoluciones y retrasos.</p></div>' +
        '<span class="badge ' + (overdueCount ? "b-danger" : "b-ok") + '">' +
          '<i></i>' + overdueCount + ' préstamo' + (overdueCount === 1 ? "" : "s") + ' vencido' + (overdueCount === 1 ? "" : "s") +
        '</span>' +
      '</div>' +
      '<div class="card ugem-equipment-card"><div class="table-wrap"><table class="data loan-history-table"><thead><tr>' +
      "<th>Fecha / Plazo</th><th>Herramienta</th><th>Origen → Destino</th><th>Estado Salida → Retorno</th><th>Nota y Evidencia</th></tr></thead><tbody>" +
      rows + "</tbody></table></div></div>";
  }

  function filteredCalibrations() {
    var q = normalizeHeader(calFilters.q);
    return calibrations.filter(function (c) {
      if (calFilters.toolId && c.id_herramienta !== calFilters.toolId) return false;
      if (calFilters.labId && c.id_laboratorio !== calFilters.labId) return false;
      if (calFilters.resultado && c.resultado !== calFilters.resultado) return false;
      if (calFilters.desde && c.fecha_vencimiento < calFilters.desde) return false;
      if (calFilters.hasta && c.fecha_vencimiento > calFilters.hasta) return false;
      if (q) {
        var tool = findTool(c.id_herramienta);
        var hay = normalizeHeader([
          c.numero_certificado, c.nombre_tecnico_responsable, c.norma_aplicada, c.observaciones,
          tool ? tool.codigo_interno + " " + tool.nombre_equipo : "", labName(c.id_laboratorio)
        ].join(" "));
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    }).sort(function (a, b) {
      // Próximas a vencer primero
      return String(a.fecha_vencimiento || "9999-12-31").localeCompare(String(b.fecha_vencimiento || "9999-12-31"));
    });
  }

  function calResultBadge(resultado) {
    if (resultado === "Aprobado") return '<span class="badge b-ok"><i></i>Aprobado</span>';
    if (resultado === "Rechazado") return '<span class="badge b-danger"><i></i>Rechazado</span>';
    return '<span class="badge b-warn"><i></i>Con observaciones</span>';
  }

  function openCalibrationDetail(calId) {
    var cal = calibrations.find(function (c) { return c.id_calibracion === calId; });
    if (!cal) return;
    ensureOverlays();
    var tool = findTool(cal.id_herramienta);
    document.getElementById("toolDetailTitle").textContent = "Certificado " + (cal.numero_certificado || "");
    document.getElementById("toolDetailSub").textContent = (tool ? tool.codigo_interno + " · " + tool.nombre_equipo : "Herramienta") + " · Inmutable";
    document.getElementById("toolDetailBadges").innerHTML =
      calResultBadge(cal.resultado) +
      '<span class="badge ' + calibrationBadgeClass(calEstadoByExpiry(cal.fecha_vencimiento)) + '">' + esc(calEstadoByExpiry(cal.fecha_vencimiento)) + '</span>';
    document.getElementById("toolDetailBody").innerHTML =
      '<section class="detail-group"><h4>Identificación (Inmutable)</h4><dl>' +
        detailRow("ID calibración", cal.id_calibracion) +
        detailRow("Herramienta", tool ? tool.codigo_interno + " · " + tool.nombre_equipo : cal.id_herramienta) +
        detailRow("Laboratorio", labName(cal.id_laboratorio)) +
        detailRow("Técnico responsable", cal.nombre_tecnico_responsable) +
        detailRow("N° de certificado", cal.numero_certificado) +
        detailRow("Resultado", cal.resultado) +
      '</dl></section>' +
      '<section class="detail-group"><h4>Vigencia y Trazabilidad</h4><dl>' +
        detailRow("Fecha de emisión", fmtDateDMY(cal.fecha_emision)) +
        detailRow("Fecha de vencimiento", fmtDateDMY(cal.fecha_vencimiento)) +
        detailRow("Ruta certificado", cal.certificado_url || "—") +
        detailRow("Norma aplicada", cal.norma_aplicada) +
        detailRow("Incertidumbre", cal.incertidumbre_medicion) +
        detailRow("Puntos calibrados", cal.puntos_calibrados) +
      '</dl></section>' +
      '<section class="detail-group"><h4>Costo y Auditoría</h4><dl>' +
        detailRow("Costo calibración", (cal.moneda || "BOB") + " " + Number(cal.costo_calibracion_bs || 0).toLocaleString("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 })) +
        detailRow("Observaciones", cal.observaciones) +
        detailRow("Registrado en", fmtDateDMY(cal.creado_en)) +
        detailRow("Registrado por", cal.creado_por) +
      '</dl></section>';
    overlay("toolDetailOverlay", true);
  }

  function renderCalibrationHistoryRows() {
    var body = document.getElementById("calHistoryBody");
    var countEl = document.getElementById("calHistoryCount");
    if (!body) return;
    var rows = filteredCalibrations();
    var visible = calPager ? calPager.slice(rows) : rows;
    if (countEl) countEl.textContent = rows.length + " de " + calibrations.length + " calibraciones";
    if (!visible.length) {
      body.innerHTML = '<tr><td colspan="7"><div class="empty"><span class="ic material-symbols-rounded">verified</span><h3>Sin calibraciones registradas</h3><p>Registre una calibración desde la acción <b>Registrar calibración</b> en Inventario y Calibración.</p></div></td></tr>';
      return;
    }
    body.innerHTML = visible.map(function (c) {
      var tool = findTool(c.id_herramienta);
      var vig = calEstadoByExpiry(c.fecha_vencimiento);
      return '<tr data-cal-view="' + esc(c.id_calibracion) + '">' +
        '<td><b class="mono">' + esc(fmtDateDMY(c.fecha_vencimiento)) + '</b><div class="cell-muted">Emisión: ' + esc(fmtDateDMY(c.fecha_emision)) + '</div><span class="badge ' + calibrationBadgeClass(vig) + '">' + esc(vig) + '</span></td>' +
        '<td><b>' + esc(tool ? tool.nombre_equipo : "Herramienta") + '</b><div class="cell-muted mono">' + esc(tool ? tool.codigo_interno : c.id_herramienta) + '</div></td>' +
        '<td><div class="cell-main mono">' + esc(c.numero_certificado) + '</div><div class="cell-muted">' + esc(c.certificado_url || "Sin ruta") + '</div></td>' +
        '<td>' + esc(labName(c.id_laboratorio)) + '<div class="cell-muted">' + esc(c.nombre_tecnico_responsable) + '</div></td>' +
        '<td>' + calResultBadge(c.resultado) + '</td>' +
        '<td class="mono">' + esc(c.moneda || "BOB") + " " + Number(c.costo_calibracion_bs || 0).toLocaleString("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '</td>' +
        '<td class="td-actions"><div class="row-actions-stack"><div class="action-line">' +
          '<button class="icon-btn" type="button" data-cal-view="' + esc(c.id_calibracion) + '" title="Ver detalle (inmutable)" aria-label="Ver detalle"><span class="ic material-symbols-rounded" aria-hidden="true">visibility</span></button>' +
        '</div></div></td>' +
      '</tr>';
    }).join("");
  }

  function renderCalibrationHistory() {
    var host = document.getElementById("toolCalibrationHistoryView");
    if (!host) return;
    if (!document.getElementById("calHistoryBody")) {
      var labs = supplierList();
      var total = calibrations.length;
      var aprob = calibrations.filter(function (c) { return c.resultado === "Aprobado"; }).length;
      var venc = calibrations.filter(function (c) { return calEstadoByExpiry(c.fecha_vencimiento) === "Vencida"; }).length;
      var porVenc = calibrations.filter(function (c) { return calEstadoByExpiry(c.fecha_vencimiento) === "Por Vencer"; }).length;
      host.innerHTML =
        '<div class="stats" id="calStats">' +
          '<div class="stat"><div class="stat-top"><span>Total calibraciones</span><span class="stat-icon"><span class="ic material-symbols-rounded">verified</span></span></div><div class="stat-value">' + total + '</div><div class="stat-sub">registros inmutables</div></div>' +
          '<div class="stat"><div class="stat-top"><span>Aprobadas</span><span class="stat-icon"><span class="ic material-symbols-rounded">check_circle</span></span></div><div class="stat-value">' + aprob + '</div><div class="stat-sub">dentro de tolerancia</div></div>' +
          '<div class="stat"><div class="stat-top"><span>Por vencer (≤ 30d)</span><span class="stat-icon"><span class="ic material-symbols-rounded">schedule</span></span></div><div class="stat-value">' + porVenc + '</div><div class="stat-sub">programar recalibración</div></div>' +
          '<div class="stat"><div class="stat-top"><span>Vencidas</span><span class="stat-icon"><span class="ic material-symbols-rounded">warning</span></span></div><div class="stat-value">' + venc + '</div><div class="stat-sub">requieren atención inmediata</div></div>' +
        '</div>' +
        '<div class="rep-view-row"><div class="cell-muted" style="font-size:12.5px">Ordenadas por fecha de vencimiento (próximas a vencer primero). Registros inmutables.</div>' +
          '<div class="rep-action-buttons"><button class="btn" type="button" id="calExportBtn"><span class="ic material-symbols-rounded" aria-hidden="true">download</span>Exportar calibraciones</button></div></div>' +
        '<div class="filters">' +
          '<div class="search"><span class="ic material-symbols-rounded" aria-hidden="true">search</span><input class="input" id="calSearch" type="search" placeholder="Buscar certificado, técnico o norma…"></div>' +
          '<div class="filters-controls">' +
            '<select class="select filter-select" id="calToolFilter" aria-label="Filtrar por herramienta"><option value="">Todas las herramientas</option>' +
              tools.map(function (t) { return '<option value="' + esc(t.id_herramienta) + '">' + esc(t.codigo_interno + " · " + t.nombre_equipo) + '</option>'; }).join("") +
            '</select>' +
            '<select class="select filter-select" id="calLabFilter" aria-label="Filtrar por laboratorio"><option value="">Todos los laboratorios</option>' +
              labs.map(function (l) { return '<option value="' + esc(l.id_proveedor) + '">' + esc(l.nombre_comercial || l.razon_social || l.codigo_interno) + '</option>'; }).join("") +
            '</select>' +
            '<select class="select filter-select" id="calResultFilter" aria-label="Filtrar por resultado"><option value="">Todo resultado</option><option value="Aprobado">Aprobado</option><option value="Con_observaciones">Con observaciones</option><option value="Rechazado">Rechazado</option></select>' +
            '<input class="input" type="date" id="calFromDate" title="Vence desde" aria-label="Vence desde" style="width:140px">' +
            '<input class="input" type="date" id="calToDate" title="Vence hasta" aria-label="Vence hasta" style="width:140px">' +
            '<button class="link-btn" type="button" id="calClearFilters">Limpiar</button>' +
            '<div class="result-count" id="calHistoryCount"></div>' +
          '</div>' +
        '</div>' +
        '<div class="card"><div class="table-wrap"><table class="data"><thead><tr>' +
          '<th>Vencimiento / Emisión</th><th>Herramienta</th><th>Certificado / Ruta</th><th>Laboratorio / Técnico</th><th>Resultado</th><th>Costo</th><th class="th-actions">Acciones</th>' +
        '</tr></thead><tbody id="calHistoryBody"></tbody></table></div></div>' +
        '<div class="pagination" id="calHistoryPagination"></div>';
      calPager = window.CMMS_Pagination.create("calHistoryPagination", renderCalibrationHistoryRows);
      document.getElementById("calSearch").addEventListener("input", function (e) { calFilters.q = e.target.value; calPager.reset(); renderCalibrationHistoryRows(); });
      document.getElementById("calToolFilter").addEventListener("change", function (e) { calFilters.toolId = e.target.value; calPager.reset(); renderCalibrationHistoryRows(); });
      document.getElementById("calLabFilter").addEventListener("change", function (e) { calFilters.labId = e.target.value; calPager.reset(); renderCalibrationHistoryRows(); });
      document.getElementById("calResultFilter").addEventListener("change", function (e) { calFilters.resultado = e.target.value; calPager.reset(); renderCalibrationHistoryRows(); });
      document.getElementById("calFromDate").addEventListener("change", function (e) { calFilters.desde = e.target.value; calPager.reset(); renderCalibrationHistoryRows(); });
      document.getElementById("calToDate").addEventListener("change", function (e) { calFilters.hasta = e.target.value; calPager.reset(); renderCalibrationHistoryRows(); });
      document.getElementById("calClearFilters").addEventListener("click", function () {
        calFilters = { q: "", toolId: "", labId: "", resultado: "", desde: "", hasta: "" };
        ["calSearch", "calToolFilter", "calLabFilter", "calResultFilter", "calFromDate", "calToDate"].forEach(function (fid) {
          var el = document.getElementById(fid); if (el) el.value = "";
        });
        calPager.reset();
        renderCalibrationHistoryRows();
      });
      document.getElementById("calExportBtn").addEventListener("click", function () {
        if (typeof XLSX === "undefined") { toast("No se encontró el motor de Excel.", true); return; }
        var headers = ["id_calibracion","id_herramienta","codigo_herramienta","id_laboratorio","nombre_tecnico_responsable","numero_certificado","fecha_emision","fecha_vencimiento","certificado_url","resultado","observaciones","norma_aplicada","incertidumbre_medicion","puntos_calibrados","costo_calibracion_bs","moneda","creado_en","creado_por"];
        var rows = [headers].concat(filteredCalibrations().map(function (c) {
          var t = findTool(c.id_herramienta);
          return [c.id_calibracion,c.id_herramienta,t?t.codigo_interno:"",c.id_laboratorio,c.nombre_tecnico_responsable,c.numero_certificado,c.fecha_emision,c.fecha_vencimiento,c.certificado_url,c.resultado,c.observaciones,c.norma_aplicada,c.incertidumbre_medicion,c.puntos_calibrados,c.costo_calibracion_bs,c.moneda,c.creado_en,c.creado_por];
        }));
        var ws = XLSX.utils.aoa_to_sheet(rows);
        var wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Calibraciones");
        XLSX.writeFile(wb, "Historial_Calibraciones_" + today() + ".xlsx");
        toast("Historial de calibraciones exportado.");
      });
      document.getElementById("calHistoryBody").addEventListener("click", function (e) {
        var trigger = e.target.closest("[data-cal-view]");
        if (trigger) openCalibrationDetail(trigger.getAttribute("data-cal-view"));
      });
    } else {
      var stats = document.getElementById("calStats");
      if (stats) {
        var tot = calibrations.length;
        var ap = calibrations.filter(function (c) { return c.resultado === "Aprobado"; }).length;
        var vn = calibrations.filter(function (c) { return calEstadoByExpiry(c.fecha_vencimiento) === "Vencida"; }).length;
        var pv = calibrations.filter(function (c) { return calEstadoByExpiry(c.fecha_vencimiento) === "Por Vencer"; }).length;
        var vals = stats.querySelectorAll(".stat-value");
        if (vals.length === 4) { vals[0].textContent = tot; vals[1].textContent = ap; vals[2].textContent = pv; vals[3].textContent = vn; }
      }
    }
    renderCalibrationHistoryRows();
  }

  function onTab(event) {
    if (!event.detail || event.detail.page !== "herramientas") return;
    if (event.detail.tab === "cumplimiento") renderIndicator();
    else if (event.detail.tab === "requerimientos" && window.CMMSUGEMEquipment) window.CMMSUGEMEquipment.refresh();
    else if (event.detail.tab === "calibraciones") renderCalibrationHistory();
    else if (event.detail.tab === "prestamos") renderLoanHistory();
    else if (event.detail.tab === "diccionario") renderToolDictionary();
  }

  document.addEventListener("cmms:tab", onTab);
  document.addEventListener("cmms:requirements-updated", renderIndicator);
  document.addEventListener("DOMContentLoaded", function () {
    ensureOverlays();
    loadTools();
    loadCalibrations();
    renderHost();
    pager = window.CMMS_Pagination.create("toolsPagination", renderInventory);
    renderInventory();
    renderIndicator();
    renderCalibrationHistory();
    renderLoanHistory();
    renderToolDictionary();
    document.addEventListener("cmms:tools-updated", renderIndicator);
    window.addEventListener("storage", function (event) {
      if (event.key === "cmms_biomedico_usuarios_v1") renderIndicator();
    });
  });
})();
