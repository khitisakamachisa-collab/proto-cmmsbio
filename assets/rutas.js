/* =========================================================
   CMMS Biomédico · Convención de rutas y metadatos (uploads/)
   Estándar asociado: docs/GESTION_DOCUMENTAL.md y uploads/README.md
   Las rutas guardadas son siempre relativas a la raíz del proyecto.
   En este prototipo frontend-only, los archivos se limitan a 1.2 MB
   y los .meta.json se simulan en localStorage (cmms_biomedico_meta_v1).
   ========================================================= */

(function () {
  "use strict";

  var STORAGE_ROOT = "uploads";
  var META_KEY = "cmms_biomedico_meta_v1";
  var SEQ_KEY = "cmms_biomedico_rutas_seq_v1";
  var MAX_FILE_BYTES = 1.2 * 1024 * 1024;

  var MIGRATION_NOTE =
    "La migración de la carpeta de almacenamiento (mover todos los documentos y fotos a otro servidor) " +
    "se implementará en la fase con backend real. En este prototipo la ruta es fija y el límite es de 1,2 MB por archivo.";

  var ENTITIES = {
    equipo: {
      key: "equipo",
      label: "Equipos",
      folder: "EQUIPOS",
      prefix: "E",
      digits: 4,
      subfolders: ["DOC", "FOTOS", "CALIBRACION"],
      example: "uploads/EQUIPOS/E0001_Ventilador_Mecanico",
      exampleDoc: "uploads/EQUIPOS/E0001_Ventilador_Mecanico/DOC/manual_usuario.pdf"
    },
    repuesto: {
      key: "repuesto",
      label: "Repuestos",
      folder: "REPUESTOS",
      prefix: "R",
      digits: 4,
      subfolders: ["DOC", "FOTOS"],
      example: "uploads/REPUESTOS/R0001_Sensor_SpO2",
      exampleDoc: "uploads/REPUESTOS/R0001_Sensor_SpO2/DOC/ficha_tecnica.pdf"
    },
    herramienta: {
      key: "herramienta",
      label: "Herramientas",
      folder: "HERRAMIENTAS",
      prefix: "H",
      digits: 4,
      subfolders: ["DOC", "FOTOS", "CALIBRACION"],
      example: "uploads/HERRAMIENTAS/H0001_Multimetro_Fluke_87V",
      exampleDoc: "uploads/HERRAMIENTAS/H0001_Multimetro_Fluke_87V/CALIBRACION/certificado_2026.pdf"
    },
    proveedor: {
      key: "proveedor",
      label: "Proveedores",
      folder: "PROVEEDORES",
      prefix: "P",
      digits: 4,
      subfolders: ["DOC"],
      example: "uploads/PROVEEDORES/P0001_Proveedor_Ejemplo",
      exampleDoc: "uploads/PROVEEDORES/P0001_Proveedor_Ejemplo/DOC/brochure.pdf"
    },
    contrato: {
      key: "contrato",
      label: "Contratos",
      folder: "CONTRATOS",
      prefix: "C",
      digits: 4,
      subfolders: ["DOC"],
      example: "uploads/CONTRATOS/C0001_Contrato_Mantenimiento_Ejemplo",
      exampleDoc: "uploads/CONTRATOS/C0001_Contrato_Mantenimiento_Ejemplo/DOC/contrato_firmado.pdf"
    },
    orden: {
      key: "orden",
      label: "Órdenes de Trabajo",
      folder: "ORDENES",
      prefix: "OT",
      digits: 6,
      subfolders: ["DOC", "FOTOS"],
      example: "uploads/ORDENES/OT000001_Orden_Trabajo_Ejemplo",
      exampleDoc: "uploads/ORDENES/OT000001_Orden_Trabajo_Ejemplo/DOC/informe_servicio.pdf"
    }
  };

  var RULES = [
    "Las rutas guardadas en la aplicación son siempre relativas a la raíz del proyecto (uploads/<ENTIDAD>/<PREFIJO><DIGITOS>_<Nombre_Sanitizado>/<SUBCARPETA>/<archivo.ext>).",
    "El prefijo se asigna una sola vez y no se reutiliza aunque se elimine el registro.",
    "El nombre de carpeta y archivo se sanea en ASCII: sin acentos, sin espacios y sin caracteres especiales.",
    "Ante colisión de nombres dentro de una subcarpeta se añade sufijo _v2, _v3, etc.",
    "Documentos generales van en DOC/, fotografías/etiquetas/placas/QR en FOTOS/ y certificados de calibración en CALIBRACION/.",
    "Cada entidad conserva un archivo .meta.json con código, ruta relativa y listado de archivos (simulado en localStorage, tope 1,2 MB por archivo)."
  ];

  var KNOWN_SEED_CODES = {
    "equipo:bio-uci-0001": { code: "E0001", folder: "E0001_Ventilador_Mecanico" }
  };

  function readJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (raw !== null) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
      }
    } catch (e) { /* almacenamiento no disponible */ }
    return fallback;
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  function isoNow() {
    var d = new Date();
    var p = function (n) { return String(n).padStart(2, "0"); };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) +
      "T" + p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds());
  }

  function resolveEntity(entityKey) {
    if (entityKey === "ot") return ENTITIES.orden;
    return ENTITIES[entityKey] || ENTITIES.equipo;
  }

  function sanitizeSegment(text) {
    var cleaned = String(text == null ? "" : text)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
    return cleaned || "sin_nombre";
  }

  function sanitizeFileName(fileName) {
    var raw = String(fileName == null ? "" : fileName).trim();
    if (!raw) return "archivo";
    var dot = raw.lastIndexOf(".");
    var base = dot > 0 ? raw.slice(0, dot) : raw;
    var ext = dot > 0 ? raw.slice(dot + 1) : "";
    var safeBase = sanitizeSegment(base);
    var safeExt = ext
      ? ext.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]/g, "").toLowerCase()
      : "";
    return safeExt ? safeBase + "." + safeExt : safeBase;
  }

  function recordKey(entityKey, record) {
    var spec = resolveEntity(entityKey);
    if (!record) return "";
    if (typeof record === "string") return spec.key + ":" + record.trim().toLowerCase();
    var code = String(record.codigo_interno || record.code || "").trim().toLowerCase();
    if (code) return spec.key + ":" + code;
    var id = String(record.id_equipo || record.id_repuesto || record.id_herramienta || record.id_proveedor || record.id_contrato || record.id_orden || record.id || "").trim();
    return id ? spec.key + ":id:" + id : "";
  }

  function recordName(entityKey, record) {
    if (!record || typeof record === "string") return "Registro";
    return record.nombre_equipo || record.nombre || record.razon_social || record.numero_contrato || record.codigo_interno || entityKey;
  }

  function nextPrefixCode(entityKey) {
    var spec = resolveEntity(entityKey);
    var seq = readJson(SEQ_KEY, {});
    var current = Number(seq[spec.key]);
    if (!Number.isFinite(current) || current < 1) current = 1;
    var next = current + 1;
    seq[spec.key] = next;
    writeJson(SEQ_KEY, seq);
    return spec.prefix + String(next).padStart(spec.digits, "0");
  }

  function ensureSeqAtLeast(entityKey, num) {
    var spec = resolveEntity(entityKey);
    var seq = readJson(SEQ_KEY, {});
    var current = Number(seq[spec.key]) || 0;
    if (num > current) {
      seq[spec.key] = num;
      writeJson(SEQ_KEY, seq);
    }
  }

  function ensureEntityMeta(entityKey, record) {
    var spec = resolveEntity(entityKey);
    var key = recordKey(spec.key, record);
    var metaStore = readJson(META_KEY, {});

    if (key && metaStore[key]) {
      if (!Array.isArray(metaStore[key].photos)) metaStore[key].photos = [];
      return metaStore[key];
    }

    var known = key ? KNOWN_SEED_CODES[key] : null;
    var code;
    var folder;
    if (known) {
      code = known.code;
      folder = known.folder;
      ensureSeqAtLeast(spec.key, 1);
    } else {
      code = nextPrefixCode(spec.key);
      var suffix = sanitizeSegment(recordName(spec.key, record)).slice(0, 48);
      folder = code + "_" + suffix;
    }

    var meta = {
      entity: spec.key,
      code: code,
      folder: folder,
      relative_path: STORAGE_ROOT + "/" + spec.folder + "/" + folder,
      created_at: (record && record.creado_en) || isoNow(),
      updated_at: isoNow(),
      documents: [],
      photos: [],
      calibration: [],
      notes: "Metadatos simulados en localStorage según docs/GESTION_DOCUMENTAL.md. Tope 1,2 MB por archivo."
    };

    if (key) {
      metaStore[key] = meta;
      writeJson(META_KEY, metaStore);
    }
    return meta;
  }

  function subfolderForDocType(entityKey, docType) {
    var spec = resolveEntity(entityKey);
    if (!spec.subfolders.length) return "";
    var normalized = String(docType || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
    if (spec.subfolders.indexOf("CALIBRACION") !== -1 && /calibraci|metrolog/.test(normalized)) {
      return "CALIBRACION";
    }
    if (spec.subfolders.indexOf("FOTOS") !== -1 && /(foto|imagen|placa|etiqueta|\bqr\b|evidencia_visual)/.test(normalized)) {
      return "FOTOS";
    }
    return spec.subfolders.indexOf("DOC") !== -1 ? "DOC" : (spec.subfolders[0] || "DOC");
  }

  function disambiguateFileName(safeName, subfolder, usedPaths) {
    if (!usedPaths || !usedPaths.length) return safeName;
    var prefix = subfolder ? subfolder + "/" : "";
    var exists = function (candidate) {
      return usedPaths.indexOf(prefix + candidate) !== -1 || usedPaths.indexOf(candidate) !== -1;
    };
    if (!exists(safeName)) return safeName;

    var dot = safeName.lastIndexOf(".");
    var base = dot > 0 ? safeName.slice(0, dot) : safeName;
    var ext = dot > 0 ? safeName.slice(dot) : "";
    var n = 2;
    while (exists(base + "_v" + n + ext)) n++;
    return base + "_v" + n + ext;
  }

  function buildDocPath(entityKey, record, docType, fileName, usedRelativePaths) {
    var meta = ensureEntityMeta(entityKey, record);
    var subfolder = subfolderForDocType(entityKey, docType);
    var safeName = disambiguateFileName(sanitizeFileName(fileName), subfolder, usedRelativePaths || []);
    var relativeInEntity = subfolder ? subfolder + "/" + safeName : safeName;
    return {
      entity: meta.entity,
      code: meta.code,
      folder: meta.folder,
      entityPath: meta.relative_path,
      subfolder: subfolder,
      fileName: safeName,
      relativeInEntity: relativeInEntity,
      relativePath: meta.relative_path + "/" + relativeInEntity
    };
  }

  function relativeInEntityFromDoc(entityKey, record, doc) {
    var meta = ensureEntityMeta(entityKey, record);
    if (doc && doc.ruta_relativa) {
      var prefix = meta.relative_path + "/";
      if (doc.ruta_relativa.indexOf(prefix) === 0) {
        return doc.ruta_relativa.slice(prefix.length);
      }
    }
    var sub = (doc && doc.subcarpeta) || subfolderForDocType(entityKey, doc && doc.tipo);
    var name = sanitizeFileName((doc && (doc.archivo || doc.nombre)) || "archivo");
    return sub ? sub + "/" + name : name;
  }

  function syncEntityMeta(entityKey, record, docsList) {
    var spec = resolveEntity(entityKey);
    var key = recordKey(spec.key, record);
    if (!key) return null;
    var meta = ensureEntityMeta(spec.key, record);
    var documents = [];
    var photos = [];
    var calibration = [];

    (docsList || []).forEach(function (doc) {
      var rel = relativeInEntityFromDoc(spec.key, record, doc);
      var sub = subfolderForDocType(spec.key, doc && doc.tipo);
      if (rel.indexOf("CALIBRACION/") === 0 || sub === "CALIBRACION") {
        if (calibration.indexOf(rel) === -1) calibration.push(rel);
      } else if (rel.indexOf("FOTOS/") === 0 || sub === "FOTOS") {
        if (photos.indexOf(rel) === -1) photos.push(rel);
      } else {
        if (documents.indexOf(rel) === -1) documents.push(rel);
      }
    });

    meta.documents = documents;
    meta.photos = photos;
    meta.calibration = calibration;
    meta.updated_at = isoNow();

    var metaStore = readJson(META_KEY, {});
    metaStore[key] = meta;
    writeJson(META_KEY, metaStore);
    return meta;
  }

  function getEntityMeta(entityKey, record) {
    var spec = resolveEntity(entityKey);
    var key = recordKey(spec.key, record);
    if (!key) return null;
    var metaStore = readJson(META_KEY, {});
    return metaStore[key] || null;
  }

  function listMeta() {
    var metaStore = readJson(META_KEY, {});
    return Object.keys(metaStore).map(function (k) { return metaStore[k]; });
  }

  function clearMetaEntries() {
    /* Mantiene SEQ_KEY intacto para respetar la regla de prefijos no reutilizables. */
    writeJson(META_KEY, {});
  }

  function getStorageSpec() {
    return {
      root: STORAGE_ROOT,
      metaFile: ".meta.json",
      maxFileBytes: MAX_FILE_BYTES,
      migrationNote: MIGRATION_NOTE,
      rules: RULES.slice(),
      entities: Object.keys(ENTITIES).map(function (k) { return ENTITIES[k]; })
    };
  }

  var HELP_PAGES = {
    root: "ayuda",
    assetBase: "../assets",
    usuarios: "ayuda/AyudaUsuarios.html"
  };

  window.CMMSRutas = {
    STORAGE_ROOT: STORAGE_ROOT,
    META_KEY: META_KEY,
    SEQ_KEY: SEQ_KEY,
    MAX_FILE_BYTES: MAX_FILE_BYTES,
    MIGRATION_NOTE: MIGRATION_NOTE,
    ENTITIES: ENTITIES,
    sanitizeSegment: sanitizeSegment,
    sanitizeFileName: sanitizeFileName,
    ensureEntityMeta: ensureEntityMeta,
    subfolderForDocType: subfolderForDocType,
    buildDocPath: buildDocPath,
    syncEntityMeta: syncEntityMeta,
    getEntityMeta: getEntityMeta,
    listMeta: listMeta,
    clearMetaEntries: clearMetaEntries,
    getStorageSpec: getStorageSpec,
    HELP_PAGES: HELP_PAGES
  };
})();
