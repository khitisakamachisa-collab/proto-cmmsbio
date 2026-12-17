/* =========================================================
   CMMS Biomédico · Repuestos
   Formulario de alta/edición, detalle y eliminación.
   ========================================================= */

let repEditingId = null;
let repFormEl = null;
let repFormScroll = null;
let repFormGroups = null;
let repFormProgress = null;
let repFormScrollTick = false;
let repGroupLockUntil = 0;
const REP_MEDIA_FIELDS = new Set(["foto_url", "etiqueta_placa_url"]);
const REP_MEDIA_LS_KEY = "cmms_biomedico_repuestos_medios_v1";

function repLoadMediaMap() {
  try {
    const saved = localStorage.getItem(REP_MEDIA_LS_KEY);
    if (saved !== null) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    repToast("No se pudieron cargar las imágenes guardadas.");
  }
  return {};
}

function repSaveMediaMap(map) {
  try {
    localStorage.setItem(REP_MEDIA_LS_KEY, JSON.stringify(map));
    return true;
  } catch (e) {
    return false;
  }
}

function repResolveMediaSrc(path) {
  if (!path) return "";
  const map = repLoadMediaMap();
  return map[path] || path;
}

function repMediaPath(record, field, file) {
  const ext = (String(file.name || "").match(/\.([a-z0-9]+)$/i) || [null, "jpg"])[1].toLowerCase();
  const meta = CMMSRutas.ensureEntityMeta("repuesto", record);
  if (field === "foto_url") return meta.relative_path + "/" + meta.folder + "." + ext;
  const docs = typeof repDocumentsFor === "function" ? repDocumentsFor(record) : [];
  const used = docs.map(function (doc) {
    const parts = String(doc.ruta_relativa || "").split("/");
    return parts.length >= 2 ? parts.slice(-2).join("/") : parts.join("/");
  });
  return CMMSRutas.buildDocPath("repuesto", record, "Etiqueta de placa", "placa." + ext, used).relativePath;
}

function repHandleMediaUpload(input) {
  const field = input.dataset.repMediaFile;
  const file = input.files && input.files[0];
  if (!field || !file) return;
  if (!/^image\//i.test(file.type) && !/\.(png|jpe?g|webp|svg|gif)$/i.test(file.name)) {
    repToast("Selecciona una imagen válida (.png, .jpg, .webp, .svg).");
    input.value = "";
    return;
  }
  if (file.size > 1.2 * 1024 * 1024) {
    repToast("La imagen supera 1,2 MB. Usa una imagen más pequeña.");
    input.value = "";
    return;
  }
  const formData = new FormData(repFormEl);
  const record = {
    id_repuesto: formData.get("id_repuesto"),
    codigo_interno: formData.get("codigo_interno"),
    nombre: formData.get("nombre"),
    creado_en: formData.get("creado_en")
  };
  if (!record.codigo_interno || !record.nombre) {
    repToast("Completa el código interno y el nombre antes de subir imágenes.");
    input.value = "";
    return;
  }
  const path = repMediaPath(record, field, file);
  const reader = new FileReader();
  reader.onload = function (event) {
    const map = repLoadMediaMap();
    const previousPath = repFormEl.elements[field].value;
    map[path] = event.target.result;
    if (previousPath && previousPath !== path && !repuestos.some(function (item) {
      return item.id_repuesto !== record.id_repuesto &&
        (item.foto_url === previousPath || item.etiqueta_placa_url === previousPath);
    })) delete map[previousPath];
    if (!repSaveMediaMap(map)) {
      repToast("No hay espacio en el navegador. Elimina imágenes o documentos antiguos.");
      input.value = "";
      return;
    }
    repFormEl.elements[field].value = path;
    const box = repFormScroll.querySelector('[data-rep-media-box="' + field + '"]');
    const image = box && box.querySelector(".media-field-preview img");
    if (image) image.src = event.target.result;
    input.value = "";
    repToast("Imagen cargada: " + path);
  };
  reader.onerror = function () {
    repToast("No se pudo leer la imagen seleccionada.");
    input.value = "";
  };
  reader.readAsDataURL(file);
}

