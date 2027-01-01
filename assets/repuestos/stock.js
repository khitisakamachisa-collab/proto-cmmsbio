/* =========================================================
   CMMS Biomédico · Repuestos
   Ajuste rápido de stock con registro en el kardex.
   ========================================================= */

const REP_CUSTODY_KEY = "cmms_biomedico_repuestos_custodia_v1";
let repCustodyMovements = [];

function repLoadCustody() {
  try {
    repCustodyMovements = JSON.parse(localStorage.getItem(REP_CUSTODY_KEY) || "[]");
    if (!Array.isArray(repCustodyMovements)) repCustodyMovements = [];
  } catch (e) { repCustodyMovements = []; }
}

function repSaveCustody() {
  try { localStorage.setItem(REP_CUSTODY_KEY, JSON.stringify(repCustodyMovements)); return true; }
  catch (e) { return false; }
}

function repRenderCustody() {
  repLoadCustody();
  const body = document.getElementById("repCustodyBody");
  if (!body) return;
  if (!repCustodyMovements.length) {
    body.innerHTML = '<tr><td colspan="7"><div class="empty"><span class="ic material-symbols-rounded">assignment_ind</span><h3>Sin movimientos de resguardo</h3><p>Las entregas y devoluciones aparecerán aquí.</p></div></td></tr>';
    return;
  }
  body.innerHTML = repCustodyMovements.map(function (m) {
    const evidence = (m.photos || 0) + " foto(s)" + (m.document ? " · 1 acta/documento" : "");
    return '<tr><td><div class="cell-main">' + esc(fmtDate(m.at)) + '</div><div class="cell-muted">' + esc(m.date_return ? "Retorno: " + fmtDate(m.date_return) : "Sin plazo") + '</div></td>' +
      '<td><div class="eq-name">' + esc(m.repuesto) + '</div><div class="eq-sub">' + esc(m.lote || "Sin lote") + '</div></td>' +
      '<td>' + esc(m.mode) + '</td><td>' + esc(m.responsible) + '<div class="cell-muted">' + esc(m.type) + '</div></td>' +
      '<td><span class="badge b-gray">' + esc(m.stage) + '</span><div class="cell-muted">' + esc(m.state) + '</div></td>' +
      '<td>' + esc(m.note || "—") + '</td><td>' + esc(evidence) + '</td></tr>';
  }).join("");
}

function repInitStock() {
  const form = document.getElementById("stockForm");
  if (!form) return;
  repLoadCustody();
  form.addEventListener("submit", repOnStockSubmit);
  const type = document.getElementById("stockType");
  if (type) type.addEventListener("change", repUpdateStockPreview);
  const qty = document.getElementById("stockQty");
  if (qty) qty.addEventListener("input", repUpdateStockPreview);
  const close = document.getElementById("stockClose");
  if (close) close.addEventListener("click", repCloseStock);
  const cancel = document.getElementById("stockCancel");
  if (cancel) cancel.addEventListener("click", repCloseStock);
}

function repCurrentStockRecord() {
  return repuestos.find(function (r) { return r.id_repuesto === repStockRecordId; }) || null;
}

function repStockResult(record) {
  const typeEl = document.getElementById("stockType");
  const qtyEl = document.getElementById("stockQty");
  const tipo = typeEl ? typeEl.value : "Entrada";
  const rawQty = qtyEl && qtyEl.value !== "" ? Number(qtyEl.value) : 0;
  const current = record ? (Number(record.stock_actual) || 0) : 0;
  let signedDelta = 0;
  if (Number.isFinite(rawQty)) {
    if (tipo === "Entrada" || tipo === "Devolucion") signedDelta = Math.abs(rawQty);
    else if (tipo === "Salida") signedDelta = -Math.abs(rawQty);
    else signedDelta = rawQty; // Ajuste acepta + / -
  }
  const after = current + signedDelta;
  return { tipo: tipo, rawQty: rawQty, delta: signedDelta, current: current, after: after };
}

