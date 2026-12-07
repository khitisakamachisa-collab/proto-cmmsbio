/* =========================================================
   CMMS Biomédico · documentos adjuntos por equipo
   Los archivos se guardan como data URL en localStorage y su
   ruta lógica sigue la convención de uploads/ (CMMSRutas).
   PENDIENTE (fase con backend real): migrar el almacenamiento
   binario de archivos grandes a IndexedDB / servidor documental
   y retirar la restricción temporal de 1,2 MB.
   ========================================================= */

const DOCS_KEY = "cmms_biomedico_documentos_v1";
/* Límite temporal del prototipo frontend-only (PENDIENTE: retirar al migrar a IndexedDB/backend). */
const DOC_MAX_BYTES = 1.2 * 1024 * 1024;

const DOC_TYPES = [
  "Manual de usuario",
  "Manual técnico",
  "Ficha técnica",
  "Certificado de calibración",
  "Registro sanitario",
  "Certificado de mantenimiento",
  "Fotografía",
  "Otro"
];

let documentos = {};
let docRecordId = null;

loadDocs();

function docUuid() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return "doc-xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function docSeed() {
  const seedList = typeof seedData === "function" ? seedData() : [];
  function recordForKey(key) {
    return seedList.find(function (e) {
      return String(e.codigo_interno || "").trim().toLowerCase() === key;
    }) || { codigo_interno: key };
  }
  function d(key, nombre, tipo, archivo, mime, size, url, at, by) {
    const pathInfo = typeof CMMSRutas !== "undefined"
      ? CMMSRutas.buildDocPath("equipo", recordForKey(key), tipo, archivo)
      : null;
    return {
      id: docUuid(),
      nombre: nombre,
      tipo: tipo,
      archivo: archivo,
      ruta_relativa: pathInfo ? pathInfo.relativePath : "",
      subcarpeta: pathInfo ? pathInfo.subfolder : (/calibraci/i.test(tipo) ? "CALIBRACION" : "DOC"),
      mime: mime,
      size: size,
      url: url,
      added_at: at,
      added_by: by || "Ing. Carlos Mendoza",
      origin: "seed"
    };
  }
  return {
    "bio-uci-0001": [
      d("bio-uci-0001", "Manual de usuario · Savina 300", "Manual de usuario", "manual_usuario_ventilador.html", "text/html", 12480, "documentos/manual_usuario_ventilador.html", "2026-11-20T09:15:00"),
      d("bio-uci-0001", "Manual técnico · mantenimiento", "Manual técnico", "manual_tecnico_ventilador.html", "text/html", 10380, "documentos/manual_tecnico_ventilador.html", "2026-11-20T09:22:00")
    ],
    "bio-uci-0002": [
      d("bio-uci-0002", "Ficha técnica · uMEC12", "Ficha técnica", "ficha_tecnica_monitor.html", "text/html", 8920, "documentos/ficha_tecnica_monitor.html", "2026-11-27T14:05:00", "Ing. María Fernández"),
      d("bio-uci-0002", "Certificado de calibración 2026", "Certificado de calibración", "certificado_calibracion_monitor.html", "text/html", 9640, "documentos/certificado_calibracion_monitor.html", "2026-11-28T16:40:00", "Ing. María Fernández")
    ],
    "bio-emg-0001": [
      d("bio-emg-0001", "Registro sanitario · R Series", "Registro sanitario", "registro_sanitario_desfibrilador.html", "text/html", 11560, "documentos/registro_sanitario_desfibrilador.html", "2026-10-12T11:30:00", "Lic. Andrea Rojas")
    ]
  };
}

function findEquipoByDocKey(key) {
  if (typeof equipos !== "undefined" && Array.isArray(equipos)) {
    const hit = equipos.find(function (e) { return docKeyFor(e) === key; });
    if (hit) return hit;
  }
  if (typeof seedData === "function") {
    const hitSeed = seedData().find(function (e) { return docKeyFor(e) === key; });
    if (hitSeed) return hitSeed;
  }
  return { codigo_interno: key };
}

function usedRelativePathsFor(list, skipDocId) {
  const out = [];
  (list || []).forEach(function (d) {
    if (!d || d.id === skipDocId) return;
    if (d.ruta_relativa) {
      const parts = d.ruta_relativa.split("/");
      if (parts.length >= 2) out.push(parts.slice(-2).join("/"));
      else out.push(d.ruta_relativa);
    }
  });
  return out;
}