function repInitForm() {
  repFormEl = document.getElementById("repuestoForm");
  repFormScroll = document.getElementById("repFormScroll");
  repFormGroups = document.getElementById("repFormGroups");
  repFormProgress = document.getElementById("repFormProgress");

  const newBtn = document.getElementById("newRepBtn");
  if (newBtn) newBtn.addEventListener("click", function () { repOpenForm(); });
  const close = document.getElementById("repFormClose");
  if (close) close.addEventListener("click", repCloseForm);
  const cancel = document.getElementById("repFormCancel");
  if (cancel) cancel.addEventListener("click", repCloseForm);
  if (repFormEl) repFormEl.addEventListener("submit", repOnSubmit);
  if (repFormEl) {
    repFormEl.addEventListener("input", repUpdateProgress);
    repFormEl.addEventListener("change", function (event) {
      if (event.target.matches("[data-rep-media-file]")) {
        repHandleMediaUpload(event.target);
        return;
      }
      repUpdateProgress();
    });
    repFormEl.addEventListener("click", function (event) {
      const trigger = event.target.closest("[data-rep-media-trigger]");
      if (!trigger) return;
      const input = repFormEl.querySelector('[data-rep-media-file="' + trigger.dataset.repMediaTrigger + '"]');
      if (input) input.click();
    });
  }
  if (repFormGroups) repFormGroups.addEventListener("click", function (e) {
    const b = e.target.closest("[data-goto]");
    if (!b) return;
    repScrollToGroup(b.dataset.goto);
  });
  if (repFormScroll) repFormScroll.addEventListener("scroll", repOnFormScroll, { passive: true });
}

/* ---------- Formulario ---------- */
function repNewRecord() {
  const now = nowStamp();
  return {
    id_repuesto: uuid(),
    stock_actual: 0,
    stock_minimo: 1,
    moneda: "BOB",
    creado_en: now,
    actualizado_en: now,
    creado_por: REP_ADMIN_ID
  };
}

function repOpenForm(id) {
  repEditingId = id || null;
  let record;
  if (repEditingId) {
    record = repuestos.find(function (r) { return r.id_repuesto === repEditingId; });
    if (!record) { repToast("No se encontró el repuesto"); return; }
  } else {
    record = repNewRecord();
  }

  const isEdit = !!repEditingId;
  document.getElementById("repFormTitle").textContent = isEdit ? "Editar repuesto" : "Nuevo repuesto";
  document.getElementById("repFormSub").textContent = isEdit
    ? (record.nombre || "Sin nombre") + " · " + (record.codigo_interno || "Sin código")
    : "Completa la información del repuesto. Los campos con * son obligatorios.";
  document.getElementById("repFormSave").textContent = isEdit ? "Guardar cambios" : "Crear repuesto";

  repFormGroups.innerHTML = REP_GROUPS.map(function (g) {
    const n = REP_FIELDS.filter(function (f) { return f.grupo === g.id; }).length;
    return '<button type="button" class="form-group-btn" data-goto="' + g.id + '"><span>' + esc(g.label) + '</span><span class="count">' + n + "</span></button>";
  }).join("") + '<button type="button" class="form-group-btn" data-goto="Resguardo"><span>Resguardo / Préstamo</span><span class="count">4</span></button>';

  repFormScroll.innerHTML = REP_GROUPS.map(function (g) { return repRenderSection(g, record); }).join("") +
    '<section class="form-section" id="repsec_Resguardo" data-group="Resguardo"><h3>Resguardo / Préstamo</h3><p class="sec-desc">Modalidad exclusiva para personas UGEM e instituciones por convenio.</p>' +
    '<div class="form-grid">' +
      '<div class="field full"><label for="repCustodyMode">Modalidad</label><select class="select" id="repCustodyMode" name="modalidad_resguardo"><option value="">Sin asignar</option><option>Resguardo fijo</option><option>Préstamo interno</option><option>Préstamo externo saliente</option><option>Préstamo recibido entrante</option></select></div>' +
      '<div class="field"><label for="repCustodyType">Responsable</label><select class="select" id="repCustodyType" name="tipo_responsable"><option>Persona UGEM</option><option>Institución</option></select></div>' +
      '<div class="field"><label for="repCustodyResponsible">Persona / institución responsable</label><input class="input" id="repCustodyResponsible" name="responsable_resguardo" maxlength="120"></div>' +
      '<div class="field full"><label for="repCustodyDate">Fecha de retorno / devolución</label><input class="input" type="date" id="repCustodyDate" name="fecha_retorno"></div>' +
    '</div></section>';
  const custodyMode = document.getElementById("repCustodyMode");
  if (custodyMode) custodyMode.value = record.modalidad_resguardo || "";
  const custodyType = document.getElementById("repCustodyType");
  if (custodyType) custodyType.value = record.tipo_responsable === "Institución" ? "Institución" : "Persona UGEM";
  const custodyResponsible = document.getElementById("repCustodyResponsible");
  if (custodyResponsible) custodyResponsible.value = record.tipo_responsable === "Institución"
    ? (record.institucion_resguardo || "") : (record.responsable_resguardo || "");
  const custodyDate = document.getElementById("repCustodyDate");
  if (custodyDate) custodyDate.value = record.fecha_retorno || "";
  repOpenOverlay("formOverlay");
  repFormScroll.scrollTop = 0;
  repUpdateProgress();
  repSetActiveGroup(REP_GROUPS[0].id);

  setTimeout(function () {
    const first = repFormScroll.querySelector("input:not([readonly]), select, textarea");
    if (first) first.focus({ preventScroll: true });
  }, 80);
}

