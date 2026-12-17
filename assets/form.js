/* =========================================================
   CMMS Biomédico · formulario, detalle y eliminación
   ========================================================= */

let editingId = null;
let formEl = null;
let formScroll = null;
let formGroups = null;
let formProgress = null;
let formScrollTick = false;
let groupLockUntil = 0;

const MEDIA_FIELDS = new Set(["qr_imagen_url", "foto_url", "etiqueta_placa_url"]);
const MEDIA_LS_KEY = "cmms_biomedico_medios_v1";
/* Límite temporal del prototipo frontend-only (PENDIENTE: retirar al migrar a IndexedDB/backend). */
const MEDIA_MAX_BYTES = 1.2 * 1024 * 1024;

function loadMediaMap() {
  try {
    const raw = localStorage.getItem(MEDIA_LS_KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
    }
  } catch (e) { /* almacenamiento no disponible */ }
  return {};
}

function saveMediaMap(map) {
  try {
    localStorage.setItem(MEDIA_LS_KEY, JSON.stringify(map));
    return true;
  } catch (e) {
    return false;
  }
}

function resolveMediaSrc(path) {
  const clean = String(path == null ? "" : path).trim();
  if (!clean) return "";
  const map = loadMediaMap();
  return map[clean] || clean;
}

function openMediaSource(path) {
  const resolved = resolveMediaSrc(path);
  if (!resolved) return;
  if (/^data:/i.test(resolved)) {
    fetch(resolved).then(function (r) { return r.blob(); }).then(function (blob) {
      const url = URL.createObjectURL(blob);
      const win = window.open(url, "_blank");
      if (win) win.opener = null;
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    }).catch(function () {
      window.open(resolved, "_blank", "noopener");
    });
  } else {
    window.open(resolved, "_blank", "noopener");
  }
}

function currentFormRecordSnapshot() {
  const idEl = formEl && formEl.elements.id_equipo;
  const codeEl = formEl && formEl.elements.codigo_interno;
  const nameEl = formEl && formEl.elements.nombre_equipo;
  const existing = editingId && typeof equipos !== "undefined"
    ? equipos.find(function (e) { return e.id_equipo === editingId; })
    : null;
  return Object.assign({}, existing || {}, {
    id_equipo: (idEl && idEl.value) || editingId || "",
    codigo_interno: (codeEl && codeEl.value.trim()) || (existing && existing.codigo_interno) || "",
    nombre_equipo: (nameEl && nameEl.value.trim()) || (existing && existing.nombre_equipo) || ""
  });
}

function usedMediaSubPathsExcept(fieldName) {
  const used = [];
  if (!formEl) return used;
  MEDIA_FIELDS.forEach(function (campo) {
    if (campo === fieldName) return;
    const el = formEl.elements[campo];
    const v = el ? String(el.value || "").trim() : "";
    if (!v) return;
    const parts = v.split("/");
    used.push(parts.length >= 2 ? parts.slice(-2).join("/") : v);
  });
  return used;
}

function isMediaPathReferencedElsewhere(path, exceptRecordId, exceptField) {
  if (!path) return false;
  if (formEl) {
    let inForm = false;
    MEDIA_FIELDS.forEach(function (campo) {
      if (campo === exceptField) return;
      const el = formEl.elements[campo];
      if (el && String(el.value || "").trim() === path) inForm = true;
    });
    if (inForm) return true;
  }
  if (typeof equipos !== "undefined" && Array.isArray(equipos)) {
    return equipos.some(function (eq) {
      if (eq.id_equipo === exceptRecordId) return false;
      return eq.qr_imagen_url === path || eq.foto_url === path || eq.etiqueta_placa_url === path;
    });
  }
  return false;
}