function syncAllDocsMeta() {
  if (typeof CMMSRutas === "undefined") return;
  let enriched = false;
  Object.keys(documentos || {}).forEach(function (key) {
    const list = documentos[key] || [];
    const record = findEquipoByDocKey(key);
    list.forEach(function (doc) {
      if (!doc.ruta_relativa) {
        const used = usedRelativePathsFor(list, doc.id);
        const info = CMMSRutas.buildDocPath("equipo", record, doc.tipo, doc.archivo || doc.nombre, used);
        doc.ruta_relativa = info.relativePath;
        doc.subcarpeta = info.subfolder;
        enriched = true;
      }
    });
    CMMSRutas.syncEntityMeta("equipo", record, list);
  });
  if (enriched) saveDocs();
}

function loadDocs() {
  try {
    const raw = localStorage.getItem(DOCS_KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        documentos = parsed;
        return;
      }
    }
  } catch (e) { /* almacenamiento no disponible */ }
  documentos = docSeed();
  saveDocs();
}

function saveDocs() {
  try {
    localStorage.setItem(DOCS_KEY, JSON.stringify(documentos));
    return true;
  } catch (e) {
    return false;
  }
}

function resetDocs() {
  if (typeof CMMSRutas !== "undefined") CMMSRutas.clearMetaEntries();
  documentos = docSeed();
  saveDocs();
  syncAllDocsMeta();
}

function docKeyFor(record) {
  if (!record) return "";
  const code = String(record.codigo_interno || "").trim().toLowerCase();
  return code || "id:" + String(record.id_equipo || "");
}

function docsFor(record) {
  if (!documentos || typeof documentos !== "object") loadDocs();
  return documentos[docKeyFor(record)] || [];
}

function docUuidList() {
  const out = [];
  Object.keys(documentos || {}).forEach(function (key) {
    (documentos[key] || []).forEach(function (d) { out.push({ key: key, doc: d }); });
  });
  return out;
}

function findDoc(docId) {
  let found = null;
  Object.keys(documentos || {}).forEach(function (key) {
    const hit = (documentos[key] || []).find(function (d) { return d.id === docId; });
    if (hit) found = { key: key, doc: hit };
  });
  return found;
}

function docSizeLabel(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return "—";
  if (n < 1024) return n + " B";
  if (n < 1024 * 1024) return (n / 1024).toFixed(n < 10240 ? 1 : 0) + " KB";
  return (n / (1024 * 1024)).toFixed(1) + " MB";
}

function docFileKind(doc) {
  const mime = String(doc.mime || "");
  const name = String(doc.archivo || doc.nombre || "").toLowerCase();
  if (/pdf/.test(mime) || /\.pdf$/.test(name)) return { icon: "picture_as_pdf", cls: "pdf" };
  if (/^image\//.test(mime) || /\.(png|jpe?g|webp|gif|svg)$/.test(name)) return { icon: "image", cls: "img" };
  if (/sheet|excel|csv/.test(mime) || /\.(xlsx?|csv)$/.test(name)) return { icon: "table_chart", cls: "sheet" };
  if (/word|document/.test(mime) || /\.(docx?|txt|rtf)$/.test(name)) return { icon: "description", cls: "doc" };
  if (/html/.test(mime) || /\.html?$/.test(name)) return { icon: "language", cls: "html" };
  return { icon: "draft", cls: "other" };
}

function docTypeOptions(selected) {
  return DOC_TYPES.map(function (t) {
    return '<option value="' + esc(t) + '"' + (t === selected ? " selected" : "") + ">" + esc(t) + "</option>";
  }).join("");
}

function docDisplayName(doc) {
  return (doc && (doc.nombre_personalizado || doc.nombre)) || "Documento";
}

function docPathFor(doc) {
  return (doc && (doc.ruta_relativa || doc.archivo)) || "";
}

function docFolderIcon() {
  return (typeof ICONS !== "undefined" && ICONS.folder)
    ? ICONS.folder
    : '<span class="ic material-symbols-rounded" aria-hidden="true">folder_open</span>';
}

function revealDocPath(doc, triggerBtn) {
  const path = docPathFor(doc);
  if (!path) {
    toast("Este documento no tiene ruta registrada");
    return;
  }
  const card = triggerBtn ? triggerBtn.closest(".doc-item, .detail-doc") : null;
  const box = card ? card.querySelector("[data-doc-path-box]") : null;
  if (box) box.hidden = !box.hidden;

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(path).then(function () {
      toast("Ruta copiada: " + path);
    }).catch(function () {
      toast("Ruta: " + path);
    });
  } else {
    toast("Ruta: " + path);
  }
}

