/* =========================================================
   CMMS Biomédico · Repuestos
   Ajuste rápido de stock con registro en el kardex.
   ========================================================= */

function repInitStock() {
  const form = document.getElementById("stockForm");
  if (!form) return;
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
  const qty = qtyEl ? Number(qtyEl.value) : 0;
  const current = record ? (Number(record.stock_actual) || 0) : 0;
  let after = current;
  if (tipo === "Entrada") after = current + (Number.isFinite(qty) ? qty : 0);
  else if (tipo === "Salida") after = current - (Number.isFinite(qty) ? qty : 0);
  else after = Number.isFinite(qty) ? qty : current;
  return { tipo: tipo, qty: qty, current: current, after: after };
}

function repUpdateStockPreview() {
  const record = repCurrentStockRecord();
  if (!record) return;
  const res = repStockResult(record);
  const label = document.getElementById("stockQtyLabel");
  const typeEl = document.getElementById("stockType");
  const qtyEl = document.getElementById("stockQty");
  const preview = document.getElementById("stockPreview");
  const tipo = typeEl ? typeEl.value : "Entrada";

  if (label) label.textContent = tipo === "Ajuste" ? "Nuevo stock" : "Cantidad";
  if (qtyEl) {
    qtyEl.min = "0";
    qtyEl.step = "1";
    qtyEl.placeholder = tipo === "Ajuste" ? String(record.stock_actual) : "0";
  }

  const after = Math.max(res.after, 0);
  const cls = after < (Number(record.stock_minimo) || 0) ? "warn" : "ok";
  if (preview) {
    preview.className = "stock-preview " + cls;
    preview.innerHTML =
      '<span>Stock actual <b>' + esc(res.current) + '</b></span>' +
      '<span class="stock-preview-arrow">' + REP_ICONS.arrowRight + '</span>' +
      '<span>Resultante <b>' + esc(after) + '</b></span>' +
      '<span class="stock-preview-note">' + (after <= (Number(record.stock_minimo) || 0) ? "Queda en o bajo el punto de reorden" : "Sobre el punto de reorden") + "</span>";
  }
}

function repOpenStock(id) {
  const record = repuestos.find(function (r) { return r.id_repuesto === id; });
  if (!record) { repToast("No se encontró el repuesto"); return; }
  repStockRecordId = id;

  const st = repStockState(record);
  document.getElementById("stockTitle").textContent = "Ajustar stock";
  document.getElementById("stockSub").textContent = (record.nombre || "Sin nombre") + " · " + (record.codigo_interno || "Sin código");
  document.getElementById("stockCurrent").innerHTML =
    '<div class="stock-current-top">' +
      '<div><span class="stock-current-num">' + esc(record.stock_actual) + '</span><span class="stock-current-unit">unidades</span></div>' +
      '<span class="badge ' + st.cls + '"><i></i>' + st.label + "</span>" +
    "</div>" +
    '<div class="stock-current-meta">Mínimo ' + esc(record.stock_minimo) +
      " · Máximo " + (record.stock_maximo === "" || record.stock_maximo == null ? "—" : esc(record.stock_maximo)) +
      " · " + esc(record.ubicacion_almacen || "Sin ubicación") + "</div>";

  const form = document.getElementById("stockForm");
  if (form) form.reset();
  const type = document.getElementById("stockType");
  if (type) type.value = "Entrada";
  const reason = document.getElementById("stockReason");
  if (reason) reason.value = "";
  const mode = document.getElementById("stockCustodyMode");
  if (mode) mode.value = record.modalidad_resguardo || "";
  const custodyType = document.getElementById("stockCustodyType");
  if (custodyType) custodyType.value = record.tipo_responsable === "Institución" ? "Institución" : "Persona UGEM";
  const responsible = document.getElementById("stockCustodyResponsible");
  if (responsible) responsible.value = record.tipo_responsable === "Institución"
    ? (record.institucion_resguardo || "") : (record.responsable_resguardo || "");
  const date = document.getElementById("stockCustodyDate");
  if (date) date.value = record.fecha_retorno || "";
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

function repOnStockSubmit(e) {
  e.preventDefault();
  const record = repCurrentStockRecord();
  if (!record) { repToast("No se encontró el repuesto"); return; }

  const res = repStockResult(record);
  const reasonEl = document.getElementById("stockReason");
  const motivo = reasonEl ? reasonEl.value.trim() : "";

  if (!Number.isFinite(res.qty) || !Number.isInteger(res.qty) || res.qty < 0) {
    repToast("Ingresa una cantidad entera mayor o igual a cero");
    return;
  }
  if (res.tipo !== "Ajuste" && res.qty <= 0) {
    repToast("La cantidad debe ser mayor que cero");
    return;
  }
  if (res.tipo === "Salida" && res.qty > res.current) {
    repToast("No puedes retirar más unidades de las disponibles");
    return;
  }

  const before = res.current;
  const after = res.tipo === "Ajuste" ? res.qty : (res.tipo === "Entrada" ? before + res.qty : before - res.qty);
  record.stock_actual = after;
  record.modalidad_resguardo = document.getElementById("stockCustodyMode").value || "Sin asignar";
  record.tipo_responsable = document.getElementById("stockCustodyType").value;
  record.responsable_resguardo = record.tipo_responsable === "Persona UGEM"
    ? document.getElementById("stockCustodyResponsible").value.trim() : "";
  record.institucion_resguardo = record.tipo_responsable === "Institución"
    ? document.getElementById("stockCustodyResponsible").value.trim() : "";
  record.fecha_retorno = document.getElementById("stockCustodyDate").value;
  record.actualizado_en = nowStamp();
  repAddMovement(
    record,
    res.tipo,
    res.tipo === "Ajuste" ? after : res.qty,
    before,
    after,
    motivo || (res.tipo === "Entrada" ? "Entrada de stock" : (res.tipo === "Salida" ? "Salida de stock" : "Ajuste de inventario"))
  );
  repSave();
  repRenderAll();
  repCloseStock();
  repRefreshDetailIfOpen(record.id_repuesto);
  repToast("Stock actualizado: " + before + " → " + after + " unidades");
}