function handleMediaUpload(inputEl) {
  const fieldName = inputEl.dataset.mediaFile;
  const file = inputEl.files && inputEl.files[0];
  if (!fieldName || !file) return;

  const isImg = /^image\//i.test(file.type) || /\.(png|jpe?g|webp|svg|gif)$/i.test(file.name);
  if (!isImg) {
    toast("Selecciona un archivo de imagen válido (.png, .jpg, .webp, .svg).");
    inputEl.value = "";
    return;
  }
  if (file.size > MEDIA_MAX_BYTES) {
    toast("La imagen supera 1,2 MB. Usa una imagen más pequeña.");
    inputEl.value = "";
    return;
  }

  const snap = currentFormRecordSnapshot();
  const used = usedMediaSubPathsExcept(fieldName);
  const relPath = typeof CMMSRutas !== "undefined"
    ? CMMSRutas.buildDocPath("equipo", snap, "Fotografía", file.name, used).relativePath
    : "uploads/EQUIPOS/" + file.name;

  const reader = new FileReader();
  reader.onload = function (ev) {
    const textInput = formEl && formEl.elements[fieldName];
    const prevPath = textInput ? String(textInput.value || "").trim() : "";
    const map = loadMediaMap();
    if (prevPath && prevPath !== relPath && Object.prototype.hasOwnProperty.call(map, prevPath)) {
      if (!isMediaPathReferencedElsewhere(prevPath, snap.id_equipo, fieldName)) {
        delete map[prevPath];
      }
    }
    map[relPath] = ev.target.result;
    if (!saveMediaMap(map)) {
      toast("No hay espacio en el navegador. Elimina imágenes o documentos antiguos.");
      inputEl.value = "";
      return;
    }
    if (textInput) textInput.value = relPath;
    const box = formScroll && formScroll.querySelector('[data-media-box="' + fieldName + '"]');
    const img = box ? box.querySelector(".media-field-preview img") : null;
    if (img) img.src = ev.target.result;
    updateProgress();
    inputEl.value = "";
    toast("Imagen cargada: " + relPath);
  };
  reader.onerror = function () {
    toast("No se pudo leer la imagen seleccionada.");
    inputEl.value = "";
  };
  reader.readAsDataURL(file);
}

function initForm() {
  formEl = document.getElementById("equipoForm");
  formScroll = document.getElementById("formScroll");
  formGroups = document.getElementById("formGroups");
  formProgress = document.getElementById("formProgress");

  document.getElementById("newBtn").addEventListener("click", function () { openForm(); });
  document.getElementById("formClose").addEventListener("click", closeForm);
  document.getElementById("formCancel").addEventListener("click", closeForm);
  formEl.addEventListener("submit", onSubmit);
  formEl.addEventListener("input", updateProgress);
  formEl.addEventListener("change", function (e) {
    if (e.target && e.target.matches("[data-media-file]")) {
      handleMediaUpload(e.target);
      return;
    }
    updateProgress();
  });
  formEl.addEventListener("click", function (e) {
    const trigger = e.target.closest("[data-media-trigger]");
    if (!trigger) return;
    e.preventDefault();
    const fileInput = formEl.querySelector('[data-media-file="' + trigger.dataset.mediaTrigger + '"]');
    if (fileInput) fileInput.click();
  });

  document.addEventListener("click", function (e) {
    const mediaLink = e.target.closest("[data-media-open]");
    if (!mediaLink) return;
    const targetPath = mediaLink.getAttribute("data-media-open");
    const resolved = resolveMediaSrc(targetPath);
    if (/^data:/i.test(resolved)) {
      e.preventDefault();
      openMediaSource(targetPath);
    }
  });

  formGroups.addEventListener("click", function (e) {
    const b = e.target.closest("[data-goto]");
    if (!b) return;
    scrollToGroup(b.dataset.goto);
  });
  formScroll.addEventListener("scroll", onFormScroll, { passive: true });
}

/* ---------- Formulario ---------- */
function newEquipo() {
  const now = nowStamp();
  return {
    id_equipo: uuid(),
    institucion: "Clínica San Rafael",
    sede: "Sede Central",
    estado_registro: "Activo",
    moneda: "BOB",
    requiere_preventivo: true,
    creado_en: now,
    actualizado_en: now,
    creado_por: ADMIN_ID
  };
}

