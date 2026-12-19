/* =========================================================
   CMMS Biomédico · Convención de rutas y metadatos (uploads/)
   Fuente única de verdad: uploads/README.md
   Las rutas guardadas son siempre relativas a la raíz del proyecto.
   En este prototipo frontend-only, los archivos .meta.json se
   simulan en localStorage (cmms_biomedico_meta_v1); en la fase
   con backend real se persistirán en el sistema de archivos.
   ========================================================= */

(function () {
  "use strict";

  var STORAGE_ROOT = "uploads";
  var META_KEY = "cmms_biomedico_meta_v1";
  var SEQ_KEY = "cmms_biomedico_rutas_seq_v1";

  var MIGRATION_NOTE =
    "La migración de la carpeta de almacenamiento (mover todos los documentos a otra ubicación) " +
    "se implementará en la fase con backend real. En este prototipo la ruta es fija y definida una sola vez.";

  var ENTITIES = {
    equipo: {
      key: "equipo",
      label: "Equipos",
      folder: "EQUIPOS",
      prefix: "E",
      digits: 4,
      subfolders: ["DOC", "CALIBRACION"],
      example: "uploads/EQUIPOS/E0001_Ventilador_Mecanico",
      exampleDoc: "uploads/EQUIPOS/E0001_Ventilador_Mecanico/DOC/manual_usuario.pdf"
    },
    repuesto: {
      key: "repuesto",
      label: "Repuestos",
      folder: "REPUESTOS",
      prefix: "R",
      digits: 4,
      subfolders: ["DOC"],
      example: "uploads/REPUESTOS/R0001_Sensor_SpO2",
      exampleDoc: "uploads/REPUESTOS/R0001_Sensor_SpO2/DOC/ficha_tecnica.pdf"
    },
    herramienta: {
      key: "herramienta",
      label: "Herramientas",
      folder: "HERRAMIENTAS",
      prefix: "H",
      digits: 4,
      subfolders: ["DOC", "CALIBRACION"],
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
    usuario: {
      key: "usuario",
      label: "Usuarios",
      prefix: "U",
      folder: "USUARIOS",
      digits: 4,
      subfolders: [],
      example: "uploads/USUARIOS/U0001_Usuario_Ejemplo",
      exampleDoc: "uploads/USUARIOS/U0001_Usuario_Ejemplo/.meta.json"
    },
    ot: {
      key: "ot",
      label: "Órdenes de Trabajo",
      folder: "OT",
      prefix: "OT",
      digits: 4,
      subfolders: ["DOC"],
      example: "uploads/OT/OT0001_Orden_Trabajo_Ejemplo",
      exampleDoc: "uploads/OT/OT0001_Orden_Trabajo_Ejemplo/DOC/informe_servicio.pdf"
    },
    reporte: {
      key: "reporte",
      label: "Reportes",
      folder: "REPORTES",
      prefix: "REP_AAAAMMDD_Tipo",
      digits: 0,
      subfolders: [],
      example: "uploads/REPORTES/REP_20261206_Inventario",
      exampleDoc: "uploads/REPORTES/REP_20261206_Inventario/REP_20261206_Inventario.pdf"
    }
  };

  var RULES = [
    "Las rutas guardadas en la aplicación son siempre relativas a la raíz del proyecto (uploads/...).",
    "El prefijo se asigna una sola vez y no se reutiliza aunque se elimine el registro.",
    "El nombre de carpeta y archivo se sanea: sin acentos, sin espacios y sin caracteres especiales.",
    "Los documentos generales van en DOC/ y los certificados de calibración en CALIBRACION/.",
    "Cada entidad conserva un archivo .meta.json con código, ruta relativa y listado de archivos para recuperación.",
    "Los reportes exportados siguen el patrón REP_AAAAMMDD_Tipo.pdf."
  ];

  /* Correspondencia conocida de los ejemplos físicos en uploads/ */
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
    if (!record) return "";
    if (typeof record === "string") return entityKey + ":" + record.trim().toLowerCase();
    var code = String(record.codigo_interno || record.code || "").trim().toLowerCase();
    if (code) return entityKey + ":" + code;
    var id = String(record.id_equipo || record.id_repuesto || record.id || "").trim();
    return id ? entityKey + ":id:" + id : "";
  }

  function recordName(entityKey, record) {
    if (!record || typeof record === "string") return "Registro";
    return record.nombre_equipo || record.nombre || record.codigo_interno || entityKey;
  }

  function nextPrefixCode(entityKey) {
    var spec = ENTITIES[entityKey] || ENTITIES.equipo;
    if (entityKey === "reporte") {
      var d = new Date();
      var p = function (n) { return String(n).padStart(2, "0"); };
      return "REP_" + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "_Reporte";
    }
    var seq = readJson(SEQ_KEY, {});
    var current = Number(seq[entityKey]);
    if (!Number.isFinite(current) || current < 1) current = 1;
    var next = current + 1;
    seq[entityKey] = next;
    writeJson(SEQ_KEY, seq);
    return spec.prefix + String(next).padStart(spec.digits, "0");
  }

  function ensureSeqAtLeast(entityKey, num) {
    var seq = readJson(SEQ_KEY, {});
    var current = Number(seq[entityKey]) || 0;
    if (num > current) {
      seq[entityKey] = num;
      writeJson(SEQ_KEY, seq);
    }
  }

  function ensureEntityMeta(entityKey, record) {
    var spec = ENTITIES[entityKey] || ENTITIES.equipo;
    var key = recordKey(entityKey, record);
    var metaStore = readJson(META_KEY, {});

    if (key && metaStore[key]) {
      return metaStore[key];
    }

    var known = key ? KNOWN_SEED_CODES[key] : null;
    var code;
    var folder;
    if (known) {
      code = known.code;
      folder = known.folder;
      ensureSeqAtLeast(entityKey, 1);
    } else {
      code = nextPrefixCode(entityKey);
      var suffix = sanitizeSegment(recordName(entityKey, record)).slice(0, 48);
      folder = entityKey === "reporte" ? code : code + "_" + suffix;
    }

    var meta = {
      entity: spec.key,
      code: code,
      folder: folder,
      relative_path: STORAGE_ROOT + "/" + spec.folder + "/" + folder,
      created_at: (record && record.creado_en) || isoNow(),
      updated_at: isoNow(),
      documents: [],
      calibration: [],
      notes: "Metadatos simulados en localStorage según convención uploads/. En producción corresponden a .meta.json."
    };

    if (key) {
      metaStore[key] = meta;
      writeJson(META_KEY, metaStore);
    }
    return meta;
  }

  function subfolderForDocType(entityKey, docType) {
    var spec = ENTITIES[entityKey] || ENTITIES.equipo;
    if (!spec.subfolders.length) return "";
    if (spec.subfolders.indexOf("CALIBRACION") !== -1 && /calibraci/i.test(String(docType || ""))) {
      return "CALIBRACION";
    }
    return spec.subfolders[0] || "DOC";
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
    while (exists(base + "_" + n + ext)) n++;
    return base + "_" + n + ext;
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
    var key = recordKey(entityKey, record);
    if (!key) return null;
    var meta = ensureEntityMeta(entityKey, record);
    var documents = [];
    var calibration = [];

    (docsList || []).forEach(function (doc) {
      var rel = relativeInEntityFromDoc(entityKey, record, doc);
      if (rel.indexOf("CALIBRACION/") === 0 || subfolderForDocType(entityKey, doc && doc.tipo) === "CALIBRACION") {
        if (calibration.indexOf(rel) === -1) calibration.push(rel);
      } else {
        if (documents.indexOf(rel) === -1) documents.push(rel);
      }
    });

    meta.documents = documents;
    meta.calibration = calibration;
    meta.updated_at = isoNow();

    var metaStore = readJson(META_KEY, {});
    metaStore[key] = meta;
    writeJson(META_KEY, metaStore);
    return meta;
  }

  function getEntityMeta(entityKey, record) {
    var key = recordKey(entityKey, record);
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