function repRenderSection(group, record) {
  const fields = REP_FIELDS.filter(function (f) { return f.grupo === group.id; });
  return '<section class="form-section" id="repsec_' + group.id + '" data-group="' + group.id + '">' +
    "<h3>" + esc(group.label) + "</h3>" +
    '<p class="sec-desc">' + esc(group.desc) + "</p>" +
    '<div class="form-grid">' + fields.map(function (f) { return repRenderField(f, record[f.campo]); }).join("") + "</div>" +
  "</section>";
}

function repSupplierOptions(selected) {
  return '<option value="">Sin proveedor</option>' +
    REP_SUPPLIERS.map(function (s) {
      return '<option value="' + esc(s.id) + '"' + (selected === s.id ? " selected" : "") + ">" + esc(s.nombre) + "</option>";
    }).join("");
}

function repRenderField(f, value) {
  const kind = repFieldKind(f);
  const label = REP_LABELS[f.campo] || f.campo;
  const id = "rf_" + f.campo;
  const required = f.obligatorio === "si" && !REP_READONLY.has(f.campo);
  const optTag = f.obligatorio === "recomendado" ? '<span class="opt-tag">recomendado</span>' : "";
  const isMedia = REP_MEDIA_FIELDS.has(f.campo);
  const full = kind === "textarea" || isMedia ? " full" : "";
  const val = value == null ? "" : value;
  let control = "";

  if (isMedia) {
    const preview = val ? repResolveMediaSrc(String(val)) : "assets/img/faltante.svg";
    control = '<div class="media-field-box" data-rep-media-box="' + f.campo + '">' +
      '<div class="media-field-preview"><img src="' + esc(preview) + '" alt="' + esc(label) + '"></div>' +
      '<div class="media-field-controls"><input class="input readonly mono" id="' + id + '" name="' + f.campo + '" value="' + esc(val) + '" readonly placeholder="Sin imagen cargada">' +
      '<div class="media-field-actions"><input type="file" accept="image/*" data-rep-media-file="' + f.campo + '" hidden>' +
      '<button type="button" class="btn media-upload-btn" data-rep-media-trigger="' + f.campo + '"><span class="ic material-symbols-rounded" aria-hidden="true">upload</span>Subir imagen</button>' +
      '<span class="media-field-limit">Ruta en solo lectura · máx. 1,2 MB</span></div></div></div>';
  } else if (kind === "readonly") {
    control = '<input class="input readonly" id="' + id + '" name="' + f.campo + '" value="' + esc(val) + '" readonly>';
  } else if (f.campo === "proveedor_id" || f.campo === "proveedor_alternativo_id") {
    control = '<select class="select" id="' + id + '" name="' + f.campo + '">' + repSupplierOptions(String(val)) + "</select>";
  } else if (f.campo === "equipos_compatibles") {
    control = '<input class="input" type="text" id="' + id + '" name="' + f.campo + '" value="' + esc(val) + '" list="repEquipCodes" placeholder="BIO-UCI-0001, BIO-CEN-0001">';
  } else if (kind === "enum") {
    control = '<select class="select" id="' + id + '" name="' + f.campo + '"><option value="">Seleccionar…</option>' +
      (REP_ENUMS[f.campo] || []).map(function (o) {
        return '<option value="' + esc(o) + '"' + (String(val) === o ? " selected" : "") + ">" + esc(o) + "</option>";
      }).join("") + "</select>";
  } else if (kind === "bool") {
    control = '<select class="select" id="' + id + '" name="' + f.campo + '"><option value="">Seleccionar…</option>' +
      '<option value="true"' + (isTrue(val) ? " selected" : "") + ">Sí</option>" +
      '<option value="false"' + (val === false || val === "false" ? " selected" : "") + ">No</option></select>";
  } else if (kind === "date") {
    control = '<input class="input" type="date" id="' + id + '" name="' + f.campo + '" value="' + esc(val) + '">';
  } else if (kind === "number") {
    const min = (f.campo === "stock_actual" || f.campo === "costo_unitario" || f.campo === "tiempo_entrega_dias") ? ' min="0"' : "";
    const step = f.campo === "costo_unitario" ? ' step="0.01"' : ' step="1"';
    control = '<input class="input" type="number" id="' + id + '" name="' + f.campo + '" value="' + esc(val) + '"' + min + step + ">";
  } else if (kind === "textarea") {
    control = '<textarea class="input" id="' + id + '" name="' + f.campo + '" rows="2" placeholder="' + esc(f.ejemplo || "") + '">' + esc(val) + "</textarea>";
  } else {
    control = '<input class="input" type="text" id="' + id + '" name="' + f.campo + '" value="' + esc(val) + '" placeholder="' + esc(f.ejemplo || "") + '">';
  }

  let hint = "";
  if (kind === "readonly" && !isMedia) hint = "Generado automáticamente por el sistema.";
  else if (f.campo === "codigo_qr") hint = "Código QR o de barras existente. No hay un generador de códigos instalado en el prototipo.";
  else if (f.campo === "equipos_compatibles") hint = "Separa los códigos con comas. Se muestran como etiquetas en el detalle.";
  else if (f.campo === "proveedor_id") hint = "Directorio simulado de proveedores del prototipo.";
  else if (f.campo === "proveedor_alternativo_id") hint = "Respaldo para demoras de importación.";
  else if (f.campo === "stock_minimo") hint = "Punto de reorden: si el stock actual es igual o menor, se marca para reposición.";
  else if (f.campo === "stock_maximo") hint = "Debe ser mayor que el stock mínimo.";
  else if (f.campo === "costo_unitario") hint = "Costo en la moneda seleccionada.";
  else if (f.campo === "tiempo_entrega_dias") hint = "Se usa para estimar el stock de seguridad.";
  else if (f.campo === "fecha_vencimiento") hint = "Aplica a insumos y baterías que caducan.";
  else if (f.regla) hint = f.regla;

  return '<div class="field' + full + '" data-field="' + f.campo + '">' +
    '<label for="' + id + '">' + esc(label) +
      (required ? ' <span class="req">*</span>' : "") + optTag +
      '<span class="type-tag">' + esc(repTypeLabel(f.tipo)) + "</span>" +
    "</label>" +
    control +
    (hint ? '<div class="field-hint">' + esc(hint) + "</div>" : "") +
    '<div class="field-error" hidden></div>' +
  "</div>";
}