function openForm(id) {
  editingId = id || null;
  let record;
  if (editingId) {
    record = equipos.find(function (e) { return e.id_equipo === editingId; });
    if (!record) { toast("No se encontró el equipo"); return; }
  } else {
    record = newEquipo();
  }

  const isEdit = !!editingId;
  document.getElementById("formTitle").textContent = isEdit ? "Editar equipo" : "Nuevo equipo";
  document.getElementById("formSub").textContent = isEdit
    ? (record.nombre_equipo || "Sin nombre") + " · " + (record.codigo_interno || "Sin código")
    : "Completa la información del activo. Los campos con * son obligatorios.";
  document.getElementById("formSave").textContent = isEdit ? "Guardar cambios" : "Crear equipo";

  formGroups.innerHTML = GROUPS.map(function (g) {
    const n = FIELDS.filter(function (f) { return f.grupo === g.id; }).length;
    return '<button type="button" class="form-group-btn" data-goto="' + g.id + '"><span>' + esc(g.label) + '</span><span class="count">' + n + "</span></button>";
  }).join("");

  formScroll.innerHTML = GROUPS.map(function (g) { return renderSection(g, record); }).join("");
  openOverlay("formOverlay");
  formScroll.scrollTop = 0;
  updateProgress();
  setActiveGroup(GROUPS[0].id);

  setTimeout(function () {
    const first = formScroll.querySelector("input:not([readonly]), select, textarea");
    if (first) first.focus({ preventScroll: true });
  }, 80);
}

function renderSection(group, record) {
  const fields = FIELDS.filter(function (f) { return f.grupo === group.id; });
  return '<section class="form-section" id="sec_' + group.id + '" data-group="' + group.id + '">' +
    "<h3>" + esc(group.label) + "</h3>" +
    '<p class="sec-desc">' + esc(group.desc) + "</p>" +
    '<div class="form-grid">' + fields.map(function (f) { return renderField(f, record[f.campo]); }).join("") + "</div>" +
  "</section>";
}

function renderField(f, value) {
  const kind = fieldKind(f);
  const label = LABELS[f.campo] || f.campo;
  const id = "f_" + f.campo;
  const required = f.obligatorio === "si" && !READONLY.has(f.campo);
  const optTag = f.obligatorio === "recomendado" ? '<span class="opt-tag">recomendado</span>' : "";
  const full = kind === "textarea" || MEDIA_FIELDS.has(f.campo) ? " full" : "";
  const typeTag = MEDIA_FIELDS.has(f.campo) ? "imagen" : typeLabel(f.tipo);
  const val = value == null ? "" : value;
  let control = "";

  if (kind === "readonly") {
    control = '<input class="input readonly" id="' + id + '" name="' + f.campo + '" value="' + esc(val) + '" readonly>';
  } else if (MEDIA_FIELDS.has(f.campo)) {
    const resolvedPreview = val ? resolveMediaSrc(val) : MISSING_MEDIA_IMG;
    const uploadIcon = (typeof ICONS !== "undefined" && ICONS.upload)
      ? ICONS.upload
      : '<span class="ic material-symbols-rounded" aria-hidden="true">upload</span>';
    control = '<div class="media-field-box" data-media-box="' + f.campo + '">' +
      '<div class="media-field-preview">' +
        '<img src="' + esc(resolvedPreview) + '" alt="' + esc(label) + '" onerror="this.onerror=null;this.src=\'' + MISSING_MEDIA_IMG + '\';">' +
      "</div>" +
      '<div class="media-field-controls">' +
        '<input class="input readonly mono" type="text" id="' + id + '" name="' + f.campo + '" value="' + esc(val) + '" readonly placeholder="Sin imagen cargada">' +
        '<div class="media-field-actions">' +
          '<input type="file" id="file_' + f.campo + '" accept="image/*" data-media-file="' + f.campo + '" hidden>' +
          '<button type="button" class="btn media-upload-btn" data-media-trigger="' + f.campo + '">' + uploadIcon + "Subir imagen</button>" +
          '<span class="media-field-limit">Ruta en solo lectura · máx. 1,2 MB</span>' +
        "</div>" +
      "</div>" +
    "</div>";
  } else if (kind === "enum") {
    control = '<select class="select" id="' + id + '" name="' + f.campo + '"><option value="">Seleccionar…</option>' +
      (ENUMS[f.campo] || []).map(function (o) {
        return '<option value="' + esc(o) + '"' + (String(val) === o ? " selected" : "") + ">" + esc(o) + "</option>";
      }).join("") + "</select>";
  } else if (kind === "bool") {
    control = '<select class="select" id="' + id + '" name="' + f.campo + '"><option value="">Seleccionar…</option>' +
      '<option value="true"' + (isTrue(val) ? " selected" : "") + ">Sí</option>" +
      '<option value="false"' + (val === false || val === "false" ? " selected" : "") + ">No</option></select>";
  } else if (kind === "date") {
    control = '<input class="input" type="date" id="' + id + '" name="' + f.campo + '" value="' + esc(val) + '">';
  } else if (kind === "number") {
    control = '<input class="input" type="number" id="' + id + '" name="' + f.campo + '" value="' + esc(val) + '"' +
      (f.campo === "valor_compra" ? ' step="0.01"' : "") + ">";
  } else if (kind === "textarea") {
    control = '<textarea class="input" id="' + id + '" name="' + f.campo + '" rows="2" placeholder="' + esc(f.ejemplo || "") + '">' + esc(val) + "</textarea>";
  } else {
    control = '<input class="input" type="text" id="' + id + '" name="' + f.campo + '" value="' + esc(val) + '" placeholder="' + esc(f.ejemplo || "") + '">';
  }

  let hint = "";
  if (kind === "readonly") hint = "Generado automáticamente por el sistema.";
  else if (MEDIA_FIELDS.has(f.campo)) hint = "La ruta no se edita manualmente; usa «Subir imagen» para cargar o reemplazar el archivo.";
  else if (f.campo === "motivo_no_operativo") hint = "Obligatorio si el estado operativo no es «Operativo».";
  else if (f.regla) hint = f.regla;

  return '<div class="field' + full + '" data-field="' + f.campo + '">' +
    '<label for="' + id + '">' + esc(label) +
      (required ? ' <span class="req">*</span>' : "") + optTag +
      '<span class="type-tag">' + esc(typeTag) + "</span>" +
    "</label>" +
    control +
    (hint ? '<div class="field-hint">' + esc(hint) + "</div>" : "") +
    '<div class="field-error" hidden></div>' +
  "</div>";
}

