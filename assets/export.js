/* =========================================================
   CMMS Biomédico · exportación e importación de datos
   Depende de SheetJS (assets/vendor/xlsx.full.min.js)
   ========================================================= */

const IMPORT_REQUIRED = [
  "codigo_interno", "nombre_equipo", "categoria", "marca", "modelo", "criticidad",
  "soporte_vital", "institucion", "area_servicio", "estado_operativo",
  "estado_registro", "requiere_preventivo", "requiere_calibracion"
];

function stampFile() {
  return nowStamp().slice(0, 10);
}
function safeSheetName(name) {
  return String(name).replace(/[\\\/\?\*\[\]:]/g, " ").slice(0, 31);
}
function cellValue(field, value) {
  if (BOOLS.has(field)) {
    if (value === "" || value == null) return "";
    return isTrue(value) ? "Sí" : "No";
  }
  return value == null ? "" : value;
}
function colWidth(f) {
  if (f.campo === "descripcion" || f.campo === "observaciones") return 46;
  if (/url$/.test(f.campo) || f.campo === "procedimiento_referencia") return 34;
  if (DATES.has(f.campo)) return 15;
  if (f.campo === "id_equipo" || f.campo === "creado_por" || f.campo === "proveedor_id" || f.campo === "tecnico_responsable_id") return 38;
  return Math.min(Math.max((LABELS[f.campo] || f.campo).length + 3, 14), 30);
}
function autoWidths(rows, min, max) {
  const widths = [];
  rows.forEach(function (row) {
    row.forEach(function (cell, i) {
      const len = String(cell == null ? "" : cell).length;
      widths[i] = Math.min(Math.max(widths[i] || min || 10, len + 2), max || 40);
    });
  });
  return widths.map(function (w) { return { wch: w }; });
}

function buildEquiposSheet() {
  const header = FIELDS.map(function (f) { return LABELS[f.campo] || f.campo; });
  const rows = [header].concat(equipos.map(function (e) {
    return FIELDS.map(function (f) { return cellValue(f.campo, e[f.campo]); });
  }));
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = FIELDS.map(function (f) { return { wch: colWidth(f) }; });
  ws["!autofilter"] = {
    ref: XLSX.utils.encode_range({ s: { c: 0, r: 0 }, e: { c: FIELDS.length - 1, r: Math.max(rows.length - 1, 0) } })
  };
  return ws;
}

function buildDictionarySheet() {
  const rows = [["Grupo", "Campo", "Etiqueta", "Tipo", "Obligatorio", "Clave", "Descripción", "Ejemplo", "Regla", "Fase"]];
  FIELDS.forEach(function (f) {
    const group = GROUPS.find(function (g) { return g.id === f.grupo; });
    rows.push([
      group ? group.label : f.grupo, f.campo, LABELS[f.campo] || f.campo, f.tipo,
      f.obligatorio, f.clave, f.descripcion, f.ejemplo, f.regla, f.fase
    ]);
  });
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = [{ wch: 18 }, { wch: 28 }, { wch: 28 }, { wch: 16 }, { wch: 13 }, { wch: 12 }, { wch: 48 }, { wch: 34 }, { wch: 44 }, { wch: 12 }];
  ws["!autofilter"] = { ref: "A1:J" + rows.length };
  return ws;
}

function buildSummarySheet() {
  const total = equipos.length;
  const operativos = equipos.filter(function (e) { return e.estado_operativo === "Operativo"; }).length;
  const atencion = equipos.filter(function (e) {
    return ["En mantenimiento", "En calibración", "Fuera de servicio"].indexOf(e.estado_operativo) !== -1;
  }).length;
  const vital = equipos.filter(function (e) { return isTrue(e.soporte_vital); }).length;
  const rows = [
    ["CMMS Biomédico · resumen del catálogo"],
    ["Generado", fmtDateTime(nowStamp())],
    ["Versión del prototipo", CHANGELOG && CHANGELOG[0] ? CHANGELOG[0].version : "0.3"],
    [],
    ["Indicador", "Valor"],
    ["Total de equipos", total],
    ["Equipos operativos", operativos],
    ["Requieren atención", atencion],
    ["Soporte vital", vital],
    ["Campos del diccionario", FIELDS.length],
    ["Categorías del diccionario", GROUPS.length],
    [],
    ["Nota", "La hoja Equipos se puede editar en Excel y volver a importar desde el prototipo."]
  ];
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = [{ wch: 26 }, { wch: 62 }];
  return ws;
}