function repUpdateStockPreview() {
  const record = repCurrentStockRecord();
  if (!record) return;
  const res = repStockResult(record);
  const label = document.getElementById("stockQtyLabel");
  const hint = document.getElementById("stockQtyHint");
  const beforeEl = document.getElementById("stockBefore");
  const afterEl = document.getElementById("stockAfter");
  const qtyEl = document.getElementById("stockQty");
  const preview = document.getElementById("stockPreview");

  if (label) {
    label.innerHTML = (res.tipo === "Ajuste" ? "Variación de ajuste (+ / −)" : "Cantidad") + ' <span class="req">*</span>';
  }
  if (hint) {
    hint.textContent = res.tipo === "Ajuste"
      ? "Entero distinto de 0 (positivo suma, negativo resta)."
      : (res.tipo === "Salida" ? "Ingrese unidades a retirar (se almacenará negativo)." : "Ingrese unidades que ingresan (positivo).");
  }
  if (qtyEl) {
    if (res.tipo === "Ajuste") qtyEl.removeAttribute("min");
    else qtyEl.min = "1";
    qtyEl.step = "1";
  }
  if (beforeEl) beforeEl.value = res.current;
  if (afterEl) afterEl.value = res.after;

  const isNeg = res.after < 0;
  const isLow = !isNeg && res.after < (Number(record.stock_minimo) || 0);
  const cls = isNeg || isLow ? "warn" : "ok";
  const note = isNeg
    ? "Error: el stock posterior no puede ser negativo."
    : (isLow ? "Alerta: quedará por debajo del stock mínimo (" + (record.stock_minimo || 0) + ")." : "Stock dentro de nivel operativo.");
  if (preview) {
    preview.className = "stock-preview " + cls;
    preview.innerHTML =
      '<span>Anterior <b class="mono">' + esc(res.current) + '</b></span>' +
      '<span class="stock-preview-arrow">' + REP_ICONS.arrowRight + '</span>' +
      '<span>Posterior <b class="mono">' + esc(res.after) + '</b></span>' +
      '<span class="stock-preview-note">' + esc(note) + "</span>";
  }
}

function repPopulateStockSelects(record) {
  const eqSel = document.getElementById("stockEquip");
  if (eqSel) {
    let eqList = [];
    try {
      const raw = JSON.parse(localStorage.getItem("cmms_biomedico_equipos_v1") || "[]");
      if (Array.isArray(raw) && raw.length) eqList = raw.map(function (e) { return { codigo: e.codigo_interno, nombre: e.nombre_equipo }; });
    } catch (e) {}
    if (!eqList.length) eqList = REP_KNOWN_EQUIPOS;
    eqSel.innerHTML = '<option value="">Sin equipo vinculado</option>' +
      eqList.map(function (e) {
        return '<option value="' + esc(e.codigo) + '">' + esc(e.codigo + " · " + e.nombre) + "</option>";
      }).join("");
  }
  const supSel = document.getElementById("stockSupplier");
  if (supSel) {
    supSel.innerHTML = '<option value="">Sin proveedor</option>' +
      REP_SUPPLIERS.map(function (s) {
        return '<option value="' + esc(s.id) + '"' + (record && record.proveedor_id === s.id ? " selected" : "") + ">" + esc(s.nombre) + "</option>";
      }).join("");
  }
}

function repOpenStock(id) {
  const record = repuestos.find(function (r) { return r.id_repuesto === id; });
  if (!record) { repToast("No se encontró el repuesto"); return; }
  repStockRecordId = id;

  const st = repStockState(record);
  document.getElementById("stockTitle").textContent = "Movimiento de stock";
  document.getElementById("stockSub").textContent = (record.nombre || "Sin nombre") + " · " + (record.codigo_interno || "Sin código");
  document.getElementById("stockCurrent").innerHTML =
    '<div class="stock-current-top">' +
      '<div><span class="stock-current-num mono">' + esc(record.stock_actual) + '</span><span class="stock-current-unit">unidades disponibles</span></div>' +
      '<span class="badge ' + st.cls + '"><i></i>' + st.label + "</span>" +
    "</div>" +
    '<div class="stock-current-meta">Mínimo ' + esc(record.stock_minimo) +
      " · Máximo " + (record.stock_maximo === "" || record.stock_maximo == null ? "—" : esc(record.stock_maximo)) +
      " · " + esc(record.ubicacion_almacen || "Sin ubicación") + "</div>";

  const form = document.getElementById("stockForm");
  if (form) form.reset();
  repPopulateStockSelects(record);
  const type = document.getElementById("stockType");
  if (type) type.value = "Entrada";
  const dateEl = document.getElementById("stockDate");
  if (dateEl) dateEl.value = nowStamp().slice(0, 16);
  const batchEl = document.getElementById("stockBatch");
  if (batchEl) batchEl.value = record.lote || "";
  repUpdateStockPreview();
  repOpenOverlay("stockOverlay");
  setTimeout(function () {
    const qty = document.getElementById("stockQty");
    if (qty) qty.focus({ preventScroll: true });
  }, 80);
}