function repScrollToGroup(groupId) {
  const target = document.getElementById("repsec_" + groupId);
  if (!target) return;
  repGroupLockUntil = Date.now() + 900;
  repFormScroll.scrollTo({ top: target.offsetTop - 2, behavior: "smooth" });
  repSetActiveGroup(groupId);
}
function repSetActiveGroup(groupId) {
  repFormGroups.querySelectorAll("[data-goto]").forEach(function (b) {
    b.classList.toggle("active", b.dataset.goto === groupId);
  });
}
function repOnFormScroll() {
  if (repFormScrollTick || Date.now() < repGroupLockUntil) return;
  repFormScrollTick = true;
  requestAnimationFrame(function () {
    repFormScrollTick = false;
    const sections = Array.prototype.slice.call(repFormScroll.querySelectorAll(".form-section"));
    if (!sections.length) return;
    let active = sections[0].dataset.group;
    const atBottom = repFormScroll.scrollTop + repFormScroll.clientHeight >= repFormScroll.scrollHeight - 8;
    sections.forEach(function (s) {
      if (s.offsetTop - repFormScroll.scrollTop <= 52) active = s.dataset.group;
    });
    if (atBottom) active = sections[sections.length - 1].dataset.group;
    if (active) repSetActiveGroup(active);
  });
}
function repUpdateProgress() {
  const required = REP_FIELDS.filter(function (f) { return f.obligatorio === "si" && !REP_READONLY.has(f.campo); });
  let filled = 0;
  required.forEach(function (f) {
    const el = repFormEl.elements[f.campo];
    if (el && String(el.value).trim() !== "") filled++;
  });
  repFormProgress.textContent = filled + " de " + required.length + " campos obligatorios completos";
}
function repClearErrors() {
  repFormScroll.querySelectorAll(".field.invalid").forEach(function (field) {
    field.classList.remove("invalid");
    const err = field.querySelector(".field-error");
    if (err) { err.hidden = true; err.textContent = ""; }
  });
}
function repMarkError(campo, message) {
  const field = repFormScroll.querySelector('.field[data-field="' + campo + '"]');
  if (!field) return;
  field.classList.add("invalid");
  const err = field.querySelector(".field-error");
  if (err) { err.textContent = message; err.hidden = false; }
}