function docCard(doc) {
  const kind = docFileKind(doc);
  const title = docDisplayName(doc);
  const path = docPathFor(doc);
  return '<div class="doc-item" data-doc-id="' + esc(doc.id) + '">' +
    '<div class="doc-type-icon ' + kind.cls + '"><span class="ic material-symbols-rounded" aria-hidden="true">' + kind.icon + "</span></div>" +
    '<div class="doc-info">' +
      '<div class="doc-name">' + esc(title) + "</div>" +
      '<div class="doc-meta">' + esc(doc.tipo) + " · " + docSizeLabel(doc.size) + " · " + esc(fmtDate(doc.added_at)) + "</div>" +
      '<div class="doc-file">' + esc(doc.archivo) + "</div>" +
      '<div class="doc-path-box" data-doc-path-box hidden><code>' + esc(path) + "</code></div>" +
    "</div>" +
    '<div class="doc-actions">' +
      '<button class="icon-btn" type="button" data-doc-path="' + esc(doc.id) + '" title="Ver o copiar ruta (' + esc(path) + ')" aria-label="Ver o copiar ruta del archivo">' + docFolderIcon() + "</button>" +
      '<button class="icon-btn" type="button" data-doc-open="' + esc(doc.id) + '" title="Abrir en una pestaña nueva" aria-label="Abrir documento">' + ICONS.eye + "</button>" +
      '<button class="icon-btn" type="button" data-doc-download="' + esc(doc.id) + '" title="Descargar" aria-label="Descargar documento">' + ICONS.download + "</button>" +
      '<button class="icon-btn danger" type="button" data-doc-delete="' + esc(doc.id) + '" title="Eliminar documento" aria-label="Eliminar documento">' + ICONS.trash + "</button>" +
    "</div>" +
  "</div>";
}

function syncDocCustomNameField() {
  const typeEl = document.getElementById("docType");
  const wrap = document.getElementById("docCustomWrap");
  const input = document.getElementById("docCustomName");
  if (!typeEl || !wrap || !input) return;
  const isOther = typeEl.value === "Otro";
  wrap.hidden = !isOther;
  input.required = isOther;
  if (!isOther) input.value = "";
}

function renderDocDialog(record) {
  docRecordId = record.id_equipo;
  const docs = docsFor(record);
  document.getElementById("docTitle").textContent = record.nombre_equipo || "Equipo sin nombre";
  document.getElementById("docSub").textContent =
    (record.codigo_interno || "Sin código") + " · " + docs.length + (docs.length === 1 ? " documento" : " documentos");

  document.getElementById("docBody").innerHTML =
    '<form class="doc-upload" id="docForm">' +
      '<div class="doc-upload-head">' +
        '<span class="doc-upload-icon">' + ICONS.attach + "</span>" +
        '<div><b>Adjuntar documento</b><p>Manuales, certificados, fichas técnicas o fotografías. Hasta 1,2 MB por archivo.</p></div>' +
      "</div>" +
      '<div class="doc-upload-fields">' +
        '<div class="field"><label for="docType">Tipo de documento</label><select class="select" id="docType">' + docTypeOptions("Manual de usuario") + "</select></div>" +
        '<div class="field"><label for="docFile">Archivo</label><input class="input doc-file-input" type="file" id="docFile" accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.html,.png,.jpg,.jpeg,.webp,.svg"></div>' +
        '<button class="btn primary" type="submit">' + ICONS.upload + "Adjuntar</button>" +
      "</div>" +
      '<div class="field doc-custom-wrap" id="docCustomWrap" hidden>' +
        '<label for="docCustomName">Nombre del documento <span class="req">*</span></label>' +
        '<input class="input" type="text" id="docCustomName" maxlength="120" placeholder="Ej.: Acta de recepción, Protocolo de limpieza…">' +
      "</div>" +
      '<div class="doc-file-name" id="docFileName">Ningún archivo seleccionado</div>' +
    "</form>" +
    '<div class="doc-list-head"><span>Archivos del equipo</span><span>' + docs.length + " en total</span></div>" +
    (docs.length
      ? '<div class="doc-list">' + docs.map(docCard).join("") + "</div>"
      : '<div class="doc-empty"><span class="ic material-symbols-rounded">folder_off</span><p>Este equipo todavía no tiene documentos adjuntos.</p><span>Usa el formulario de arriba para cargar el primero.</span></div>');

  document.getElementById("docForm").addEventListener("submit", onDocSubmit);
  document.getElementById("docType").addEventListener("change", function () {
    syncDocCustomNameField();
    if (this.value === "Otro") {
      const customInput = document.getElementById("docCustomName");
      if (customInput) customInput.focus();
    }
  });
  document.getElementById("docFile").addEventListener("change", function (e) {
    const f = e.target.files && e.target.files[0];
    const label = document.getElementById("docFileName");
    if (label) label.textContent = f ? f.name + " · " + docSizeLabel(f.size) : "Ningún archivo seleccionado";
  });
  syncDocCustomNameField();
}

