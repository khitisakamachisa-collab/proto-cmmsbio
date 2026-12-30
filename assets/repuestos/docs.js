const REP_DOCS_KEY = "cmms_biomedico_documentos_repuestos_v1";
const REP_DOC_MAX_BYTES = 1.2 * 1024 * 1024;
let repDocuments = {};
const REP_PHOTOS_KEY = "cmms_biomedico_fotos_repuestos_v1";
let repPhotos = {};

function repEnsureMediaOverlays() {
  if (document.getElementById("repPhotosOverlay")) return;
  document.body.insertAdjacentHTML("beforeend",
    '<div class="overlay" id="repPhotosOverlay" aria-hidden="true"><div class="modal rep-photo-dialog" role="dialog" aria-modal="true" aria-labelledby="repPhotosTitle">' +
      '<div class="modal-head"><div><div class="eyebrow">Fotografías del repuesto</div><h2 class="modal-title" id="repPhotosTitle"></h2><div class="modal-sub" id="repPhotosSub"></div></div>' +
      '<button class="icon-btn" type="button" data-rep-media-close="photos" aria-label="Cerrar"><span class="ic material-symbols-rounded">close</span></button></div>' +
      '<div class="modal-body rep-media-body"><input class="input" type="file" id="repPhotosInput" accept="image/*" multiple><div id="repPhotosList"></div></div>' +
      '<div class="modal-foot"><div></div><div class="modal-foot-actions"><button class="btn" type="button" data-rep-media-close="photos">Cerrar</button></div></div></div></div>' +
    '<div class="overlay" id="repQrOverlay" aria-hidden="true"><div class="modal small" role="dialog" aria-modal="true" aria-labelledby="repQrTitle">' +
      '<div class="modal-head"><div><div class="eyebrow">Identificación UGEM</div><h2 class="modal-title" id="repQrTitle">Etiqueta QR</h2><div class="modal-sub" id="repQrSub"></div></div>' +
      '<button class="icon-btn" type="button" data-rep-media-close="qr" aria-label="Cerrar"><span class="ic material-symbols-rounded">close</span></button></div>' +
      '<div class="modal-body rep-qr-body" id="repQrBody"></div>' +
      '<div class="modal-foot"><button class="btn" type="button" data-rep-media-close="qr">Cerrar</button><button class="btn primary" type="button" id="repQrPrint"><span class="ic material-symbols-rounded">print</span>Imprimir etiqueta</button></div></div></div>');
  document.querySelectorAll("[data-rep-media-close]").forEach(function (button) {
    button.addEventListener("click", function () {
      repCloseOverlay(button.dataset.repMediaClose === "photos" ? "repPhotosOverlay" : "repQrOverlay");
    });
  });
  ["repPhotosOverlay", "repQrOverlay"].forEach(function (id) {
    document.getElementById(id).addEventListener("click", function (event) {
      if (event.target === event.currentTarget) repCloseOverlay(id);
    });
  });
}

function repInitPhotos() {
  try {
    repPhotos = JSON.parse(localStorage.getItem(REP_PHOTOS_KEY) || "{}");
  } catch (e) { repPhotos = {}; }
}