function repOnSubmit(e) {
  e.preventDefault();
  repClearErrors();

  const fd = new FormData(repFormEl);
  const data = {};
  REP_FIELDS.forEach(function (f) {
    const raw = fd.get(f.campo);
    data[f.campo] = raw == null ? "" : String(raw).trim();
  });
  data.modalidad_resguardo = fd.get("modalidad_resguardo") || "Sin asignar";
  data.tipo_responsable = fd.get("tipo_responsable") || "Persona UGEM";
  data.responsable_resguardo = data.tipo_responsable === "Persona UGEM" ? (fd.get("responsable_resguardo") || "").trim() : "";
  data.institucion_resguardo = data.tipo_responsable === "Institución" ? (fd.get("responsable_resguardo") || "").trim() : "";
  data.fecha_retorno = fd.get("fecha_retorno") || "";

  REP_FIELDS.forEach(function (f) {
    if (REP_NUMBERS.has(f.campo) && data[f.campo] !== "") {
      const n = Number(data[f.campo]);
      if (Number.isFinite(n)) data[f.campo] = n;
    }
  });

  const errors = [];
  REP_FIELDS.forEach(function (f) {
    if (f.obligatorio !== "si" || REP_READONLY.has(f.campo)) return;
    if (data[f.campo] === "" || data[f.campo] == null) errors.push([f.campo, "Este campo es obligatorio."]);
  });

  if (data.stock_actual !== "" && Number(data.stock_actual) < 0) errors.push(["stock_actual", "El stock no puede ser negativo."]);
  if (data.stock_minimo !== "" && Number(data.stock_minimo) <= 0) errors.push(["stock_minimo", "El stock mínimo debe ser mayor que cero."]);
  if (data.stock_maximo !== "" && Number(data.stock_maximo) <= Number(data.stock_minimo || 0)) {
    errors.push(["stock_maximo", "El stock máximo debe ser mayor que el stock mínimo."]);
  }
  if (data.costo_unitario !== "" && Number(data.costo_unitario) < 0) errors.push(["costo_unitario", "El costo no puede ser negativo."]);
  if (data.tiempo_entrega_dias !== "" && Number(data.tiempo_entrega_dias) < 0) errors.push(["tiempo_entrega_dias", "El plazo no puede ser negativo."]);

  const code = String(data.codigo_interno || "").trim().toLowerCase();
  const duplicate = code && repuestos.some(function (x) {
    return String(x.codigo_interno || "").trim().toLowerCase() === code &&
      x.id_repuesto !== (repEditingId || data.id_repuesto);
  });
  if (duplicate) errors.push(["codigo_interno", "Este código interno ya está registrado."]);

  if (errors.length) {
    errors.forEach(function (pair) { repMarkError(pair[0], pair[1]); });
    const first = repFormScroll.querySelector(".field.invalid");
    if (first) {
      repFormScroll.scrollTo({ top: Math.max(first.offsetTop - 70, 0), behavior: "smooth" });
      const section = first.closest(".form-section");
      if (section) repSetActiveGroup(section.dataset.group);
    }
    repToast("Revisa los campos marcados");
    return;
  }

  const now = nowStamp();
  if (repEditingId) {
    const idx = repuestos.findIndex(function (x) { return x.id_repuesto === repEditingId; });
    if (idx < 0) { repToast("No se encontró el repuesto"); return; }
    const prev = repuestos[idx];
    const before = Number(prev.stock_actual) || 0;
    const after = Number(data.stock_actual) || 0;
    data.id_repuesto = repEditingId;
    data.creado_en = prev.creado_en || now;
    data.creado_por = prev.creado_por || REP_ADMIN_ID;
    data.actualizado_en = now;
    repuestos[idx] = data;
    if (before !== after) {
      repAddMovement(data, "Ajuste", after, before, after, "Edición de ficha del repuesto");
    }
    repSave();
    repRenderAll();
    repCloseForm();
    if (repDetailId === data.id_repuesto) repOpenDetail(data.id_repuesto);
    repToast("Repuesto actualizado correctamente");
  } else {
    data.id_repuesto = data.id_repuesto || uuid();
    data.creado_en = now;
    data.creado_por = REP_ADMIN_ID;
    data.actualizado_en = now;
    repuestos.unshift(data);
    if ((Number(data.stock_actual) || 0) > 0) {
      repAddMovement(data, "Entrada", Number(data.stock_actual) || 0, 0, Number(data.stock_actual) || 0, "Stock inicial del repuesto");
    }
    repSave();
    repRenderAll();
    repCloseForm();
    repToast("Repuesto creado correctamente");
  }
}