function repCloseStock() {
  repCloseOverlay("stockOverlay");
  repStockRecordId = null;
}

function repOpenCustody(id) {
  repOpenStock(id);
  document.getElementById("stockTitle").textContent = "Movimiento de stock / Resguardo";
}

function repOpenConsume(id) {
  repOpenStock(id);
  const type = document.getElementById("stockType");
  if (type) {
    type.value = "Salida";
    repUpdateStockPreview();
  }
  document.getElementById("stockTitle").textContent = "Registrar salida de stock";
}

function repOnStockSubmit(e) {
  e.preventDefault();
  const record = repCurrentStockRecord();
  if (!record) { repToast("No se encontró el repuesto"); return; }

  const res = repStockResult(record);
  if (!Number.isFinite(res.rawQty) || !Number.isInteger(res.rawQty) || res.delta === 0) {
    repToast("Ingresa una cantidad entera distinta de cero.");
    return;
  }
  if (res.after < 0) {
    repToast("Error: el stock posterior (" + res.after + ") no puede ser negativo.");
    return;
  }

  const before = res.current;
  const after = res.after;
  const dateVal = (document.getElementById("stockDate") || {}).value || nowStamp();
  const docNum = ((document.getElementById("stockDocNum") || {}).value || "").trim();
  const batch = ((document.getElementById("stockBatch") || {}).value || "").trim();
  const otId = ((document.getElementById("stockOT") || {}).value || "").trim();
  const eqId = ((document.getElementById("stockEquip") || {}).value || "").trim();
  const supId = ((document.getElementById("stockSupplier") || {}).value || "").trim();
  const obs = ((document.getElementById("stockReason") || {}).value || "").trim();

  record.stock_actual = after;
  if (batch) record.lote = batch;
  record.actualizado_en = nowStamp();

  repAddMovement(
    record,
    res.tipo,
    res.delta,
    before,
    after,
    obs || (res.tipo + " de stock"),
    {
      id_orden_trabajo: otId,
      id_equipo: eqId,
      id_usuario: REP_ADMIN_ID,
      id_proveedor: supId,
      numero_documento: docNum,
      lote_repuesto: batch || record.lote || "",
      fecha_movimiento: dateVal.length === 16 ? dateVal + ":00" : dateVal
    }
  );

  repSave();
  repRenderAll();
  repCloseStock();
  repRefreshDetailIfOpen(record.id_repuesto);

  if (res.tipo === "Salida" && (otId || eqId)) {
    repLogAudit(
      "Modificar",
      "Consumo registrado: " + record.nombre + " · " + Math.abs(res.delta) + " · OT " + (otId || "Sin OS") + " · Equipo " + (eqId || "Sin equipo"),
      "Salida de stock asociada a " + (otId || "OS no registrada") + " y " + (eqId || "Equipo no registrado") + ".",
      "trending_down"
    );
  }

  const minStock = Number(record.stock_minimo) || 0;
  if (after < minStock) {
    if (typeof repLogAudit === "function") {
      repLogAudit("system", "Alerta Stock bajo: " + record.codigo_interno + " (" + record.nombre + ")",
        "Stock actual " + after + " < mínimo " + minStock + " tras " + res.tipo + " (" + (res.delta > 0 ? "+" : "") + res.delta + ").", "warning");
    }
    repToast("Alerta: Stock bajo en " + record.codigo_interno + " (" + after + " < mín. " + minStock + ")");
  } else {
    if (typeof repLogAudit === "function") {
      repLogAudit("update", "Movimiento de stock: " + res.tipo + " " + record.codigo_interno,
        before + " → " + after + " (" + (res.delta > 0 ? "+" : "") + res.delta + ")" + (otId ? " · OT " + otId : "") + ".", "swap_horiz");
    }
    repToast("Movimiento guardado: " + before + " → " + after + " unidades");
  }
}
