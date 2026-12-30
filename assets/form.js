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
const FORM_ATTACHMENT_FIELDS = new Set(["qr_imagen_url", "foto_url", "etiqueta_placa_url", "manual_url"]);
const FORM_HIDDEN_AUDIT_FIELDS = new Set(["creado_en", "actualizado_en", "creado_por"]);
const SUPPLIER_LS_KEY = "cmms_biomedico_proveedores_v1";
const SUPPLIER_CONTACT_LS_KEY = "cmms_biomedico_contactos_proveedores_v1";
const SUPPLIER_MANUAL_VALUE = "__OTRO__";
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
    fuente_clasificacion: "Manual",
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
    const n = FIELDS.filter(function (f) {
      return f.grupo === g.id && !FORM_ATTACHMENT_FIELDS.has(f.campo) && !FORM_HIDDEN_AUDIT_FIELDS.has(f.campo);
    }).length;
    if (!n) return "";
    return '<button type="button" class="form-group-btn" data-goto="' + g.id + '"><span>' + esc(g.label) + '</span><span class="count">' + n + "</span></button>";
  }).join("");

  formScroll.innerHTML = GROUPS.map(function (g) { return renderSection(g, record); }).filter(Boolean).join("");
  bindCatalogCascade();
  initInheritanceState(record);
  bindSupplierSelect(record);
  openOverlay("formOverlay");
  formScroll.scrollTop = 0;
  updateProgress();
  setActiveGroup(GROUPS[0].id);

  setTimeout(function () {
    const first = formScroll.querySelector("input:not([readonly]), select, textarea");
    if (first) first.focus({ preventScroll: true });
  }, 80);
}

const INHERITABLE_FIELDS = new Set(["categoria", "subcategoria", "soporte_vital", "puntaje_criticidad", "criticidad", "frecuencia_preventivo_dias"]);

function renderSection(group, record) {
  let fields = FIELDS.filter(function (f) {
    return f.grupo === group.id && !FORM_ATTACHMENT_FIELDS.has(f.campo) &&
      !FORM_HIDDEN_AUDIT_FIELDS.has(f.campo) &&
      f.campo !== "id_catalogo" && f.campo !== "grupo_numero" &&
      f.campo !== "subgrupo_numero" && f.campo !== "mpa_oficial" && f.campo !== "tiempo_mp_minutos";
  });
  if (!fields.length) return "";
  // Regla E: dentro de Clasificación, categoria y subcategoria van inmediatamente tras el selector y el banner
  if (group.id === "Clasificacion") {
    const priorityOrder = { categoria: 1, subcategoria: 2 };
    const top = fields.filter(function (f) { return priorityOrder[f.campo]; })
      .sort(function (a, b) { return priorityOrder[a.campo] - priorityOrder[b.campo]; });
    const rest = fields.filter(function (f) { return !priorityOrder[f.campo]; });
    fields = top.concat(rest);
  }
  const cascade = group.id === "Clasificacion" ? renderCatalogCascade(record) : "";
  return '<section class="form-section" id="sec_' + group.id + '" data-group="' + group.id + '">' +
    "<h3>" + esc(group.label) + "</h3>" +
    '<p class="sec-desc">' + esc(group.desc) + "</p>" +
    '<div class="form-grid">' + cascade + fields.map(function (f) { return renderField(f, record[f.campo]); }).join("") + "</div>" +
  "</section>";
}

let lastCatalogSelection = null;

function setOriginBadge(fieldName, mode) {
  if (!formScroll) return;
  const host = formScroll.querySelector('[data-origin-badge="' + fieldName + '"]');
  if (!host) return;
  if (mode === "inherited") {
    host.innerHTML = '<span class="origin-badge inherited">Heredado del catálogo</span>';
  } else if (mode === "custom") {
    host.innerHTML = '<span class="origin-badge custom">Personalizado</span>';
  } else {
    host.innerHTML = "";
  }
}

function hasAnyManualOverride() {
  if (!formEl) return false;
  let found = false;
  INHERITABLE_FIELDS.forEach(function (campo) {
    const el = formEl.elements[campo];
    if (el && el.dataset && el.dataset.override === "true") found = true;
  });
  return found;
}