function repCloseForm() {
  repCloseOverlay("formOverlay");
  repEditingId = null;
}

/* ---------- Detalle ---------- */
function repCompatChips(record) {
  const list = repEquipList(record);
  if (!list.length) return '<span class="no">Sin equipos asignados</span>';
  return '<div class="compat-chips">' + list.map(function (code) {
    const name = repEquipLabel(code);
    return '<span class="compat-chip" title="' + esc(name || code) + '">' +
      '<span class="ic material-symbols-rounded" aria-hidden="true">monitor_heart</span>' +
      esc(code) + (name ? '<em>' + esc(name) + "</em>" : "") + "</span>";
  }).join("") + "</div>";
}

function repFormatDetail(f, value, record) {
  if (f.campo === "fecha_vencimiento") {
    return esc(fmtDate(value)) + " " + repExpiryBadge(record);
  }
  if (f.campo === "costo_unitario") return repMoney(value, record.moneda);
  if (f.campo === "proveedor_id" || f.campo === "proveedor_alternativo_id") {
    const s = repSupplier(value);
    return '<div class="cell-main">' + esc(s ? s.nombre : "Proveedor no registrado") + "</div>" +
      '<div class="mono cell-muted">' + esc(value) + "</div>";
  }
  if (f.campo === "equipos_compatibles") return repCompatChips(record);
  if (f.campo === "creado_por") return esc(repUserName(value)) + ' <span class="mono cell-muted">' + esc(value) + "</span>";
  if (f.campo === "creado_en" || f.campo === "actualizado_en") return esc(fmtDateTime(value));
  if (f.campo === "tiempo_entrega_dias") return esc(value) + " días";
  if (f.campo === "moneda") return '<span class="code-chip">' + esc(value) + "</span>";
  if (f.campo === "id_repuesto" || f.campo === "proveedor_alternativo_id") {
    return '<span class="mono">' + esc(value) + "</span>";
  }
  return esc(value);
}