function scrollToGroup(groupId) {
  const target = document.getElementById("sec_" + groupId);
  if (!target) return;
  groupLockUntil = Date.now() + 900;
  formScroll.scrollTo({ top: target.offsetTop - 2, behavior: "smooth" });
  setActiveGroup(groupId);
}

function setActiveGroup(groupId) {
  formGroups.querySelectorAll("[data-goto]").forEach(function (b) {
    b.classList.toggle("active", b.dataset.goto === groupId);
  });
}

function onFormScroll() {
  if (formScrollTick || Date.now() < groupLockUntil) return;
  formScrollTick = true;
  requestAnimationFrame(function () {
    formScrollTick = false;
    const sections = Array.prototype.slice.call(formScroll.querySelectorAll(".form-section"));
    if (!sections.length) return;
    let active = sections[0].dataset.group;
    const atBottom = formScroll.scrollTop + formScroll.clientHeight >= formScroll.scrollHeight - 8;
    sections.forEach(function (s) {
      if (s.offsetTop - formScroll.scrollTop <= 52) active = s.dataset.group;
    });
    if (atBottom) active = sections[sections.length - 1].dataset.group;
    if (active) setActiveGroup(active);
  });
}

function updateProgress() {
  const required = FIELDS.filter(function (f) { return f.obligatorio === "si" && !READONLY.has(f.campo); });
  let filled = 0;
  required.forEach(function (f) {
    const el = formEl.elements[f.campo];
    if (el && String(el.value).trim() !== "") filled++;
  });
  formProgress.textContent = filled + " de " + required.length + " campos obligatorios completos";
}

function clearErrors() {
  formScroll.querySelectorAll(".field.invalid").forEach(function (field) {
    field.classList.remove("invalid");
    const err = field.querySelector(".field-error");
    if (err) { err.hidden = true; err.textContent = ""; }
  });
}

function markError(campo, message) {
  const field = formScroll.querySelector('.field[data-field="' + campo + '"]');
  if (!field) return;
  field.classList.add("invalid");
  const err = field.querySelector(".field-error");
  if (err) { err.textContent = message; err.hidden = false; }
}

