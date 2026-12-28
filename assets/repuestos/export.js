/* =========================================================
   CMMS Biomédico · Repuestos
   Exportación e importación de Excel.
   Depende de SheetJS (assets/vendor/xlsx.full.min.js)
   ========================================================= */

const REP_IMPORT_REQUIRED = [
  "codigo_interno", "nombre", "categoria", "stock_actual", "stock_minimo",
  "costo_unitario", "moneda"
];

function repStampFile() {
  return nowStamp().slice(0, 10);
}
function repSafeSheetName(name) {
  return String(name).replace(/[\\\/\?\*\[\]:]/g, " ").slice(0, 31);
}
function repCellValue(field, value) {
  if (field === "equipos_compatibles") {
    if (Array.isArray(value)) return value.join(", ");
    return value == null ? "" : value;
  }
  return value == null ? "" : value;
}
function repColWidth(f) {
  if (f.campo === "descripcion") return 46;
  if (f.campo === "id_repuesto" || f.campo === "creado_por" || f.campo === "proveedor_id" || f.campo === "proveedor_alternativo_id") return 38;
  if (REP_DATES.has(f.campo)) return 15;
  return Math.min(Math.max((REP_LABELS[f.campo] || f.campo).length + 3, 14), 30);
}
function repAutoWidths(rows, min, max) {
  const widths = [];
  rows.forEach(function (row) {
    row.forEach(function (cell, i) {
      const len = String(cell == null ? "" : cell).length;
      widths[i] = Math.min(Math.max(widths[i] || min || 10, len + 2), max || 40);
    });
  });
  return widths.map(function (w) { return { wch: w }; });
}

function repBuildRepuestosSheet() {
  const repFieldsOnly = REP_FIELDS.filter(function (f) { return f.grupo !== "Movimientos"; });
  const header = repFieldsOnly.map(function (f) { return REP_LABELS[f.campo] || f.campo; });
  const rows = [header].concat(repuestos.map(function (r) {
    return repFieldsOnly.map(function (f) { return repCellValue(f.campo, r[f.campo]); });
  }));
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = repFieldsOnly.map(function (f) { return { wch: repColWidth(f) }; });
  ws["!autofilter"] = {
    ref: XLSX.utils.encode_range({ s: { c: 0, r: 0 }, e: { c: repFieldsOnly.length - 1, r: Math.max(rows.length - 1, 0) } })
  };
  return ws;
}

function repBuildDictionarySheet() {
  const rows = [["Grupo", "Campo", "Etiqueta", "Tipo", "Obligatorio", "Clave", "Descripción", "Ejemplo", "Regla", "Fase"]];
  REP_FIELDS.forEach(function (f) {
    const group = REP_GROUPS.find(function (g) { return g.id === f.grupo; });
    rows.push([
      group ? group.label : f.grupo, f.campo, REP_LABELS[f.campo] || f.campo, f.tipo,
      f.obligatorio, f.clave, f.descripcion, f.ejemplo, f.regla, f.fase
    ]);
  });
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = [{ wch: 18 }, { wch: 28 }, { wch: 30 }, { wch: 16 }, { wch: 13 }, { wch: 12 }, { wch: 52 }, { wch: 36 }, { wch: 46 }, { wch: 12 }];
  ws["!autofilter"] = { ref: "A1:J" + rows.length };
  return ws;
}