function buildHistorySheet() {
  const rows = [["Fecha", "Tipo", "Acción", "Detalle"]];
  (typeof histItems !== "undefined" ? histItems : []).forEach(function (h) {
    const meta = (typeof ACTION_META !== "undefined" && ACTION_META[h.type]) || { label: h.type };
    rows.push([h.at, meta.label, h.title, h.detail || ""]);
  });
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = [{ wch: 19 }, { wch: 16 }, { wch: 52 }, { wch: 70 }];
  return ws;
}

function buildNotesSheet() {
  const rows = [["Fecha", "Tipo", "Título", "Detalle"]];
  (typeof notes !== "undefined" ? notes : []).forEach(function (n) {
    rows.push([n.at, n.tag, n.title, n.text]);
  });
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = [{ wch: 19 }, { wch: 15 }, { wch: 48 }, { wch: 80 }];
  return ws;
}

function exportWorkbook() {
  if (typeof XLSX === "undefined") { toast("No se encontró el motor de Excel"); return; }
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, buildEquiposSheet(), safeSheetName("Equipos"));
  XLSX.utils.book_append_sheet(wb, buildDictionarySheet(), safeSheetName("Diccionario"));
  XLSX.utils.book_append_sheet(wb, buildSummarySheet(), safeSheetName("Resumen"));
  XLSX.utils.book_append_sheet(wb, buildHistorySheet(), safeSheetName("Bitácora"));
  XLSX.utils.book_append_sheet(wb, buildNotesSheet(), safeSheetName("Notas"));
  const name = "CMMS_Biomedico_Equipos_" + stampFile() + ".xlsx";
  XLSX.writeFile(wb, name);
  if (typeof logAction === "function") {
    logAction("export", "Catálogo exportado a Excel", equipos.length + " equipos · archivo " + name + ".", "download");
  }
  toast("Excel descargado: " + name);
}

function exportBitacora() {
  if (typeof XLSX === "undefined") { toast("No se encontró el motor de Excel"); return; }
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, buildHistorySheet(), safeSheetName("Bitácora"));
  XLSX.utils.book_append_sheet(wb, buildNotesSheet(), safeSheetName("Notas"));
  const name = "Bitacora_CMMS_" + stampFile() + ".xlsx";
  XLSX.writeFile(wb, name);
  if (typeof logAction === "function") {
    logAction("export", "Bitácora descargada", "Archivo " + name + " con actividad y notas.", "download");
  }
  toast("Bitácora descargada: " + name);
}