function onSubmit(e) {
  e.preventDefault();
  clearErrors();

  const fd = new FormData(formEl);
  const data = {};
  FIELDS.forEach(function (f) {
    const raw = fd.get(f.campo);
    data[f.campo] = raw == null ? "" : String(raw).trim();
  });

  FIELDS.forEach(function (f) {
    const kind = fieldKind(f);
    if (kind === "bool") {
      data[f.campo] = data[f.campo] === "" ? "" : data[f.campo] === "true";
    } else if (kind === "number" && data[f.campo] !== "") {
      const n = Number(data[f.campo]);
      if (Number.isFinite(n)) data[f.campo] = n;
    }
  });

  const errors = [];
  FIELDS.forEach(function (f) {
    if (f.obligatorio !== "si" || READONLY.has(f.campo)) return;
    const v = data[f.campo];
    if (v === "" || v == null) errors.push([f.campo, "Este campo es obligatorio."]);
  });

  if (data.estado_operativo && data.estado_operativo !== "Operativo" && !data.motivo_no_operativo) {
    errors.push(["motivo_no_operativo", "Indica el motivo por el que el equipo no está operativo."]);
  }

  const code = String(data.codigo_interno || "").trim().toLowerCase();
  const duplicate = code && equipos.some(function (x) {
    return String(x.codigo_interno || "").trim().toLowerCase() === code &&
      x.id_equipo !== (editingId || data.id_equipo);
  });
  if (duplicate) errors.push(["codigo_interno", "Este código interno ya está registrado."]);

  if (errors.length) {
    errors.forEach(function (pair) { markError(pair[0], pair[1]); });
    const first = formScroll.querySelector(".field.invalid");
    if (first) {
      formScroll.scrollTo({ top: Math.max(first.offsetTop - 70, 0), behavior: "smooth" });
      const section = first.closest(".form-section");
      if (section) setActiveGroup(section.dataset.group);
    }
    toast("Revisa los campos marcados");
    return;
  }

  const now = nowStamp();
  if (editingId) {
    const idx = equipos.findIndex(function (x) { return x.id_equipo === editingId; });
    if (idx < 0) { toast("No se encontró el equipo"); return; }
    const prev = equipos[idx];
    data.id_equipo = editingId;
    data.creado_en = prev.creado_en || now;
    data.creado_por = prev.creado_por || ADMIN_ID;
    data.actualizado_en = now;
    equipos[idx] = data;
    saveState();
    renderAll();
    closeForm();
    if (typeof logAction === "function") {
      logAction("update", "Equipo actualizado: " + (data.nombre_equipo || "Sin nombre"),
        "Código " + (data.codigo_interno || "sin código") + " · estado " + (data.estado_operativo || "sin definir") + ".",
        "edit_note");
    }
    toast("Equipo actualizado correctamente");
  } else {
    data.id_equipo = data.id_equipo || uuid();
    data.creado_en = now;
    data.creado_por = ADMIN_ID;
    data.actualizado_en = now;
    equipos.unshift(data);
    saveState();
    renderAll();
    closeForm();
    if (typeof logAction === "function") {
      logAction("create", "Equipo creado: " + (data.nombre_equipo || "Sin nombre"),
        "Código " + (data.codigo_interno || "sin código") + " · categoría " + (data.categoria || "sin definir") + ".",
        "add_circle");
    }
    toast("Equipo creado correctamente");
  }
}

function closeForm() {
  closeOverlay("formOverlay");
  editingId = null;
}

/* ---------- Detalle ---------- */
function formatDetailValue(f, value, record) {
  if (BOOLS.has(f.campo)) return isTrue(value) ? "Sí" : "No";
  if (f.campo === "valor_compra") {
    const n = Number(value);
    if (!Number.isFinite(n)) return esc(value);
    const currency = record.moneda || "";
    return '<span class="mono">' + esc((currency ? currency + " " : "") + n.toLocaleString("es-BO")) + "</span>";
  }
  if (f.campo === "creado_en" || f.campo === "actualizado_en") return esc(fmtDateTime(value));
  if (f.campo === "fecha_eos") {
    const iso = String(value).slice(0, 10);
    const expired = iso && iso < nowStamp().slice(0, 10);
    return '<span class="mono">' + esc(fmtDate(value)) + '</span> <span class="badge ' + (expired ? "b-danger" : "b-ok") + '">' +
      (expired ? "Fuera de soporte" : "Soporte vigente") + "</span>";
  }
  if (f.campo === "codigo_emd") {
    return '<span class="code-chip">' + esc(value) + "</span>";
  }
  if (DATES.has(f.campo)) return '<span class="mono">' + esc(fmtDate(value)) + "</span>";
  if (/_url$/.test(f.campo)) {
    const s = String(value);
    if (/^(https?:\/\/|assets\/|documentos\/|uploads\/|data:)/i.test(s)) {
      return '<a href="' + esc(s) + '" data-media-open="' + esc(s) + '" target="_blank" rel="noopener">Abrir archivo</a>';
    }
    return '<span class="mono">' + esc(s) + "</span>";
  }
  if (f.campo === "id_equipo" || f.campo === "creado_por" || f.campo === "proveedor_id" || f.campo === "tecnico_responsable_id") {
    return '<span class="mono">' + esc(value) + "</span>";
  }
  if (/codigo|numero_serie|registro_sanitario|(^|_)pn($|_)|(^|_)sib($|_)/i.test(f.campo)) {
    return '<span class="mono">' + esc(value) + "</span>";
  }
  return esc(value);
}