function syncFuenteClasificacion(baseFuente) {
  if (!formEl) return;
  const fuenteEl = formEl.elements.fuente_clasificacion;
  if (!fuenteEl) return;
  const catId = (document.getElementById("f_id_catalogo") || {}).value || "";
  const current = baseFuente || fuenteEl.value || "Manual";
  const overridden = hasAnyManualOverride();
  if (!catId && current !== "Clasificador_IA") {
    fuenteEl.value = "Manual";
  } else if (overridden) {
    fuenteEl.value = "Mixto";
  } else if (current === "Clasificador_IA") {
    fuenteEl.value = "Clasificador_IA";
  } else {
    fuenteEl.value = "Manual";
  }
}

function initInheritanceState(record) {
  if (!formEl || !window.CMMSCatalogoOficial) return;
  const fuenteEl = formEl.elements.fuente_clasificacion;
  if (fuenteEl && !fuenteEl.value) fuenteEl.value = "Manual";

  const catId = record && record.id_catalogo;
  const item = catId ? window.CMMSCatalogoOficial.findById(catId) : null;
  if (item) {
    const expected = {
      categoria: window.CMMSCatalogoOficial.mapGrupoToCategoria(item.grupo_numero, !!item.es_apoyo_vital),
      subcategoria: item.nombre_equipo_oficial,
      soporte_vital: item.es_apoyo_vital ? "true" : "false",
      puntaje_criticidad: String(window.CMMSCatalogoOficial.computePuntajeCriticidad(item)),
      criticidad: window.CMMSCatalogoOficial.suggestCriticidad(item),
      frecuencia_preventivo_dias: String(window.CMMSCatalogoOficial.mpaToPreventivoDias(item.mpa_oficial))
    };
    INHERITABLE_FIELDS.forEach(function (campo) {
      const el = formEl.elements[campo];
      if (!el) return;
      const val = el.value == null ? "" : String(el.value).trim();
      if (!val) {
        delete el.dataset.override;
        setOriginBadge(campo, "");
      } else if (val === String(expected[campo])) {
        delete el.dataset.override;
        setOriginBadge(campo, "inherited");
      } else {
        el.dataset.override = "true";
        setOriginBadge(campo, "custom");
      }
    });
  } else {
    INHERITABLE_FIELDS.forEach(function (campo) {
      const el = formEl.elements[campo];
      if (el) delete el.dataset.override;
      setOriginBadge(campo, "");
    });
  }

  INHERITABLE_FIELDS.forEach(function (campo) {
    const el = formEl.elements[campo];
    if (!el) return;
    const markOverride = function (ev) {
      if (!ev || !ev.isTrusted) return;
      el.dataset.override = "true";
      const catSelected = !!((document.getElementById("f_id_catalogo") || {}).value);
      const fuenteVal = fuenteEl ? fuenteEl.value : "Manual";
      setOriginBadge(campo, "custom");
      if (catSelected || fuenteVal === "Clasificador_IA") {
        syncFuenteClasificacion(fuenteVal);
      } else if (fuenteEl) {
        fuenteEl.value = "Manual";
      }
    };
    el.addEventListener("input", markOverride);
    el.addEventListener("change", markOverride);
  });
}