function repBuildSummarySheet() {
  const total = repuestos.length;
  const reposicion = repuestos.filter(function (r) {
    return (Number(r.stock_actual) || 0) <= (Number(r.stock_minimo) || 0);
  }).length;
  const sinStock = repuestos.filter(function (r) { return (Number(r.stock_actual) || 0) <= 0; }).length;
  const vencidos = repuestos.filter(function (r) {
    const st = repExpiryState(r);
    return st && st.days < 0;
  }).length;
  const porVencer = repuestos.filter(function (r) {
    const st = repExpiryState(r);
    return st && st.days >= 0 && st.days <= 90;
  }).length;
  const valor = repuestos.reduce(function (sum, r) {
    const n = Number(r.costo_unitario) || 0;
    const q = Number(r.stock_actual) || 0;
    return sum + n * q * (r.moneda === "USD" ? REP_FX_RATE : 1);
  }, 0);
  const rows = [
    ["CMMS Biomédico · resumen del almacén de repuestos"],
    ["Generado", fmtDateTime(nowStamp())],
    ["Versión del prototipo", "0.5"],
    [],
    ["Indicador", "Valor"],
    ["Total de repuestos", total],
    ["Requieren reposición", reposicion],
    ["Sin stock", sinStock],
    ["Vencidos", vencidos],
    ["Por vencer (90 días)", porVencer],
    ["Valor del inventario (BOB)", Math.round(valor * 100) / 100],
    ["Campos del diccionario", REP_FIELDS.length],
    ["Categorías del diccionario", REP_GROUPS.length],
    [],
    ["Nota", "La hoja Repuestos se puede editar en Excel y volver a importar desde el prototipo."],
    ["Nota", "La hoja Proveedores traduce los UUID de proveedor a nombres para facilitar la edición."]
  ];
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = [{ wch: 30 }, { wch: 78 }];
  return ws;
}

function repAlertSuggestion(record) {
  const stock = repStockState(record);
  const exp = repExpiryState(record);
  const out = [];
  if (stock.id === "sin") out.push("Compra urgente: sin stock");
  else if (stock.id === "critico" || stock.id === "bajo") out.push("Reponer según punto de reorden");
  else if (stock.id === "exceso") out.push("Revisar consumo: no reponer todavía");
  if (exp && exp.id === "vencido") out.push("Retirar del inventario por vencimiento");
  else if (exp && exp.id === "porvencer") out.push("Priorizar uso antes del vencimiento");
  if (!out.length) out.push("Sin acción inmediata");
  return out.join(" · ");
}

function repBuildAlertSheet() {
  const rows = [["Código", "Repuesto", "Categoría", "Stock actual", "Stock mínimo", "Estado de stock", "Vencimiento", "Proveedor principal", "Acción sugerida"]];
  const list = repuestos.slice().sort(function (a, b) {
    const order = { sin: 0, critico: 1, bajo: 2, exceso: 3, normal: 4 };
    return (order[repStockState(a).id] || 9) - (order[repStockState(b).id] || 9);
  });
  list.forEach(function (r) {
    const st = repStockState(r);
    const exp = repExpiryState(r);
    const alert = st.id !== "normal" || (exp && (exp.id === "vencido" || exp.id === "porvencer"));
    if (!alert) return;
    rows.push([
      r.codigo_interno, r.nombre, r.categoria, Number(r.stock_actual) || 0, Number(r.stock_minimo) || 0,
      st.label, r.fecha_vencimiento || "", repSupplierName(r.proveedor_id), repAlertSuggestion(r)
    ]);
  });
  if (rows.length === 1) rows.push(["—", "Sin alertas de stock o vencimiento", "", "", "", "", "", "", ""]);
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = [{ wch: 18 }, { wch: 40 }, { wch: 24 }, { wch: 13 }, { wch: 13 }, { wch: 16 }, { wch: 15 }, { wch: 30 }, { wch: 48 }];
  ws["!autofilter"] = { ref: "A1:I" + rows.length };
  return ws;
}

function repBuildMovementsSheet() {
  const rows = [["id_movimiento", "id_repuesto", "tipo_movimiento", "cantidad", "stock_anterior", "stock_posterior", "id_orden_trabajo", "id_equipo", "id_usuario", "id_proveedor", "numero_documento", "lote_repuesto", "fecha_movimiento", "observacion"]];
  movimientos.slice().sort(function (a, b) {
    return String(b.fecha_movimiento || b.at || "").localeCompare(String(a.fecha_movimiento || a.at || ""));
  }).forEach(function (m) {
    rows.push([
      m.id_movimiento || m.id || "",
      m.id_repuesto || m.repuesto_id || "",
      m.tipo_movimiento || m.tipo || "",
      m.cantidad,
      m.stock_anterior != null ? m.stock_anterior : (m.stock_antes || 0),
      m.stock_posterior != null ? m.stock_posterior : (m.stock_despues || 0),
      m.id_orden_trabajo || "",
      m.id_equipo || "",
      m.id_usuario || m.by || "",
      m.id_proveedor || "",
      m.numero_documento || "",
      m.lote_repuesto || "",
      m.fecha_movimiento || m.at || "",
      m.observacion || m.motivo || ""
    ]);
  });
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = [{ wch: 36 }, { wch: 36 }, { wch: 16 }, { wch: 10 }, { wch: 14 }, { wch: 14 }, { wch: 16 }, { wch: 16 }, { wch: 36 }, { wch: 36 }, { wch: 18 }, { wch: 16 }, { wch: 20 }, { wch: 46 }];
  ws["!autofilter"] = { ref: "A1:N" + rows.length };
  return ws;
}