const MISSING_MEDIA_IMG = "assets/img/faltante.svg";

function mediaExpectedPath(record, fileName) {
  if (typeof CMMSRutas !== "undefined") {
    return CMMSRutas.buildDocPath("equipo", record, "Fotografía", fileName).relativePath;
  }
  return "uploads/EQUIPOS/" + fileName;
}

function mediaGuideHtml(guide, hidden) {
  if (!guide) return "";
  return '<div data-media-fallback' + (hidden ? " hidden" : "") + ' style="margin-top:5px;padding-top:5px;border-top:1px dashed var(--border);font-size:9.3px;line-height:1.38;color:var(--muted);white-space:normal;word-break:break-word">' +
    '<div><b>Ruta:</b> <code class="mono" style="font-size:8.9px;color:var(--text-primary)">' + esc(guide.path) + "</code></div>" +
    "<div><b>Tamaño:</b> " + esc(guide.dimensions) + "</div>" +
    "<div><b>Formatos:</b> " + esc(guide.formats) + "</div>" +
  "</div>";
}

function mediaCard(label, url, icon, caption, guide) {
  const has = url && String(url).trim();
  const resolved = has ? resolveMediaSrc(has) : "";
  const fallbackHandler = "this.onerror=null;this.src='" + MISSING_MEDIA_IMG +
    "';var c=this.closest('.media-card');if(c){c.classList.add('media-empty');var g=c.querySelector('[data-media-fallback]');if(g)g.hidden=false;}";
  const thumb = has
    ? '<img src="' + esc(resolved) + '" alt="' + esc(label) + '" loading="lazy" onerror="' + fallbackHandler + '">'
    : '<img src="' + MISSING_MEDIA_IMG + '" alt="Sin imagen (' + esc(label) + ')" loading="lazy">';
  const inner = '<span class="media-thumb">' + thumb + "</span>" +
    '<span class="media-meta"><b>' + esc(label) + "</b><span>" + esc(caption) + "</span>" +
    mediaGuideHtml(guide, !!has) + "</span>";
  if (!has) return '<div class="media-card media-empty">' + inner + "</div>";
  return '<a class="media-card" href="' + esc(has) + '" data-media-open="' + esc(has) + '" target="_blank" rel="noopener" title="Abrir ' + esc(label) + '">' + inner + "</a>";
}

function renderMediaStrip(record) {
  const qr = record.qr_imagen_url || "";
  const photo = record.foto_url || "";
  const label = record.etiqueta_placa_url || "";
  const formats = ".png, .jpg, .webp, .svg";
  return '<div class="detail-media">' +
    mediaCard("Código QR", qr, "qr_code_2", qr ? "Abrir imagen del QR" : (record.codigo_qr ? "Código: " + record.codigo_qr : "Sin imagen"), {
      path: mediaExpectedPath(record, "qr.png"),
      dimensions: "320×320 px (cuadrado)",
      formats: formats
    }) +
    mediaCard("Fotografía", photo, "photo_camera", photo ? "Abrir fotografía" : "Sin fotografía", {
      path: mediaExpectedPath(record, "foto.png"),
      dimensions: "480×320 px (5:3)",
      formats: formats
    }) +
    mediaCard("Etiqueta / placa", label, "badge", label ? "Abrir matrícula" : "Sin imagen de placa", {
      path: mediaExpectedPath(record, "etiqueta.png"),
      dimensions: "480×320 px (5:3)",
      formats: formats
    }) +
  "</div>";
}

