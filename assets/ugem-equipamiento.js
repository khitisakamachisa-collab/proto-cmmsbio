(function () {
  "use strict";

  var UGEM_KEY = "cmms_biomedico_ugem_v1";
  var MODE_AUTO = "Automático (Normativo RM 0129/2026)";
  var basicItems = [
    "Multímetro", "Soldador/Cautín", "Juego de Alicates", "Pinzas de electrónica",
    "Juego de Destornilladores", "Juego de llaves combinadas", "Juego de llaves Allen",
    "Juego de llaves Torx", "Destornillador eléctrico", "Flexómetro",
    "Juego de cepillos metálicos", "Maletín de herramientas", "Quitas chavetas", "Sierra",
    "Remachadora", "Pinza amperimétrica", "Osciloscopio", "Fuente de alimentación",
    "Estación de soldar", "Amoladora", "Taladro", "Soplador eléctrico",
    "Juego de pesas patrones", "Medidor de presión positiva y negativa",
    "Termómetro de alta temperatura", "Pistola de aire", "Termohigrómetro"
  ];
  var specializedItems = [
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
  var state;
  var technicians = 1;

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function readUgem() {
    try {
      var value = JSON.parse(localStorage.getItem(UGEM_KEY) || "{}");
      return value && typeof value === "object" && !Array.isArray(value) ? value : {};
    } catch (e) {
      return {};
    }
  }

  function readTechnicians() {
    try {
      var users = JSON.parse(localStorage.getItem("cmms_biomedico_usuarios_v1") || "[]");
      if (Array.isArray(users)) {
        var active = users.filter(function (user) {
          return user && user.estado !== "Inactivo" && /técnico.*mantenimiento/i.test(String(user.rol || ""));
        }).length;
        if (active > 0) return active;
      }
    } catch (e) {}
    var configured = Number(readUgem().cantidad_tecnicos_mantenimiento);
    return Number.isInteger(configured) && configured >= 0 ? configured : 0;
  }

  function autoBasic() {
    return basicItems.map(function (_, index) { return index < 12 ? technicians : 1; });
  }

  function autoSpecialized() {
    return specializedItems.map(function (_, index) { return index < 17 ? 1 : 0; });
  }

  function normalizeCounts(values, defaults, requiredFirst) {
    return defaults.map(function (fallback, index) {
      var value = Array.isArray(values) ? Number(values[index]) : NaN;
      if (!Number.isInteger(value) || value < (requiredFirst && index === 0 ? 1 : 0)) return fallback;
      return value;
    });
  }

  function load() {
    technicians = readTechnicians();
    var saved = readUgem();
    var automaticBasic = autoBasic();
    var automaticSpecialized = autoSpecialized();
    state = {
      mode: saved.modo_equipamiento === "Manual" ? "Manual" : MODE_AUTO,
      basic: normalizeCounts(saved.equipamiento_basico, automaticBasic, false),
      specialized: normalizeCounts(saved.equipamiento_especializado, automaticSpecialized, true),
      overrides: saved.equipamiento_overrides && typeof saved.equipamiento_overrides === "object"
        ? saved.equipamiento_overrides : {}
    };
    if (state.mode !== "Manual") {
      state.basic = automaticBasic;
      state.specialized = automaticSpecialized;
      state.overrides = {};
    }
  }

  function isAutomatic() {
    return state.mode.indexOf("Automático") === 0;
  }

  function getRequirements() {
    if (!state) return null;
    return {
      mode: state.mode,
      basic: basicItems.map(function (name, index) {
        return { name: name, quantity: state.basic[index], manual: !!state.overrides["b-" + index] };
      }),
      specialized: specializedItems.map(function (name, index) {
        return { name: name, quantity: state.specialized[index], manual: !!state.overrides["s-" + index], requiredByEquipment: index < 17 };
      })
    };
  }

  function notifyRequirementsUpdated() {
    document.dispatchEvent(new CustomEvent("cmms:requirements-updated", { detail: getRequirements() }));
  }

  function calculationForBasic(index) {
    return index < 12
      ? technicians + " técnicos × 1 = " + technicians
      : "1 (uso poco frecuente)";
  }

  function renderRows(items, values, category) {
    return items.map(function (name, index) {
      var specialized = category === "specialized";
      var required = specialized && index < 17;
      var minimum = specialized && index === 0 ? 1 : 0;
      var requiredCell = specialized
        ? '<td><input class="equipment-check" type="checkbox" aria-label="Requiere según equipos existentes" ' +
          (required ? "checked" : "") + " disabled></td>"
        : "";
      var calculationCell = specialized ? "" : '<td class="equipment-rule">' + esc(calculationForBasic(index)) + "</td>";
      return "<tr><td>" + (index + 1) + "</td><td>" + esc(name) + "</td>" +
        '<td><input class="input equipment-count" type="number" min="' + minimum + '" step="1" value="' +
        values[index] + '" data-category="' + category + '" data-index="' + index + '"' +
        (isAutomatic() ? " readonly" : "") + ' aria-label="Cantidad requerida de ' + esc(name) + '"></td>' +
        requiredCell + calculationCell + "</tr>";
    }).join("");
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

  function computeAnexo1Workload() {
    var catalog = [];
    if (window.CMMSCatalogoOficial && typeof window.CMMSCatalogoOficial.getItems === "function") {
      catalog = window.CMMSCatalogoOficial.getItems();
    } else if (Array.isArray(window.CATALOGO_EQUIPOS_OFICIAL)) {
      catalog = window.CATALOGO_EQUIPOS_OFICIAL;
    }
    var byId = {};
    catalog.forEach(function (c) { byId[c.id_catalogo] = c; });

    var equiposList = [];
    try {
      var raw = JSON.parse(localStorage.getItem("cmms_biomedico_equipos_v1") || "[]");
      if (Array.isArray(raw)) equiposList = raw;
    } catch (e) {}

    var activeEquipos = equiposList.filter(function (eq) {
      return eq && eq.estado_registro !== "Inactivo" && eq.estado_operativo !== "Dado de baja";
    });

    var countsByCat = {};
    var matchedCount = 0;
    var totalMinutes = 0;
    activeEquipos.forEach(function (eq) {
      var catItem = eq.id_catalogo ? byId[eq.id_catalogo] : null;
      if (!catItem && window.CMMSCatalogoOficial && typeof window.CMMSCatalogoOficial.matchEquipment === "function") {
        catItem = window.CMMSCatalogoOficial.matchEquipment(eq);
      }
      if (!catItem) return;
      matchedCount++;
      countsByCat[catItem.id_catalogo] = (countsByCat[catItem.id_catalogo] || 0) + 1;
    });

    Object.keys(countsByCat).forEach(function (catId) {
      var item = byId[catId];
      if (!item) return;
      var qty = countsByCat[catId];
      totalMinutes += qty * Number(item.mpa_oficial || 0) * Number(item.tiempo_mp_minutos || 0);
    });

    var pmHours = totalMinutes / 60;
    var totalHours = pmHours > 0 ? pmHours / 0.35 : 0; // Proporción MP 35% (Anexo 1 hoja Reporte)
    var requiredTechs = totalHours > 0 ? Math.max(1, Math.ceil(totalHours / 1687)) : 0; // 1687 h/año por técnico
    var requiredEngineers = requiredTechs > 0 ? Math.max(1, Math.ceil(requiredTechs / 4)) : 0; // 1 Ing. por 1–4 técnicos
    var workshopM2 = requiredTechs * 10; // 10 m² por técnico en taller
    var adminM2 = (requiredTechs + requiredEngineers) * 6; // 6 m² por persona en área administrativa
    var totalInfraM2 = adminM2 + workshopM2 + 54; // 54 m² base (archivo, depósitos, lavado, reuniones, vestuarios)

    return {
      catalogLoaded: catalog.length > 0,
      catalogCount: catalog.length,
      activeEquipos: activeEquipos.length,
      matchedCount: matchedCount,
      totalMinutes: totalMinutes,
      pmHours: pmHours,
      totalHours: totalHours,
      requiredTechs: requiredTechs,
      requiredEngineers: requiredEngineers,
      workshopM2: workshopM2,
      totalInfraM2: totalInfraM2
    };
  }

  function render() {
    var host = document.getElementById("ugemEquipamientoView");
    if (!host || !state) return;
    var manual = state.mode === "Manual";
    var workload = computeAnexo1Workload();
    var workloadCard = workload.catalogLoaded
      ? '<div class="card ugem-calc-card"><h3>Cálculo Automático de Carga UGEM (Catálogo Oficial Anexo 1)</h3>' +
          '<p class="cell-muted" style="margin:0">Calculado desde <code>catalogo_equipos_oficial.js</code> (' + workload.catalogCount + ' ítems) y ' + workload.matchedCount + ' de ' + workload.activeEquipos + ' equipos activos homologados. Fórmula: Σ(cantidad × MPA × tiempo MP).</p>' +
          '<div class="ugem-calc-grid">' +
            '<div class="ugem-calc-metric"><span>Tiempo total MP anual</span><b>' + workload.totalMinutes.toLocaleString("es-BO") + ' min</b><small>' + workload.pmHours.toFixed(1) + ' h MP / ' + workload.totalHours.toFixed(1) + ' h totales (35%)</small></div>' +
            '<div class="ugem-calc-metric"><span>Técnicos requeridos</span><b>' + workload.requiredTechs + '</b><small>Base 1.687 h/año por técnico</small></div>' +
            '<div class="ugem-calc-metric"><span>Ingenieros Clínicos</span><b>' + workload.requiredEngineers + '</b><small>Relación 1 por cada 1–4 técnicos</small></div>' +
            '<div class="ugem-calc-metric"><span>Taller de mantenimiento</span><b>' + workload.workshopM2 + ' m²</b><small>Total UGEM est.: ' + workload.totalInfraM2 + ' m² (incl. 54 m² base)</small></div>' +
          '</div></div>'
      : '<div class="manual-warning" role="alert"><b>Aviso:</b> No se pudo cargar el catálogo oficial. Verifique que el archivo exista en assets/data/</div>';
    host.innerHTML =
      '<div class="ugem-equipment-head"><div><h2>Requerimientos Normativos</h2>' +
        '<p>Equipamiento UGEM · Secciones 3 y 4 del Anexo 1 · RM 0129/2026</p></div></div>' +
      workloadCard +
      '<div class="ugem-mode-bar"><div><b>Modo de cálculo</b><div class="field" style="max-width:220px;margin-top:8px"><label>Técnicos activos en Mantenimiento</label><input class="input readonly" id="techniciansConfigModal" type="number" value="' + technicians + '" readonly></div><div class="cell-muted">Dato dinámico del padrón de Usuarios; no editable manualmente.</div></div>' +
        '<div class="mode-toggle ugem-equipment-mode-toggle" role="group" aria-label="Modo de cálculo de equipamiento">' +
          '<button type="button" data-equipment-mode="auto" class="' + (!manual ? "active" : "") + '">' +
            '<span class="ic material-symbols-rounded" aria-hidden="true">lock</span>Modo Automático (Normativo RM 0129/2026)</button>' +
          '<button type="button" data-equipment-mode="manual" class="' + (manual ? "active" : "") + '">' +
            '<span class="ic material-symbols-rounded" aria-hidden="true">edit</span>Modo Manual</button></div></div>' +
      (manual ? '<div class="manual-warning" role="alert"><b>Advertencia:</b> Está modificando valores normativos. Asegúrese de justificar los cambios para auditorías.</div>' : "") +
      '<p class="ugem-equipment-note">Para los ítems especializados 2–17, se simula que el establecimiento dispone de los tipos de equipos correspondientes. No se consulta aún el inventario de equipos médicos.</p>' +
      '<div class="card ugem-equipment-card"><h3>Sección A: Equipamiento Básico</h3>' +
        '<div class="table-wrap"><table class="data ugem-equipment-table"><thead><tr><th>N°</th><th>Nombre del equipo</th><th>Cantidad requerida</th><th>Fórmula de cálculo</th></tr></thead><tbody>' +
          renderRows(basicItems, state.basic, "basic") + "</tbody></table></div></div>" +
      '<div class="card ugem-equipment-card"><h3>Sección B: Equipamiento Especializado</h3>' +
        '<div class="table-wrap"><table class="data ugem-equipment-table specialized"><thead><tr><th>N°</th><th>Nombre del equipo</th><th>Cantidad requerida</th><th>Requiere según equipos existentes</th></tr></thead><tbody>' +
          renderRows(specializedItems, state.specialized, "specialized") + "</tbody></table></div></div>" +
      '<div class="ugem-equipment-actions">' +
        '<button class="btn" type="button" id="resetUgemEquipment"><span class="ic material-symbols-rounded" aria-hidden="true">restart_alt</span>Restablecer Valores Normativos</button>' +
        '<button class="btn" type="button" id="exportUgemEquipment"><span class="ic material-symbols-rounded" aria-hidden="true">description</span>Exportar Formulario Oficial (Anexo 1 - Secciones 3 y 4)</button>' +
        '<button class="btn primary" type="button" id="saveUgemEquipment"><span class="ic material-symbols-rounded" aria-hidden="true">save</span>Guardar Cambios</button>' +
      "</div>";
    bind();
  }

  function validateCounts() {
    if (state.basic.some(function (value) { return !Number.isInteger(value) || value < 0; }) ||
        state.specialized.some(function (value, index) { return !Number.isInteger(value) || value < (index === 0 ? 1 : 0); })) {
      toast("Las cantidades deben ser enteros no negativos; el analizador de seguridad eléctrica requiere al menos 1.", true);
      return false;
    }
    return true;
  }

  function save(successMessage) {
    if (!validateCounts()) return false;
    try {
      var record = readUgem();
      record.cantidad_tecnicos_mantenimiento = technicians;
      record.equipamiento_basico = state.basic.slice();
      record.equipamiento_especializado = state.specialized.slice();
      record.equipamiento_overrides = Object.assign({}, state.overrides);
      record.modo_equipamiento = state.mode;
      localStorage.setItem(UGEM_KEY, JSON.stringify(record));
    } catch (e) {
      toast("No se pudieron guardar los requerimientos normativos.", true);
      return false;
    }
    toast(successMessage || "Requerimientos normativos guardados.");
    notifyRequirementsUpdated();
    return true;
  }

  function bind() {
    document.querySelectorAll("[data-equipment-mode]").forEach(function (button) {
      button.addEventListener("click", function () {
        state.mode = button.getAttribute("data-equipment-mode") === "manual" ? "Manual" : MODE_AUTO;
        if (isAutomatic()) {
          state.basic = autoBasic();
          state.specialized = autoSpecialized();
          state.overrides = {};
        }
        render();
        notifyRequirementsUpdated();
      });
    });
    document.querySelectorAll(".equipment-count").forEach(function (input) {
      input.addEventListener("change", function () {
        var index = Number(input.getAttribute("data-index"));
        var category = input.getAttribute("data-category");
        var minimum = category === "specialized" && index === 0 ? 1 : 0;
        var value = Number(input.value);
        if (!Number.isInteger(value) || value < minimum) {
          toast(minimum ? "El analizador de seguridad eléctrica requiere al menos 1." : "Ingrese una cantidad entera no negativa.", true);
          input.value = state[category][index];
          return;
        }
        state[category][index] = value;
        state.overrides[(category === "basic" ? "b-" : "s-") + index] = true;
        notifyRequirementsUpdated();
      });
    });
    var saveButton = document.getElementById("saveUgemEquipment");
    var resetButton = document.getElementById("resetUgemEquipment");
    var exportButton = document.getElementById("exportUgemEquipment");
    if (saveButton) saveButton.addEventListener("click", function () { save(); });
    if (resetButton) resetButton.addEventListener("click", function () {
      state.mode = MODE_AUTO;
      state.basic = autoBasic();
      state.specialized = autoSpecialized();
      state.overrides = {};
      render();
      save("Valores normativos restablecidos y guardados.");
    });
    if (exportButton) exportButton.addEventListener("click", exportForm);
  }

  function institutionName() {
    return String(readUgem().nombre_institucion || "").trim();
  }

  function exportForm() {
    if (!validateCounts()) return;
    if (typeof XLSX === "undefined") {
      toast("No se encontró el motor de Excel para generar el archivo.", true);
      return;
    }
    var institution = institutionName();
    if (!institution) {
      toast("Ingrese primero el nombre de la institución en Unidad de Gestión.", true);
      return;
    }
    var rows = [
      ["FORMULARIO DE REQUERIMIENTOS MÍNIMOS DE LA UNIDAD DE GESTIÓN DE EQUIPOS MÉDICOS"],
      ["Sección 3: Equipamiento Básico"],
      ["Nombre del equipo", "Cantidad"]
    ];
    basicItems.forEach(function (name, index) {
      rows.push([name, state.basic[index] + (state.overrides["b-" + index] ? "*" : "")]);
    });
    rows.push([], ["Sección 4: Equipamiento Especializado"], ["Nombre del equipo", "Cantidad"]);
    specializedItems.forEach(function (name, index) {
      rows.push([name, state.specialized[index] + (state.overrides["s-" + index] ? "*" : "")]);
    });
    rows.push([], ["Fecha de evaluación", new Date().toLocaleDateString("es-BO")]);
    rows.push(["Firma de Responsable", "Espacio para firma"], []);
    rows.push(["Este formulario fue generado automáticamente por el sistema CMMS-BioAI a partir de los datos configurados en la Unidad de Gestión de Equipos Médicos. Los valores normativos se basan en la RM 0129/2026 del Ministerio de Salud y Deportes de Bolivia. Si se utilizaron valores manuales, estos aparecen marcados con asterisco (*) y deben ser justificados ante auditorías."]);

    var worksheet = XLSX.utils.aoa_to_sheet(rows);
    worksheet["!cols"] = [{ wch: 72 }, { wch: 18 }];
    worksheet["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 1 } }];
    var workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Formulario final");
    var date = new Date();
    var dateText = date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" +
      String(date.getDate()).padStart(2, "0");
    var safeName = institution.replace(/[\\\/:*?"<>|]/g, " ").trim().replace(/\s+/g, "_");
    var filename = "Equipamiento_UGEM_" + safeName + "_" + dateText + ".xlsx";
    XLSX.writeFile(workbook, filename);
    toast("Formulario descargado: " + filename);
  }

  document.addEventListener("cmms:ugem-updated", function (event) {
    if (!state) return;
    var value = Number(event.detail && event.detail.cantidad_tecnicos_mantenimiento);
    if (!Number.isInteger(value) || value < 1) return;
    technicians = value;
    if (isAutomatic()) {
      state.basic = autoBasic();
      render();
      notifyRequirementsUpdated();
    }
  });
  window.addEventListener("storage", function (event) {
    if (!state) return;
    if (event.key === UGEM_KEY || event.key === "cmms_biomedico_usuarios_v1") {
      technicians = readTechnicians();
      if (isAutomatic()) {
        state.basic = autoBasic();
        render();
        notifyRequirementsUpdated();
      }
    }
  });
  document.addEventListener("DOMContentLoaded", function () {
    load();
    render();
    notifyRequirementsUpdated();
  });

  window.CMMSUGEMEquipment = {
    getRequirements: getRequirements,
    computeWorkload: computeAnexo1Workload,
    exportForm: exportForm,
    refresh: function () { render(); notifyRequirementsUpdated(); }
  };
})();