function currentDocRecord() {
  return equipos.find(function (e) { return e.id_equipo === docRecordId; }) || null;
}

function onDocSubmit(e) {
  e.preventDefault();
  const record = currentDocRecord();
  if (!record) return;
  const input = document.getElementById("docFile");
  const file = input && input.files && input.files[0];
  const typeEl = document.getElementById("docType");
  const tipo = typeEl ? typeEl.value : "Otro";
  const customEl = document.getElementById("docCustomName");
  const customName = tipo === "Otro" && customEl ? customEl.value.trim() : "";

  if (tipo === "Otro" && !customName) {
    toast("Escribe un nombre personalizado para el documento");
    if (customEl) customEl.focus();
    return;
  }
  if (!file) { toast("Selecciona un archivo para adjuntar"); return; }
  if (file.size > DOC_MAX_BYTES) {
    toast("El archivo supera 1,2 MB. Usa un archivo más pequeño.");
    return;
  }

  const reader = new FileReader();
  reader.onload = function (ev) {
    const key = docKeyFor(record);
    if (!documentos[key]) documentos[key] = [];
    const used = usedRelativePathsFor(documentos[key]);
    const pathInfo = typeof CMMSRutas !== "undefined"
      ? CMMSRutas.buildDocPath("equipo", record, tipo, file.name, used)
      : null;
    const displayName = customName || file.name.replace(/\.[^.]+$/, "");
    const doc = {
      id: docUuid(),
      nombre: displayName,
      nombre_personalizado: customName,
      tipo: tipo,
      archivo: file.name,
      ruta_relativa: pathInfo ? pathInfo.relativePath : "",
      subcarpeta: pathInfo ? pathInfo.subfolder : (/calibraci/i.test(tipo) ? "CALIBRACION" : "DOC"),
      mime: file.type || "application/octet-stream",
      size: file.size,
      url: ev.target.result,
      added_at: nowStamp(),
      added_by: "Usuario local",
      origin: "local"
    };
    documentos[key].unshift(doc);
    if (!saveDocs()) {
      documentos[key].shift();
      toast("No hay espacio en el navegador. Elimina documentos antiguos.");
      return;
    }
    if (typeof CMMSRutas !== "undefined") {
      CMMSRutas.syncEntityMeta("equipo", record, documentos[key]);
    }
    if (typeof logAction === "function") {
      logAction("document", "Documento adjuntado: " + displayName,
        (record.nombre_equipo || "Equipo") + " · " + tipo + " · " + docSizeLabel(file.size) +
        (doc.ruta_relativa ? " · " + doc.ruta_relativa : "") + ".", "description");
    }
    toast("Documento adjuntado al equipo");
    renderDocDialog(record);
    renderTable();
    if (typeof detailId !== "undefined" && detailId === record.id_equipo) openDetail(record.id_equipo);
  };
  reader.onerror = function () { toast("No se pudo leer el archivo"); };
  reader.readAsDataURL(file);
}

function openDoc(doc) {
  if (!doc) return;
  if (/^data:/i.test(doc.url)) {
    fetch(doc.url).then(function (r) { return r.blob(); }).then(function (blob) {
      const url = URL.createObjectURL(blob);
      const win = window.open(url, "_blank");
      if (win) win.opener = null;
      else downloadDoc(doc);
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    }).catch(function () { downloadDoc(doc); });
  } else {
    window.open(doc.url, "_blank", "noopener");
  }
}

function downloadDoc(doc) {
  if (!doc) return;
  const a = document.createElement("a");
  a.href = doc.url;
  a.download = doc.archivo || doc.nombre || "documento";
  document.body.appendChild(a);
  a.click();
  a.remove();
  toast("Descargando " + (doc.archivo || "documento"));
}