function repBuildSuppliersSheet() {
  const rows = [["ID de proveedor", "Nombre", "Contacto", "Teléfono", "País"]];
  REP_SUPPLIERS.forEach(function (s) {
    rows.push([s.id, s.nombre, s.contacto, s.telefono, s.pais]);
  });
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = [{ wch: 40 }, { wch: 38 }, { wch: 22 }, { wch: 20 }, { wch: 12 }];
  return ws;
}

function repExportWorkbook() {
  if (typeof XLSX === "undefined") { repToast("No se encontró el motor de Excel"); return; }
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, repBuildRepuestosSheet(), repSafeSheetName("Repuestos"));
  XLSX.utils.book_append_sheet(wb, repBuildDictionarySheet(), repSafeSheetName("Diccionario"));
  XLSX.utils.book_append_sheet(wb, repBuildSummarySheet(), repSafeSheetName("Resumen"));
  XLSX.utils.book_append_sheet(wb, repBuildAlertSheet(), repSafeSheetName("Alertas"));
  XLSX.utils.book_append_sheet(wb, repBuildMovementsSheet(), repSafeSheetName("Movimientos"));
  XLSX.utils.book_append_sheet(wb, repBuildSuppliersSheet(), repSafeSheetName("Proveedores"));
  const name = "CMMS_Biomedico_Repuestos_" + repStampFile() + ".xlsx";
  XLSX.writeFile(wb, name);
  repToast("Excel descargado: " + name);
}

function repExportMovements() {
  if (typeof XLSX === "undefined") { repToast("No se encontró el motor de Excel"); return; }
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, repBuildMovementsSheet(), repSafeSheetName("Movimientos"));
  XLSX.utils.book_append_sheet(wb, repBuildSuppliersSheet(), repSafeSheetName("Proveedores"));
  const name = "Movimientos_Repuestos_" + repStampFile() + ".xlsx";
  XLSX.writeFile(wb, name);
  repToast("Movimientos descargados: " + name);
}

