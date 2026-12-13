const REP_DOCS_KEY = "cmms_biomedico_documentos_repuestos_v1";
const REP_DOC_MAX_BYTES = 1.2 * 1024 * 1024;
let repDocuments = {};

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