function repDetailStockCard(record) {
  const st = repStockState(record);
  const value = (Number(record.costo_unitario) || 0) * (Number(record.stock_actual) || 0);
  const reorder = Math.max((Number(record.stock_minimo) || 0) - (Number(record.stock_actual) || 0), 0);
  return '<div class="detail-stock">' +
    '<div class="detail-stock-top">' +
      '<div class="detail-stock-num">' + esc(record.stock_actual) + '<span>unidades en almacén</span></div>' +
      '<span class="badge ' + st.cls + '"><i></i>' + st.label + "</span>" +
    "</div>" +
    repStockBar(record, true) +
    '<div class="detail-stock-meta">' +
      '<span><b>Mín.</b> ' + esc(record.stock_minimo) + "</span>" +
      '<span><b>Máx.</b> ' + (record.stock_maximo === "" || record.stock_maximo == null ? "—" : esc(record.stock_maximo)) + "</span>" +
      '<span><b>Ubicación</b> ' + esc(record.ubicacion_almacen || "—") + "</span>" +
    "</div>" +
    '<div class="detail-stock-foot">' +
      '<span>Valor: <b>' + repMoney(value, record.moneda) + "</b></span>" +
      (reorder > 0 ? '<span class="detail-stock-alert">Reponer ' + reorder + " unidad(es)</span>" : '<span class="detail-stock-ok">Stock sobre el punto de reorden</span>') +
    "</div>" +
  "</div>";
}

function repVisualImageCard(label, field, icon) {
  const record = repuestos.find(function (item) { return item.id_repuesto === repDetailId; });
  const path = record && record[field] || "";
  const src = path ? repResolveMediaSrc(path) : "";
  const image = '<img src="' + esc(src || "assets/img/faltante.svg") + '" alt="' + esc(path ? label : "Sin imagen (" + label + ")") + '" loading="lazy" onerror="this.onerror=null;this.src=\'assets/img/faltante.svg\';">';
  const content = '<span class="media-thumb">' + image + '</span><span class="media-meta"><b>' + esc(label) + '</b><span>' +
    (path ? "Abrir imagen" : "Sin imagen cargada") + '</span>' + (path ? '<span>Ruta: ' + esc(path) + "</span>" : "") + "</span>";
  return path
    ? '<a class="media-card" href="' + esc(src) + '" target="_blank" rel="noopener" title="Abrir ' + esc(label) + '">' + content + "</a>"
    : '<div class="media-card media-empty"><span class="media-thumb"><span class="ic material-symbols-rounded" aria-hidden="true">' + icon + '</span></span><span class="media-meta"><b>' + esc(label) + '</b><span>Sin imagen cargada</span></span></div>';
}

function repVisualCodeCard(value) {
  return '<div class="media-card media-empty"><span class="media-thumb"><span class="ic material-symbols-rounded" aria-hidden="true">qr_code_2</span></span>' +
    '<span class="media-meta"><b>Código QR o de barras</b><span>' + esc(value || "Sin código registrado") + "</span></span></div>";
}