function renderCatalogCascade(record) {
  if (!window.CMMSCatalogoOficial || !window.CMMSCatalogoOficial.isLoaded()) {
    return '<div class="manual-warning" role="alert" style="grid-column:1/-1">No se pudo cargar el catálogo oficial. Verifique que el archivo exista en assets/data/</div>';
  }
  const groups = window.CMMSCatalogoOficial.getGroups();
  const currentGrupo = record.grupo_numero || "";
  const currentId = record.id_catalogo || "";
  const itemsInGroup = currentGrupo
    ? window.CMMSCatalogoOficial.getActiveItems().filter(function (x) { return x.grupo_numero === currentGrupo; })
    : [];
  const selectedItem = currentId ? window.CMMSCatalogoOficial.findById(currentId) : null;
  const inheritHtml = selectedItem ? buildInheritBanner(selectedItem) : "";
  return '<div class="catalog-cascade-box" id="catalogCascadeBox">' +
    '<div class="catalog-cascade-head"><span class="ic material-symbols-rounded" aria-hidden="true">menu_book</span>Homologación · Catálogo Oficial de Equipos (RM 0129/2026 Anexo 1)</div>' +
    '<div class="form-grid">' +
      '<div class="field"><label for="catCascGrupo">Grupo oficial (01–09)</label>' +
        '<select class="select" id="catCascGrupo"><option value="">Seleccionar grupo…</option>' +
        groups.map(function (g) {
          return '<option value="' + esc(g.numero) + '"' + (g.numero === currentGrupo ? " selected" : "") + ">" + esc(g.numero + " — " + g.nombre) + "</option>";
        }).join("") + '</select></div>' +
      '<div class="field"><label for="catCascSearch">Buscar en subgrupo</label>' +
        '<input class="input" type="search" id="catCascSearch" placeholder="Filtrar equipo oficial…" autocomplete="off"></div>' +
      '<div class="field full"><label for="catCascItem">Subgrupo / Equipo oficial</label>' +
        '<select class="select" id="catCascItem"><option value="">' + (currentGrupo ? "Seleccionar equipo oficial…" : "Primero elige un grupo") + "</option>" +
        itemsInGroup.map(function (it) {
          return '<option value="' + esc(it.id_catalogo) + '"' + (it.id_catalogo === currentId ? " selected" : "") + ">" +
            esc(it.subgrupo_numero + ". " + it.nombre_equipo_oficial + " (MPA " + it.mpa_oficial + " · " + it.tiempo_mp_minutos + " min)") + "</option>";
        }).join("") + '</select></div>' +
      '<div class="field"><label for="f_mpa_oficial">MPA oficial (al año)</label><input class="input readonly mono" id="f_mpa_oficial" name="mpa_oficial" value="' + esc(record.mpa_oficial == null ? "" : record.mpa_oficial) + '" readonly placeholder="Heredado"></div>' +
      '<div class="field"><label for="f_tiempo_mp_minutos">Tiempo MP (minutos)</label><input class="input readonly mono" id="f_tiempo_mp_minutos" name="tiempo_mp_minutos" value="' + esc(record.tiempo_mp_minutos == null ? "" : record.tiempo_mp_minutos) + '" readonly placeholder="Heredado"></div>' +
      '<input type="hidden" id="f_id_catalogo" name="id_catalogo" value="' + esc(currentId) + '">' +
      '<input type="hidden" id="f_grupo_numero" name="grupo_numero" value="' + esc(currentGrupo) + '">' +
      '<input type="hidden" id="f_subgrupo_numero" name="subgrupo_numero" value="' + esc(record.subgrupo_numero == null ? "" : record.subgrupo_numero) + '">' +
    '</div>' +
    '<div id="catInheritBanner">' + inheritHtml + '</div>' +
  '</div>';
}

function buildInheritBanner(item) {
  const ge = window.CMMSCatalogoOficial && typeof window.CMMSCatalogoOficial.computeGE === "function"
    ? window.CMMSCatalogoOficial.computeGE(item)
    : Number(item.puntaje_funcion_default || 0) + Number(item.puntaje_riesgo_default || 0) + Number(item.puntaje_requisitos_default || 0);
  return '<div class="catalog-inherit-banner">' +
    '<span class="ic material-symbols-rounded" aria-hidden="true">info</span>' +
    '<span>Heredado de <b>' + esc(item.id_catalogo) + '</b></span>' +
    '<span>· MPA: <b>' + esc(item.mpa_oficial) + '/año</b></span>' +
    '<span>· Tiempo MP: <b>' + esc(item.tiempo_mp_minutos) + ' min</b></span>' +
    '<span>· Apoyo vital: <b>' + (item.es_apoyo_vital ? "Sí" : "No") + '</b></span>' +
    '<span>· GE base: <b>' + ge + '</b></span>' +
  '</div>';
}