function repExportCsvTemplate() {
  const headers = REP_FIELDS.map(function (f) { return REP_LABELS[f.campo] || f.campo; });
  const rows = repuestos.length ? repuestos.map(function (r) {
    return REP_FIELDS.map(function (f) { return repCellValue(f.campo, r[f.campo]); });
  }) : [REP_FIELDS.map(function (f) { return f.ejemplo || ""; })];
  const csvRows = [headers].concat(rows).map(function (row) {
    return row.map(function (value) {
      const text = String(value == null ? "" : value);
      return /[",;\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
    }).join(",");
  });
  const blob = new Blob(["\ufeff" + csvRows.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "CMMS_Biomedico_Repuestos_Demo_" + repStampFile() + ".csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  repToast("Plantilla CSV descargada con el dataset demo.");
}

/* ---------- Importación ---------- */
function repNormKey(value) {
  return String(value == null ? "" : value)
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}
function repHeaderMap() {
  const map = {};
  REP_FIELDS.forEach(function (f) {
    map[repNormKey(f.campo)] = f.campo;
    map[repNormKey(REP_LABELS[f.campo] || f.campo)] = f.campo;
  });
  return map;
}
function repResolveSupplier(value) {
  const s = String(value == null ? "" : value).trim();
  if (!s) return "";
  if (REP_SUPPLIERS.some(function (x) { return x.id === s; })) return s;
  const byName = REP_SUPPLIERS.find(function (x) { return repNormKey(x.nombre) === repNormKey(s); });
  return byName ? byName.id : s;
}
function repParseImportValue(field, raw) {
  if (raw instanceof Date) {
    const iso = raw.toISOString();
    return REP_DATES.has(field) ? iso.slice(0, 10) : iso.slice(0, 19);
  }
  let s = String(raw == null ? "" : raw).trim();
  if (!s) return "";
  if (field === "equipos_compatibles") {
    if (s.charAt(0) === "[") {
      try {
        const arr = JSON.parse(s);
        if (Array.isArray(arr)) return arr.map(String).join(", ");
      } catch (e) { /* texto libre */ }
    }
    return s;
  }
  if (REP_NUMBERS.has(field)) {
    const n = Number(s.replace(/\s/g, "").replace(",", "."));
    return Number.isFinite(n) ? n : s;
  }
  if (REP_DATES.has(field)) {
    const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (m) return m[3] + "-" + String(m[2]).padStart(2, "0") + "-" + String(m[1]).padStart(2, "0");
    return s.slice(0, 10);
  }
  return s;
}
function repBlankRecord() {
  const r = {};
  REP_FIELDS.forEach(function (f) { r[f.campo] = ""; });
  return r;
}

function repImportWorkbook(buffer, fileName) {
  const isCsv = /\.csv$/i.test(String(fileName || ""));
  const wb = isCsv
    ? XLSX.read(new TextDecoder("utf-8").decode(new Uint8Array(buffer)), { type: "string", cellDates: true })
    : XLSX.read(buffer, { type: "array", cellDates: true });
  if (!wb.SheetNames.length) { repToast("El archivo no tiene hojas"); return; }
  const sheetName = wb.SheetNames.find(function (n) { return /repuesto/i.test(n); }) || wb.SheetNames[0];
  const ws = wb.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(ws, { defval: "", raw: true });
  if (!rows.length) { repToast("La hoja «" + sheetName + "» está vacía"); return; }

  const map = repHeaderMap();
  const now = nowStamp();
  const plan = { news: [], updates: [], skipped: [], recognized: false };
  const seenCodes = {};

  rows.forEach(function (row, i) {
    const mapped = {};
    Object.keys(row).forEach(function (key) {
      const field = map[repNormKey(key)];
      if (!field) return;
      plan.recognized = true;
      mapped[field] = repParseImportValue(field, row[key]);
    });
    if (!plan.recognized) return;

    const code = String(mapped.codigo_interno || "").trim();
    const name = String(mapped.nombre || "").trim();
    if (!code && !name) return;

    const existing =
      (mapped.id_repuesto && repuestos.find(function (r) { return r.id_repuesto === mapped.id_repuesto; })) ||
      (code && repuestos.find(function (r) { return String(r.codigo_interno || "").trim().toLowerCase() === code.toLowerCase(); }));

    const record = existing ? Object.assign({}, existing, mapped) : Object.assign(repBlankRecord(), mapped);

    record.proveedor_id = repResolveSupplier(record.proveedor_id);
    record.proveedor_alternativo_id = repResolveSupplier(record.proveedor_alternativo_id);
    if (!record.moneda) record.moneda = "BOB";
    if (!existing) {
      record.id_repuesto = record.id_repuesto || uuid();
      record.creado_en = record.creado_en || now;
      record.creado_por = record.creado_por || REP_ADMIN_ID;
    }
    record.actualizado_en = now;

    const missing = REP_IMPORT_REQUIRED.filter(function (f) {
      const v = record[f];
      return v === "" || v == null;
    });
    if (missing.length) {
      plan.skipped.push("Fila " + (i + 2) + ": faltan " + missing.map(function (f) { return REP_LABELS[f] || f; }).slice(0, 3).join(", "));
      return;
    }
    if (Number(record.stock_actual) < 0 || Number(record.stock_minimo) <= 0) {
      plan.skipped.push("Fila " + (i + 2) + ": stock inválido (actual ≥ 0 y mínimo > 0)");
      return;
    }
    if (record.stock_maximo !== "" && Number(record.stock_maximo) <= Number(record.stock_minimo)) {
      plan.skipped.push("Fila " + (i + 2) + ": stock máximo debe ser mayor que el mínimo");
      return;
    }

    const codeKey = String(record.codigo_interno).trim().toLowerCase();
    const conflict = repuestos.find(function (r) {
      return r.id_repuesto !== record.id_repuesto &&
        String(r.codigo_interno || "").trim().toLowerCase() === codeKey;
    });
    if (conflict) {
      plan.skipped.push("Fila " + (i + 2) + ": el código " + record.codigo_interno + " ya pertenece a otro repuesto");
      return;
    }
    if (seenCodes[codeKey]) {
      plan.skipped.push("Fila " + (i + 2) + ": código " + record.codigo_interno + " repetido en el archivo");
      return;
    }
    seenCodes[codeKey] = true;

    if (existing) {
      const index = repuestos.findIndex(function (r) { return r.id_repuesto === existing.id_repuesto; });
      plan.updates.push({ index: index, record: record, prev: existing });
    } else {
      plan.news.push(record);
    }
  });

  if (!plan.recognized) {
    repToast("No se reconocen las columnas. Usa una exportación del prototipo.");
    return;
  }
  if (!plan.news.length && !plan.updates.length) {
    repToast("No hay filas válidas para importar");
    return;
  }

  const skippedHtml = plan.skipped.length
    ? "<p style='margin-top:10px'><b>" + plan.skipped.length + " filas omitidas.</b> " +
      esc(plan.skipped.slice(0, 4).join(" · ")) +
      (plan.skipped.length > 4 ? " …" : "") + "</p>"
    : "";

  repAskConfirm({
    title: "Importar repuestos",
    message: "Archivo <strong>" + esc(fileName) + "</strong> · hoja <strong>" + esc(sheetName) + "</strong>.<br>" +
      "<strong>" + plan.news.length + "</strong> repuestos nuevos y <strong>" + plan.updates.length + "</strong> actualizados." +
      skippedHtml +
      "<p style='margin-top:10px'>Los registros existentes se identifican por ID o por código interno. La importación no elimina repuestos.</p>",
    confirmLabel: "Importar " + (plan.news.length + plan.updates.length) + " filas",
    tone: "primary",
    onConfirm: function () {
      plan.updates.forEach(function (u) {
        if (u.index < 0) return;
        const before = Number(u.prev.stock_actual) || 0;
        const after = Number(u.record.stock_actual) || 0;
        repuestos[u.index] = u.record;
        if (before !== after) {
          repAddMovement(u.record, "Ajuste", after, before, after, "Importación desde " + fileName);
        }
      });
      plan.news.forEach(function (r) {
        const q = Number(r.stock_actual) || 0;
        if (q > 0) repAddMovement(r, "Entrada", q, 0, q, "Stock inicial importado desde " + fileName);
      });
      repuestos = plan.news.concat(repuestos);
      repSave();
      repRenderAll();
      repToast("Importación completada: " + plan.news.length + " nuevos, " + plan.updates.length + " actualizados");
    }
  });
}

function repHandleImportFile(e) {
  const input = e.target;
  const file = input.files && input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (ev) {
    try {
      repImportWorkbook(ev.target.result, file.name);
    } catch (err) {
      console.error(err);
      repToast("No se pudo leer el archivo. Verifica el formato.");
    } finally {
      input.value = "";
    }
  };
  reader.onerror = function () { repToast("No se pudo leer el archivo"); input.value = ""; };
  reader.readAsArrayBuffer(file);
}

function repInitExport() {
  const exp = document.getElementById("repExportBtn");
  if (exp) exp.addEventListener("click", repExportWorkbook);
  const imp = document.getElementById("repImportBtn");
  if (imp) imp.addEventListener("click", function () {
    document.getElementById("repImportFile").click();
  });
  const file = document.getElementById("repImportFile");
  if (file) file.addEventListener("change", repHandleImportFile);
  const mov = document.getElementById("repMovExportBtn");
  if (mov) mov.addEventListener("click", repExportMovements);
}