function repOpenPhotos(id) {
  const record = repDocumentRecord(id);
  if (!record) return;
  if (!window.GestorDocumentos) {
    repToast("El gestor de archivos no está disponible.");
    return;
  }
  const folderPath = "uploads/REPUESTOS/" + (record.codigo_interno || record.id_repuesto) + "/FOTOS";
  window.GestorDocumentos.open({
    eyebrow: "Fotografías del repuesto",
    title: record.nombre || "Repuesto",
    subtitle: function (count) { return (record.codigo_interno || "Sin código") + " · " + count + " fotografía(s)"; },
    folder: folderPath,
    isPhoto: true,
    documents: function () {
      return (repPhotos[id] || []).map(function (p) {
        return {
          id: p.id,
          name: p.name || "Fotografía",
          type: p.type || "Fotografía",
          url: p.url,
          path: p.ruta_relativa || (folderPath + "/" + (p.name || "foto.jpg")),
          size: p.size || 0,
          date: p.added_at ? fmtDate(p.added_at) : ""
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
    types: ["Fotografía del repuesto", "Lote / empaque", "Estado en resguardo", "Otro"],
    multiple: false,
    maxBytes: REP_DOC_MAX_BYTES,
    uploadHelp: "Formatos de imagen (.png, .jpg, .webp). Hasta 1,2 MB por archivo.",
    onError: repToast,
    onUpload: function (files, formData) {
      const file = files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function (event) {
        repPhotos[id] = repPhotos[id] || [];
        repPhotos[id].unshift({
          id: uuid(),
          name: file.name,
          type: formData.type || "Fotografía del repuesto",
          url: event.target.result,
          ruta_relativa: folderPath + "/" + file.name.replace(/\s+/g, "_"),
          size: file.size,
          added_at: nowStamp()
        });
        try {
          localStorage.setItem(REP_PHOTOS_KEY, JSON.stringify(repPhotos));
          if (typeof repRenderTable === "function") repRenderTable();
          if (window.GestorDocumentos) window.GestorDocumentos.refresh();
          repToast("Fotografía adjuntada.");
        } catch (e) {
          repToast("No hay espacio disponible para guardar la fotografía.", true);
        }
      };
      reader.readAsDataURL(file);
    },
    onView: function (item) {
      if (!item || !item.url) return;
      const win = window.open(item.url, "_blank");
      if (win) win.opener = null;
      else repToast("El navegador bloqueó la nueva pestaña.");
    },
    onDownload: function (item) {
      if (!item || !item.url) return;
      const a = document.createElement("a");
      a.href = item.url;
      a.download = item.name || "fotografia";
      document.body.appendChild(a);
      a.click();
      a.remove();
    },
    onDelete: function (item) {
      if (!item || !confirm("¿Eliminar la fotografía " + (item.name || "") + "?")) return;
      repPhotos[id] = (repPhotos[id] || []).filter(function (photo) { return photo.id !== item.id; });
      localStorage.setItem(REP_PHOTOS_KEY, JSON.stringify(repPhotos));
      if (typeof repRenderTable === "function") repRenderTable();
      if (window.GestorDocumentos) window.GestorDocumentos.refresh();
      repToast("Fotografía eliminada.");
    }
  });
}

function repOpenQr(id) {
  const record = repDocumentRecord(id);
  if (!record) return;
  repEnsureMediaOverlays();
  const code = "UGEM-" + (record.codigo_interno || record.codigo_fabricante || record.id_repuesto);
  document.getElementById("repQrSub").textContent = record.nombre || "Repuesto";
  document.getElementById("repQrBody").innerHTML =
    '<div class="rep-qr-print"><span class="rep-qr-icon material-symbols-rounded">qr_code_2</span><div><b>' + esc(record.nombre || "Repuesto") + '</b><code>' + esc(code) + '</code></div></div>';
  document.getElementById("repQrPrint").onclick = function () {
    const win = window.open("", "_blank");
    if (!win) { repToast("El navegador bloqueó la impresión."); return; }
    win.document.write("<html><head><title>Etiqueta UGEM</title></head><body style='font-family:Arial;text-align:center;padding:30px'><div style='font-size:72px'>QR</div><h2>" +
      esc(record.nombre || "Repuesto") + "</h2><h1>" + esc(code) + "</h1></body></html>");
    win.document.close();
    win.focus();
    win.print();
  };
  repOpenOverlay("repQrOverlay");
}

function repInitDocuments() {
  try {
    const saved = localStorage.getItem(REP_DOCS_KEY);
    if (saved !== null) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) repDocuments = parsed;
    }
  } catch (e) {
    repToast("No se pudieron cargar los documentos de repuestos.");
  }
}

function repDocumentsFor(record) {
  return record && record.id_repuesto ? (repDocuments[record.id_repuesto] || []) : [];
}

function repPersistDocuments() {
  try {
    localStorage.setItem(REP_DOCS_KEY, JSON.stringify(repDocuments));
    return true;
  } catch (e) {
    return false;
  }
}

function repDocumentRecord(id) {
  return repuestos.find(function (item) { return item.id_repuesto === id; });
}

function repOpenDocuments(id) {
  const record = repDocumentRecord(id);
  if (!record) return;
  if (!window.GestorDocumentos) {
    repToast("El gestor de documentos no está disponible.");
    return;
  }
  window.GestorDocumentos.open({
    eyebrow: "Documentos del repuesto",
    title: record.nombre || "Repuesto sin nombre",
    subtitle: function (count) { return (record.codigo_interno || "Sin código") + " · " + count + " documento(s)"; },
    folder: "uploads/REPUESTOS/" + (record.codigo_interno || record.id_repuesto),
    documents: function () { return repDocumentsFor(record); },
    id: "id",
    name: function (doc) { return doc.nombre + " · " + doc.archivo; },
    type: "tipo",
    mime: "mime",
    size: "size",
    date: function (doc) { return fmtDate(doc.added_at); },
    path: "ruta_relativa",
    accept: ".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.png,.jpg,.jpeg,.webp,.svg",
    types: ["Factura de compra", "Ficha técnica", "Certificado de calidad", "Garantía", "Otro"],
    customName: true,
    uploadHelp: "Facturas, fichas técnicas, certificados de calidad y garantías. Hasta 1,2 MB por archivo.",
    multiple: false,
    maxBytes: REP_DOC_MAX_BYTES,
    onError: repToast,
    onUpload: function (files, formData) { repSaveDocumentFiles(files, formData, record); },
    onView: repViewDocument,
    onDownload: repDownloadDocument,
    onPath: function (doc) { repToast("Ruta: " + doc.ruta_relativa); },
    onDelete: repDeleteDocument
  });
}

function repSaveDocumentFiles(files, formData, record) {
  const file = files[0];
  if (!file) return;
  const customName = formData.type === "Otro" ? formData.customName : "";
  if (formData.type === "Otro" && !customName) {
    repToast("Escribe un nombre personalizado para el documento.");
    return;
  }
  if (file.size > REP_DOC_MAX_BYTES) {
    repToast("El archivo supera el límite de 1,2 MB.");
    return;
  }

  const currentDocs = repDocumentsFor(record);
  const used = currentDocs.map(function (doc) {
    const parts = String(doc.ruta_relativa || "").split("/");
    return parts.length >= 2 ? parts.slice(-2).join("/") : parts.join("/");
  });
  const path = CMMSRutas.buildDocPath("repuesto", record, formData.type, file.name, used);
  const reader = new FileReader();
  reader.onload = function (event) {
    const doc = {
      id: uuid(),
      nombre: customName || file.name.replace(/\.[^.]+$/, ""),
      archivo: file.name,
      tipo: formData.type,
      ruta_relativa: path.relativePath,
      subcarpeta: path.subfolder,
      mime: file.type || "application/octet-stream",
      size: file.size,
      url: event.target.result,
      added_at: nowStamp(),
      added_by: "Usuario local"
    };
    const previous = currentDocs.slice();
    repDocuments[record.id_repuesto] = [doc].concat(previous);
    if (!repPersistDocuments()) {
      repDocuments[record.id_repuesto] = previous;
      repToast("No hay espacio en el navegador para guardar el documento.");
      return;
    }
    CMMSRutas.syncEntityMeta("repuesto", record, repDocumentsFor(record));
    repRenderTable();
    repRefreshDetailIfOpen(record.id_repuesto);
    repToast("Documento adjuntado al repuesto.");
    if (window.GestorDocumentos) window.GestorDocumentos.refresh();
  };
  reader.onerror = function () { repToast("No se pudo leer el archivo seleccionado."); };
  reader.readAsDataURL(file);
}

function repViewDocument(doc) {
  if (!doc || !doc.url) {
    repToast("No hay contenido disponible para este documento.");
    return;
  }
  const link = document.createElement("a");
  link.href = doc.url;
  link.target = "_blank";
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function repDownloadDocument(doc) {
  if (!doc || !doc.url) {
    repToast("No hay contenido descargable para este documento.");
    return;
  }
  const link = document.createElement("a");
  link.href = doc.url;
  link.download = doc.archivo || doc.nombre || "documento";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function repDeleteDocument(doc) {
  if (!doc || !window.confirm("¿Eliminar el documento " + doc.nombre + "?")) return;
  const entry = Object.keys(repDocuments).find(function (id) {
    return repDocuments[id].some(function (item) { return item.id === doc.id; });
  });
  if (!entry) return;
  const owner = repDocumentRecord(entry);
  const previous = repDocuments[entry];
  const remaining = previous.filter(function (item) { return item.id !== doc.id; });
  if (remaining.length) repDocuments[entry] = remaining;
  else delete repDocuments[entry];
  if (!repPersistDocuments()) {
    repDocuments[entry] = previous;
    repToast("No se pudo actualizar el almacenamiento de documentos.");
    return;
  }
  if (owner) CMMSRutas.syncEntityMeta("repuesto", owner, repDocumentsFor(owner));
  repRenderTable();
  if (owner) repRefreshDetailIfOpen(owner.id_repuesto);
  repToast("Documento eliminado.");
}

function repDeleteAttachments(record) {
  const id = record.id_repuesto;
  const docs = repDocuments[id];
  const mediaMap = repLoadMediaMap();
  const updatedMedia = Object.assign({}, mediaMap);
  let mediaChanged = false;
  [record.foto_url, record.etiqueta_placa_url].forEach(function (path) {
    if (path && !repuestos.some(function (item) {
      return item.id_repuesto !== id && (item.foto_url === path || item.etiqueta_placa_url === path);
    }) && Object.prototype.hasOwnProperty.call(updatedMedia, path)) {
      delete updatedMedia[path];
      mediaChanged = true;
    }
  });
  const hasDocs = Array.isArray(docs) && docs.length > 0;
  if (hasDocs) {
    delete repDocuments[id];
    if (!repPersistDocuments()) {
      repDocuments[id] = docs;
      repToast("No se pudieron actualizar los documentos del repuesto.");
      return false;
    }
  }
  if (mediaChanged && !repSaveMediaMap(updatedMedia)) {
    if (hasDocs) {
      repDocuments[id] = docs;
      repPersistDocuments();
    }
    repToast("No se pudieron actualizar las imágenes del repuesto.");
    return false;
  }
  if (hasDocs) CMMSRutas.syncEntityMeta("repuesto", record, []);
  return true;
}