function populateCascadeItems(grupo, query, selectedId) {
  const itemSel = document.getElementById("catCascItem");
  if (!itemSel || !window.CMMSCatalogoOficial) return;
  if (!grupo) {
    itemSel.innerHTML = '<option value="">Primero elige un grupo</option>';
    return;
  }
  const q = String(query || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const rows = window.CMMSCatalogoOficial.getActiveItems().filter(function (it) {
    if (it.grupo_numero !== grupo) return false;
    if (!q) return true;
    const hay = String(it.nombre_equipo_oficial + " " + it.id_catalogo).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    return hay.indexOf(q) !== -1;
  });
  itemSel.innerHTML = '<option value="">Seleccionar equipo oficial…</option>' +
    rows.map(function (it) {
      return '<option value="' + esc(it.id_catalogo) + '"' + (it.id_catalogo === selectedId ? " selected" : "") + ">" +
        esc(it.subgrupo_numero + ". " + it.nombre_equipo_oficial + " (MPA " + it.mpa_oficial + " · " + it.tiempo_mp_minutos + " min)") + "</option>";
    }).join("");
}

function applyCascadeSelection(item, confirmedChange) {
  if (!formEl || !item || !window.CMMSCatalogoOficial) return;
  const setVal = function (id, val) {
    const el = document.getElementById(id);
    if (el) el.value = val == null ? "" : String(val);
  };
  setVal("f_id_catalogo", item.id_catalogo);
  setVal("f_grupo_numero", item.grupo_numero);
  setVal("f_subgrupo_numero", item.subgrupo_numero);
  setVal("f_mpa_oficial", item.mpa_oficial);
  setVal("f_tiempo_mp_minutos", item.tiempo_mp_minutos);

  const nameEl = formEl.elements.nombre_equipo;
  if (nameEl && (!nameEl.value.trim() || confirmedChange)) {
    nameEl.value = item.nombre_equipo_oficial;
  }

  // Regla B: categoria y subcategoria (respetando override manual)
  const catEl = formEl.elements.categoria;
  if (catEl && catEl.dataset.override !== "true") {
    catEl.value = window.CMMSCatalogoOficial.mapGrupoToCategoria(item.grupo_numero, !!item.es_apoyo_vital);
    setOriginBadge("categoria", "inherited");
  }
  const subEl = formEl.elements.subcategoria;
  if (subEl && subEl.dataset.override !== "true") {
    subEl.value = item.nombre_equipo_oficial;
    setOriginBadge("subcategoria", "inherited");
  }

  // Regla C: soporte_vital (respetando override manual)
  const vitalEl = formEl.elements.soporte_vital;
  if (vitalEl && vitalEl.dataset.override !== "true") {
    vitalEl.value = item.es_apoyo_vital ? "true" : "false";
    setOriginBadge("soporte_vital", "inherited");
  }

  // Regla A: puntaje_criticidad = Math.min(10, Math.max(1, Math.round(GE / 2)))
  const critScoreEl = formEl.elements.puntaje_criticidad;
  if (critScoreEl && critScoreEl.dataset.override !== "true") {
    critScoreEl.value = String(window.CMMSCatalogoOficial.computePuntajeCriticidad(item));
    setOriginBadge("puntaje_criticidad", "inherited");
  }

  // Regla D: Pre-sugerencia de criticidad solo si está vacía y sin override manual
  const critEl = formEl.elements.criticidad;
  if (critEl && !String(critEl.value || "").trim() && critEl.dataset.override !== "true") {
    critEl.value = window.CMMSCatalogoOficial.suggestCriticidad(item);
    setOriginBadge("criticidad", "inherited");
  }

  // clase_riesgo permanece 100% manual (no se toca)

  const freqEl = formEl.elements.frecuencia_preventivo_dias;
  const freqDias = window.CMMSCatalogoOficial.mpaToPreventivoDias(item.mpa_oficial);
  if (freqEl && freqEl.dataset.override !== "true" && freqDias) {
    freqEl.value = String(freqDias);
    setOriginBadge("frecuencia_preventivo_dias", "inherited");
  }
  syncFuenteClasificacion();
  const banner = document.getElementById("catInheritBanner");
  if (banner) banner.innerHTML = buildInheritBanner(item);
  lastCatalogSelection = { grupo: item.grupo_numero, id: item.id_catalogo };
  updateProgress();
}

function bindCatalogCascade() {
  const gSel = document.getElementById("catCascGrupo");
  const sInp = document.getElementById("catCascSearch");
  const iSel = document.getElementById("catCascItem");
  if (!gSel || !iSel) return;

  lastCatalogSelection = {
    grupo: gSel.value || "",
    id: (document.getElementById("f_id_catalogo") || {}).value || ""
  };

  gSel.addEventListener("change", function () {
    const newGrupo = gSel.value;
    if (lastCatalogSelection && lastCatalogSelection.id && newGrupo !== lastCatalogSelection.grupo) {
      if (!window.confirm("¿Desea actualizar los valores heredados del catálogo?")) {
        gSel.value = lastCatalogSelection.grupo;
        return;
      }
      lastCatalogSelection = { grupo: newGrupo, id: "" };
      ["f_id_catalogo", "f_grupo_numero", "f_subgrupo_numero", "f_mpa_oficial", "f_tiempo_mp_minutos"].forEach(function (fid) {
        const el = document.getElementById(fid);
        if (el) el.value = "";
      });
      const banner = document.getElementById("catInheritBanner");
      if (banner) banner.innerHTML = "";
    }
    if (sInp) sInp.value = "";
    populateCascadeItems(newGrupo, "", "");
  });

  if (sInp) {
    sInp.addEventListener("input", function () {
      populateCascadeItems(gSel.value, sInp.value, iSel.value);
    });
  }

  iSel.addEventListener("change", function () {
    const newId = iSel.value;
    if (!newId) return;
    const item = window.CMMSCatalogoOficial.findById(newId);
    if (!item) return;
    const hadPrevious = !!(lastCatalogSelection && lastCatalogSelection.id && lastCatalogSelection.id !== newId);
    if (hadPrevious && !window.confirm("¿Desea actualizar los valores heredados del catálogo?")) {
      iSel.value = lastCatalogSelection.id;
      return;
    }
    applyCascadeSelection(item, hadPrevious);
  });
}

function loadMasterSuppliers() {
  let suppliers = [];
  let contacts = [];
  try {
    const rawS = JSON.parse(localStorage.getItem(SUPPLIER_LS_KEY) || "[]");
    if (Array.isArray(rawS)) suppliers = rawS;
  } catch (e) { suppliers = []; }
  try {
    const rawC = JSON.parse(localStorage.getItem(SUPPLIER_CONTACT_LS_KEY) || "[]");
    if (Array.isArray(rawC)) contacts = rawC;
  } catch (e) { contacts = []; }
  return { suppliers: suppliers, contacts: contacts };
}

function formatContactLine(c) {
  if (!c) return "";
  return [c.nombre || "", c.telefono || c.email || ""].filter(Boolean).join(" · ");
}

function resolveSupplierAutofill(supplierId) {
  const master = loadMasterSuppliers();
  const s = master.suppliers.find(function (x) { return x.id_proveedor === supplierId; });
  if (!s) return null;
  const linked = master.contacts.filter(function (c) { return c.proveedor_id === s.id_proveedor; });
  const primaryContact = linked.find(function (c) { return c.es_principal; }) || linked[0] || null;
  const techContact = linked.find(function (c) {
    return /t[eé]cnic|soporte/i.test(String(c.tipo_contacto || "") + " " + String(c.cargo || ""));
  }) || null;
  return {
    nombre_empresa: s.nombre_comercial || s.razon_social || "",
    contacto_principal: primaryContact
      ? formatContactLine(primaryContact)
      : [s.contacto_principal_nombre || "", s.contacto_principal_telefono || s.contacto_principal_email || ""].filter(Boolean).join(" · "),
    contacto_servicio_tecnico: techContact
      ? formatContactLine(techContact)
      : (s.telefono_empresa || s.contacto_principal_telefono || s.email_empresa || "")
  };
}

function setSupplierFieldsReadonly(isReadonly) {
  if (!formEl) return;
  ["nombre_empresa", "contacto_principal", "contacto_servicio_tecnico"].forEach(function (campo) {
    const el = formEl.elements[campo];
    if (!el) return;
    el.readOnly = isReadonly;
    el.classList.toggle("readonly", isReadonly);
  });
}

function bindSupplierSelect(record) {
  if (!formEl) return;
  const sel = formEl.elements.proveedor_id;
  if (!sel) return;
  const master = loadMasterSuppliers();
  const currentId = (record && record.proveedor_id) || "";
  const hasManualName = !currentId && record && String(record.nombre_empresa || "").trim() !== "";
  const foundSupplier = currentId && master.suppliers.some(function (s) { return s.id_proveedor === currentId; });

  if (foundSupplier) {
    sel.value = currentId;
    setSupplierFieldsReadonly(true);
  } else if (hasManualName) {
    sel.value = SUPPLIER_MANUAL_VALUE;
    setSupplierFieldsReadonly(false);
  } else if (!master.suppliers.length) {
    sel.value = "";
    setSupplierFieldsReadonly(false);
  } else {
    sel.value = "";
    setSupplierFieldsReadonly(false);
  }

  sel.addEventListener("change", function () {
    const val = sel.value;
    if (!val) {
      setSupplierFieldsReadonly(false);
      return;
    }
    if (val === SUPPLIER_MANUAL_VALUE) {
      setSupplierFieldsReadonly(false);
      const nameEl = formEl.elements.nombre_empresa;
      if (nameEl) nameEl.focus({ preventScroll: true });
      return;
    }
    const filled = resolveSupplierAutofill(val);
    if (!filled) return;
    ["nombre_empresa", "contacto_principal", "contacto_servicio_tecnico"].forEach(function (campo) {
      const el = formEl.elements[campo];
      if (el) el.value = filled[campo] || "";
    });
    setSupplierFieldsReadonly(true);
    updateProgress();
  });
}

function renderField(f, value) {
  const kind = fieldKind(f);
  const label = LABELS[f.campo] || f.campo;
  const id = "f_" + f.campo;
  const required = f.obligatorio === "si" && !READONLY.has(f.campo);
  const optTag = f.obligatorio === "recomendado" ? '<span class="opt-tag">recomendado</span>' : "";
  const full = kind === "textarea" || MEDIA_FIELDS.has(f.campo) ? " full" : "";
  const typeTag = MEDIA_FIELDS.has(f.campo) ? "imagen" : (f.campo === "proveedor_id" ? "maestro" : typeLabel(f.tipo));
  const val = value == null ? "" : value;
  let control = "";
  let supplierHint = "";

  if (f.campo === "proveedor_id") {
    const master = loadMasterSuppliers();
    const opts = ['<option value="">— Seleccionar proveedor —</option>']
      .concat(master.suppliers.map(function (s) {
        const sLabel = s.nombre_comercial || s.razon_social || s.codigo_interno;
        return '<option value="' + esc(s.id_proveedor) + '"' + (String(val) === s.id_proveedor ? " selected" : "") + ">" + esc(sLabel) + "</option>";
      }))
      .concat(['<option value="' + SUPPLIER_MANUAL_VALUE + '">Otro / No registrado (manual)</option>']);
    control = '<select class="select" id="' + id + '" name="' + f.campo + '">' + opts.join("") + "</select>";
    if (!master.suppliers.length) {
      supplierHint = "No hay proveedores cargados aún; puedes ingresar los datos manualmente.";
    } else {
      supplierHint = "Autocompleta empresa y contactos en solo lectura; usa «Otro / No registrado» para carga manual.";
    }
  } else if (kind === "readonly") {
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
  if (f.campo === "proveedor_id") hint = supplierHint;
  else if (kind === "readonly") hint = "Generado automáticamente por el sistema.";
  else if (MEDIA_FIELDS.has(f.campo)) hint = "La ruta no se edita manualmente; usa «Subir imagen» para cargar o reemplazar el archivo.";
  else if (f.campo === "motivo_no_operativo") hint = "Obligatorio si el estado operativo no es «Operativo».";
  else if (f.regla) hint = f.regla;

  const originSlot = INHERITABLE_FIELDS.has(f.campo)
    ? '<span data-origin-badge="' + f.campo + '"></span>'
    : "";

  return '<div class="field' + full + '" data-field="' + f.campo + '">' +
    '<label for="' + id + '">' + esc(label) +
      (required ? ' <span class="req">*</span>' : "") + optTag + originSlot +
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
  if (data.proveedor_id === SUPPLIER_MANUAL_VALUE) data.proveedor_id = "";
  if (!data.fuente_clasificacion) data.fuente_clasificacion = "Manual";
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
  if (f.campo === "fuente_clasificacion") {
    const cls = value === "Clasificador_IA" ? "b-blue" : (value === "Mixto" ? "b-warn" : "b-gray");
    return '<span class="badge ' + cls + '">' + esc(value) + "</span>";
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
  return '<div class="media-card' + (has ? "" : " media-empty") + '">' + inner + "</div>";
}

function renderMediaStrip(record) {
  const qr = record.qr_imagen_url || "";
  const photo = record.foto_url || "";
  const label = record.etiqueta_placa_url || "";
  const formats = ".png, .jpg, .webp, .svg";
  return '<div class="detail-media">' +
    mediaCard("Código QR", qr, "qr_code_2", qr ? "Imagen registrada" : (record.codigo_qr ? "Código: " + record.codigo_qr : "Sin imagen"), {
      path: mediaExpectedPath(record, "qr.png"),
      dimensions: "320×320 px (cuadrado)",
      formats: formats
    }) +
    mediaCard("Fotografía", photo, "photo_camera", photo ? "Imagen registrada" : "Sin fotografía", {
      path: mediaExpectedPath(record, "foto.png"),
      dimensions: "480×320 px (5:3)",
      formats: formats
    }) +
    mediaCard("Etiqueta / placa", label, "badge", label ? "Imagen registrada" : "Sin imagen de placa", {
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
    '<div class="drawer-head-row"><div><div class="eyebrow">Equipo · ' + esc(record.codigo_interno || "Sin código") + "</div>" +
    '<h2 id="detailTitle">' + esc(record.nombre_equipo || "Sin nombre") + "</h2>" +
    '<div class="drawer-sub">' +
      esc(record.marca || "") + (record.marca && record.modelo ? " · " : "") + esc(record.modelo || "") +
      (record.numero_serie ? " · S/N " + esc(record.numero_serie) : "") +
    "</div>" +
    '<div class="drawer-badges">' + estadoBadge(record.estado_operativo) + criticidadBadge(record.criticidad) +
      (isTrue(record.soporte_vital) ? '<span class="badge b-teal">Soporte vital</span>' : "") +
      (record.fecha_eos ? (String(record.fecha_eos).slice(0, 10) < nowStamp().slice(0, 10)
        ? '<span class="badge b-danger">EOS vencido</span>' : '<span class="badge b-ok">EOS vigente</span>') : "") +
      (record.categoria && record.categoria !== "Soporte vital" ? '<span class="badge b-gray">' + esc(record.categoria) + "</span>" : "") +
    "</div></div><button class=\"icon-btn\" type=\"button\" id=\"detailCloseX\" aria-label=\"Cerrar\"><span class=\"ic material-symbols-rounded\">close</span></button></div>";

  const body = GROUPS.map(function (g) {
    const mediaFields = {
      codigo_qr: 1,
      qr_imagen_url: 1,
      foto_url: 1,
      etiqueta_placa_url: 1
    };
    const rows = FIELDS.filter(function (f) {
      return f.grupo === g.id && !(g.id === "Identificacion" && mediaFields[f.campo]);
    }).map(function (f) {
      const value = record[f.campo];
      if (value === "" || value == null) return "";
      const display = formatDetailValue(f, value, record);
      if (!display) return "";
      return '<div class="detail-row"><dt>' + esc(LABELS[f.campo] || f.campo) + "</dt><dd>" + display + "</dd></div>";
    }).join("");
    if (!rows) return "";
    return '<div class="detail-group"><h4>' + esc(g.label) + "</h4>" + rows + "</div>";
  }).join("");

  document.getElementById("detailBody").innerHTML = body ||
    '<div class="empty"><span class="ic">' + ICONS.box + "</span><h3>Sin información</h3><p>Este registro aún no tiene datos completos.</p></div>";

  const foot = document.getElementById("detailFoot");
  foot.innerHTML = '<button class="btn" type="button" id="detailClose">Cerrar</button>';
  document.getElementById("detailCloseX").addEventListener("click", closeDetail);
  document.getElementById("detailClose").addEventListener("click", closeDetail);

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