function deleteDocById(docId) {
  const found = findDoc(docId);
  if (!found) return;
  const record = equipos.find(function (e) { return docKeyFor(e) === found.key; });
  askConfirm({
    title: "Eliminar documento",
    message: "Se eliminará <strong>" + esc(found.doc.nombre) + "</strong> de " +
      (record ? esc(record.nombre_equipo || "este equipo") : "este equipo") + ". Esta acción no se puede deshacer.",
    confirmLabel: "Eliminar documento",
    onConfirm: function () {
      documentos[found.key] = documentos[found.key].filter(function (d) { return d.id !== docId; });
      const remaining = documentos[found.key];
      if (!remaining.length) delete documentos[found.key];
      saveDocs();
      if (typeof CMMSRutas !== "undefined") {
        CMMSRutas.syncEntityMeta("equipo", record || { codigo_interno: found.key }, remaining);
      }
      if (typeof logAction === "function") {
        logAction("document", "Documento eliminado: " + found.doc.nombre,
          (record ? record.nombre_equipo : "Equipo") + " · " + found.doc.tipo + ".", "delete");
      }
      toast("Documento eliminado");
      renderTable();
      if (record && docRecordId === record.id_equipo && document.getElementById("docOverlay").classList.contains("open")) {
        renderDocDialog(record);
      }
      if (typeof detailId !== "undefined" && record && detailId === record.id_equipo) openDetail(record.id_equipo);
    }
  });
}

function openDocuments(id) {
  const record = equipos.find(function (e) { return e.id_equipo === id; });
  if (!record) return;
  renderDocDialog(record);
  openOverlay("docOverlay");
}

function renderDetailDocs(record) {
  const docs = docsFor(record);
  return '<div class="detail-docs">' +
    '<div class="detail-docs-head"><span>Archivos adjuntos</span>' +
      '<button class="link-btn" type="button" data-open-docs="' + esc(record.id_equipo) + '">Gestionar documentos</button>' +
    "</div>" +
    (docs.length
      ? '<div class="detail-doc-list">' + docs.map(function (doc) {
          const kind = docFileKind(doc);
          const title = docDisplayName(doc);
          const path = docPathFor(doc);
          return '<div class="detail-doc">' +
            '<span class="detail-doc-icon ' + kind.cls + ' material-symbols-rounded">' + kind.icon + "</span>" +
            '<div class="detail-doc-main"><b>' + esc(title) + '</b><span>' + esc(doc.tipo) + " · " + docSizeLabel(doc.size) + "</span>" +
              '<div class="doc-path-box" data-doc-path-box hidden><code>' + esc(path) + "</code></div>" +
            "</div>" +
            '<div class="doc-actions">' +
              '<button class="icon-btn" type="button" data-doc-path="' + esc(doc.id) + '" title="Ver o copiar ruta (' + esc(path) + ')" aria-label="Ver o copiar ruta del archivo">' + docFolderIcon() + "</button>" +
              '<button class="icon-btn" type="button" data-doc-open="' + esc(doc.id) + '" title="Abrir documento" aria-label="Abrir documento">' + ICONS.eye + "</button>" +
              '<button class="icon-btn" type="button" data-doc-download="' + esc(doc.id) + '" title="Descargar documento" aria-label="Descargar documento">' + ICONS.download + "</button>" +
            "</div>" +
          "</div>";
        }).join("") + "</div>"
      : '<p class="detail-doc-empty">Sin documentos adjuntos. Usa «Gestionar documentos» para cargar manuales o certificados.</p>') +
    "</div>";
}

function initDocs() {
  loadDocs();
  syncAllDocsMeta();
  const overlay = document.getElementById("docOverlay");
  if (!overlay) return;
  document.getElementById("docClose").addEventListener("click", function () { closeOverlay("docOverlay"); });
  document.getElementById("docDone").addEventListener("click", function () { closeOverlay("docOverlay"); });
  overlay.addEventListener("click", function (e) {
    if (e.target === overlay) closeOverlay("docOverlay");
  });

  document.addEventListener("click", function (e) {
    const pathBtn = e.target.closest("[data-doc-path]");
    if (pathBtn) {
      e.preventDefault();
      const found = findDoc(pathBtn.dataset.docPath);
      if (found) revealDocPath(found.doc, pathBtn);
      return;
    }
    const openBtn = e.target.closest("[data-doc-open]");
    if (openBtn) {
      e.preventDefault();
      const found = findDoc(openBtn.dataset.docOpen);
      if (found) openDoc(found.doc);
      return;
    }
    const dlBtn = e.target.closest("[data-doc-download]");
    if (dlBtn) {
      e.preventDefault();
      const found = findDoc(dlBtn.dataset.docDownload);
      if (found) downloadDoc(found.doc);
      return;
    }
    const delBtn = e.target.closest("[data-doc-delete]");
    if (delBtn) {
      e.preventDefault();
      deleteDocById(delBtn.dataset.docDelete);
      return;
    }
    const manageBtn = e.target.closest("[data-open-docs]");
    if (manageBtn) {
      e.preventDefault();
      openDocuments(manageBtn.dataset.openDocs);
    }
  });
}