/* ---------- Importación ---------- */
function normKey(value) {
  return String(value == null ? "" : value)
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function headerMap() {
  const map = {};
  FIELDS.forEach(function (f) {
    map[normKey(f.campo)] = f.campo;
    map[normKey(LABELS[f.campo] || f.campo)] = f.campo;
  });
  return map;
}

function parseImportValue(field, raw) {
  if (raw instanceof Date) {
    const iso = raw.toISOString();
    return DATES.has(field) ? iso.slice(0, 10) : iso.slice(0, 19);
  }
  let s = String(raw == null ? "" : raw).trim();
  if (!s) return "";

  const ascii = normKey(s);
  if (BOOLS.has(field)) {
    if (["si", "true", "1", "x", "yes", "verdadero"].indexOf(ascii) !== -1) return true;
    if (["no", "false", "0", "falso"].indexOf(ascii) !== -1) return false;
    return "";
  }
  if (DATES.has(field)) {
    const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (m) return m[3] + "-" + String(m[2]).padStart(2, "0") + "-" + String(m[1]).padStart(2, "0");
    return s.slice(0, 10);
  }
  if (NUMBERS.has(field)) {
    const n = Number(s.replace(/\s/g, "").replace(",", "."));
    return Number.isFinite(n) ? n : s;
  }
  return s;
}

function blankRecord() {
  const r = {};
  FIELDS.forEach(function (f) { r[f.campo] = ""; });
  return r;
}

function importWorkbook(buffer, fileName) {
  const wb = XLSX.read(buffer, { type: "array", cellDates: true });
  if (!wb.SheetNames.length) { toast("El archivo no tiene hojas"); return; }
  const sheetName = wb.SheetNames.find(function (n) { return /equipo/i.test(n); }) || wb.SheetNames[0];
  const ws = wb.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(ws, { defval: "", raw: true });
  if (!rows.length) { toast("La hoja «" + sheetName + "» está vacía"); return; }

  const map = headerMap();
  const now = nowStamp();
  const plan = { news: [], updates: [], skipped: [], recognized: false };
  const seenCodes = {};

  rows.forEach(function (row, i) {
    const mapped = {};
    Object.keys(row).forEach(function (key) {
      const field = map[normKey(key)];
      if (!field) return;
      plan.recognized = true;
      mapped[field] = parseImportValue(field, row[key]);
    });
    if (!plan.recognized) return;

    const code = String(mapped.codigo_interno || "").trim();
    const name = String(mapped.nombre_equipo || "").trim();
    if (!code && !name) return;

    const existing =
      (mapped.id_equipo && equipos.find(function (e) { return e.id_equipo === mapped.id_equipo; })) ||
      (code && equipos.find(function (e) { return String(e.codigo_interno || "").trim().toLowerCase() === code.toLowerCase(); }));

    const record = existing ? Object.assign({}, existing, mapped) : Object.assign(blankRecord(), mapped);

    if (!existing) {
      if (!record.institucion) record.institucion = "Clínica San Rafael";
      if (!record.sede) record.sede = "Sede Central";
      if (!record.estado_registro) record.estado_registro = "Activo";
      if (!record.estado_operativo) record.estado_operativo = "Operativo";
      record.id_equipo = record.id_equipo || uuid();
      record.creado_en = record.creado_en || now;
      record.creado_por = record.creado_por || ADMIN_ID;
    }
    record.actualizado_en = now;

    const missing = IMPORT_REQUIRED.filter(function (f) {
      const v = record[f];
      return v === "" || v == null;
    });
    if (missing.length) {
      plan.skipped.push("Fila " + (i + 2) + ": faltan " + missing.map(function (f) { return LABELS[f] || f; }).slice(0, 3).join(", "));
      return;
    }

    const codeKey = String(record.codigo_interno).trim().toLowerCase();
    const conflict = equipos.find(function (e) {
      return e.id_equipo !== record.id_equipo &&
        String(e.codigo_interno || "").trim().toLowerCase() === codeKey;
    });
    if (conflict) {
      plan.skipped.push("Fila " + (i + 2) + ": el código " + record.codigo_interno + " ya pertenece a otro equipo");
      return;
    }
    if (seenCodes[codeKey]) {
      plan.skipped.push("Fila " + (i + 2) + ": código " + record.codigo_interno + " repetido en el archivo");
      return;
    }
    seenCodes[codeKey] = true;

    if (existing) {
      const index = equipos.findIndex(function (e) { return e.id_equipo === existing.id_equipo; });
      plan.updates.push({ index: index, record: record });
    } else {
      plan.news.push(record);
    }
  });

  if (!plan.recognized) {
    toast("No se reconocen las columnas. Usa una exportación del prototipo.");
    return;
  }
  if (!plan.news.length && !plan.updates.length) {
    toast("No hay filas válidas para importar");
    return;
  }

  const skippedHtml = plan.skipped.length
    ? "<p style='margin-top:10px'><b>" + plan.skipped.length + " filas omitidas.</b> " +
      esc(plan.skipped.slice(0, 4).join(" · ")) +
      (plan.skipped.length > 4 ? " …" : "") + "</p>"
    : "";

  askConfirm({
    title: "Importar equipos",
    message: "Archivo <strong>" + esc(fileName) + "</strong> · hoja <strong>" + esc(sheetName) + "</strong>.<br>" +
      "<strong>" + plan.news.length + "</strong> equipos nuevos y <strong>" + plan.updates.length + "</strong> actualizados." +
      skippedHtml +
      "<p style='margin-top:10px'>Los registros existentes se identifican por ID o por código interno. La importación no elimina equipos.</p>",
    confirmLabel: "Importar " + (plan.news.length + plan.updates.length) + " filas",
    tone: "primary",
    onConfirm: function () {
      plan.updates.forEach(function (u) {
        if (u.index >= 0) equipos[u.index] = u.record;
      });
      equipos = plan.news.concat(equipos);
      saveState();
      renderAll();
      if (typeof logAction === "function") {
        logAction("import", "Equipos importados desde " + fileName,
          plan.news.length + " nuevos · " + plan.updates.length + " actualizados · " + plan.skipped.length + " omitidos.",
          "upload");
      }
      toast("Importación completada: " + plan.news.length + " nuevos, " + plan.updates.length + " actualizados");
    }
  });
}

function handleImportFile(e) {
  const input = e.target;
  const file = input.files && input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (ev) {
    try {
      importWorkbook(ev.target.result, file.name);
    } catch (err) {
      console.error(err);
      toast("No se pudo leer el archivo. Verifica el formato.");
    } finally {
      input.value = "";
    }
  };
  reader.onerror = function () { toast("No se pudo leer el archivo"); input.value = ""; };
  reader.readAsArrayBuffer(file);
}

function initExport() {
  document.getElementById("exportBtn").addEventListener("click", exportWorkbook);
  document.getElementById("importBtn").addEventListener("click", function () {
    document.getElementById("importFile").click();
  });
  document.getElementById("importFile").addEventListener("change", handleImportFile);
}