function openDetail(id) {
  const record = equipos.find(function (e) { return e.id_equipo === id; });
  if (!record) return;
  detailId = id;

  document.getElementById("detailHead").innerHTML =
    '<div class="eyebrow">Equipo · ' + esc(record.codigo_interno || "Sin código") + "</div>" +
    '<h2 id="detailTitle">' + esc(record.nombre_equipo || "Sin nombre") + "</h2>" +
    '<div class="drawer-sub">' +
      esc(record.marca || "") +
      (record.marca && record.modelo ? " · " : "") +
      esc(record.modelo || "") +
      (record.numero_serie ? " · S/N " + esc(record.numero_serie) : "") +
    "</div>" +
    '<div class="drawer-badges">' +
      estadoBadge(record.estado_operativo) +
      criticidadBadge(record.criticidad) +
      (isTrue(record.soporte_vital) ? '<span class="badge b-teal">Soporte vital</span>' : "") +
      (record.fecha_eos ? (String(record.fecha_eos).slice(0, 10) < nowStamp().slice(0, 10)
        ? '<span class="badge b-danger">EOS vencido</span>'
        : '<span class="badge b-ok">EOS vigente</span>') : "") +
      (record.categoria && record.categoria !== "Soporte vital" ? '<span class="badge b-gray">' + esc(record.categoria) + "</span>" : "") +
    "</div>";

  const body = GROUPS.map(function (g) {
    const mediaFields = { qr_imagen_url: 1, foto_url: 1, etiqueta_placa_url: 1 };
    const rows = FIELDS.filter(function (f) {
      return f.grupo === g.id && !(g.id === "Identificacion" && mediaFields[f.campo]);
    }).map(function (f) {
      const value = record[f.campo];
      if (value === "" || value == null) return "";
      const display = formatDetailValue(f, value, record);
      if (!display) return "";
      return '<div class="detail-row"><dt>' + esc(LABELS[f.campo] || f.campo) + "</dt><dd>" + display + "</dd></div>";
    }).join("");
    let extra = "";
    if (g.id === "Identificacion") extra = renderMediaStrip(record);
    if (g.id === "Documentos" && typeof renderDetailDocs === "function") extra = renderDetailDocs(record);
    if (!rows && !extra) return "";
    return '<div class="detail-group"><h4>' + esc(g.label) + "</h4>" + rows + extra + "</div>";
  }).join("");

  document.getElementById("detailBody").innerHTML = body ||
    '<div class="empty"><span class="ic">' + ICONS.box + "</span><h3>Sin información</h3><p>Este registro aún no tiene datos completos.</p></div>";

  const foot = document.getElementById("detailFoot");
  foot.innerHTML =
    '<button class="btn" id="detailDelete">' + ICONS.trash + "Eliminar</button>" +
    '<button class="btn primary" id="detailEdit">' + ICONS.pencil + "Editar equipo</button>";
  document.getElementById("detailDelete").addEventListener("click", function () { requestDelete(id); });
  document.getElementById("detailEdit").addEventListener("click", function () {
    closeDetail();
    openForm(id);
  });

  openOverlay("detailOverlay");
}

function closeDetail() {
  closeOverlay("detailOverlay");
  detailId = null;
}

function requestDelete(id) {
  const record = equipos.find(function (e) { return e.id_equipo === id; });
  if (!record) return;
  askConfirm({
    title: "Eliminar equipo",
    message: "Se eliminará <strong>" + esc(record.nombre_equipo || "Sin nombre") + "</strong> (" +
      esc(record.codigo_interno || "sin código") + ") del catálogo. Esta acción no se puede deshacer.",
    confirmLabel: "Eliminar equipo",
    onConfirm: function () {
      equipos = equipos.filter(function (e) { return e.id_equipo !== id; });
      saveState();
      renderAll();
      if (detailId === id) closeDetail();
      if (typeof logAction === "function") {
        logAction("delete", "Equipo eliminado: " + (record.nombre_equipo || "Sin nombre"),
          "Código " + (record.codigo_interno || "sin código") + ".", "delete");
      }
      toast("Equipo eliminado");
    }
  });
}