function repOpenDetail(id) {
  const record = repuestos.find(function (r) { return r.id_repuesto === id; });
  if (!record) return;
  repDetailId = id;
  const st = repStockState(record);
  const exp = repExpiryState(record);

  document.getElementById("detailHead").innerHTML =
    '<div class="eyebrow">Repuesto · ' + esc(record.codigo_interno || "Sin código") + "</div>" +
    '<h2 id="detailTitle">' + esc(record.nombre || "Sin nombre") + "</h2>" +
    '<div class="drawer-sub">' +
      esc(record.codigo_fabricante || "Sin referencia de fabricante") +
      (record.categoria ? " · " + esc(record.categoria) : "") +
      (record.subcategoria ? " · " + esc(record.subcategoria) : "") +
    "</div>" +
    '<div class="drawer-badges">' +
      '<span class="badge ' + st.cls + '"><i></i>' + st.label + "</span>" +
      (exp ? repExpiryBadge(record) : "") +
      (record.marca_aplica ? '<span class="badge b-gray">' + esc(record.marca_aplica) + "</span>" : "") +
    "</div>";

  const skip = { stock_actual: 1, stock_minimo: 1, stock_maximo: 1 };
  const body = REP_GROUPS.map(function (g) {
    if (g.id === "IdentificacionVisual") {
      return '<div class="detail-group"><h4>Identificación Visual</h4><div class="detail-media">' +
        repVisualCodeCard(record.codigo_qr) +
        repVisualImageCard("Fotografía", "foto_url", "photo_camera") +
        repVisualImageCard("Etiqueta de placa", "etiqueta_placa_url", "badge") +
      "</div></div>";
    }
    const rows = REP_FIELDS.filter(function (f) {
      return f.grupo === g.id && !skip[f.campo] && !REP_MEDIA_FIELDS.has(f.campo);
    }).map(function (f) {
      const value = record[f.campo];
      if (value === "" || value == null) return "";
      const display = repFormatDetail(f, value, record);
      if (!display) return "";
      return '<div class="detail-row"><dt>' + esc(REP_LABELS[f.campo] || f.campo) + "</dt><dd>" + display + "</dd></div>";
    }).join("");
    let extra = "";
    if (g.id === "Inventario") extra = repDetailStockCard(record);
    if (!rows && !extra) return "";
    return '<div class="detail-group"><h4>' + esc(g.label) + "</h4>" + rows + extra + "</div>";
  }).join("");

  document.getElementById("detailBody").innerHTML = body ||
    '<div class="empty"><span class="ic">' + REP_ICONS.box + "</span><h3>Sin información</h3><p>Este registro aún no tiene datos completos.</p></div>";

  const foot = document.getElementById("detailFoot");
  foot.innerHTML =
    '<button class="btn" id="repDetailDelete">' + REP_ICONS.trash + "Eliminar</button>" +
    '<button class="btn" id="repDetailStock">' + REP_ICONS.adjust + "Ajustar stock</button>" +
    '<button class="btn primary" id="repDetailEdit">' + REP_ICONS.pencil + "Editar repuesto</button>";
  document.getElementById("repDetailDelete").addEventListener("click", function () { repRequestDelete(id); });
  document.getElementById("repDetailStock").addEventListener("click", function () { repOpenStock(id); });
  document.getElementById("repDetailEdit").addEventListener("click", function () {
    repCloseDetail();
    repOpenForm(id);
  });

  repOpenOverlay("detailOverlay");
}

function repCloseDetail() {
  repCloseOverlay("detailOverlay");
  repDetailId = null;
}

function repRequestDelete(id) {
  const record = repuestos.find(function (r) { return r.id_repuesto === id; });
  if (!record) return;
  repAskConfirm({
    title: "Eliminar repuesto",
    message: "Se eliminará <strong>" + esc(record.nombre || "Sin nombre") + "</strong> (" +
      esc(record.codigo_interno || "sin código") + ") del catálogo. Los movimientos históricos se conservan. Esta acción no se puede deshacer.",
    confirmLabel: "Eliminar repuesto",
    onConfirm: function () {
      if (typeof repDeleteAttachments === "function" && !repDeleteAttachments(record)) return;
      repuestos = repuestos.filter(function (r) { return r.id_repuesto !== id; });
      repSave();
      repRenderAll();
      if (repDetailId === id) repCloseDetail();
      repToast("Repuesto eliminado");
    }
  });
}
