(function () {
  "use strict";

  var current = null;
  var overlay = null;

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function ensureOverlay() {
    if (overlay) return overlay;
    overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.id = "gestorDocumentosOverlay";
    overlay.setAttribute("aria-hidden", "true");
    overlay.innerHTML =
      '<div class="modal modal-docs" role="dialog" aria-modal="true" aria-labelledby="gestorDocumentosTitle">' +
        '<div class="modal-head"><div><div class="eyebrow" id="gestorDocumentosEyebrow"></div>' +
          '<h2 class="modal-title" id="gestorDocumentosTitle">Documentos</h2><div class="modal-sub" id="gestorDocumentosSub"></div></div>' +
          '<button class="icon-btn" type="button" data-manager-close aria-label="Cerrar"><span class="ic material-symbols-rounded">close</span></button></div>' +
        '<div class="modal-body doc-body" id="gestorDocumentosBody"></div>' +
        '<div class="modal-foot"><div class="doc-foot-note">Los archivos se gestionan según la convención de almacenamiento del proyecto.</div>' +
          '<div class="modal-foot-actions"><button class="btn" type="button" data-manager-close>Cerrar</button></div></div>' +
      '</div>';
    document.body.appendChild(overlay);
    overlay.addEventListener("click", function (event) {
      if (event.target === overlay || event.target.closest("[data-manager-close]")) close();
    });
    overlay.addEventListener("click", handleAction);
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && overlay && overlay.classList.contains("open")) close();
    });
    return overlay;
  }

  function valueOf(doc, key, fallback) {
    var config = current || {};
    var getter = config[key];
    return typeof getter === "function" ? getter(doc) : (doc[getter || key] == null ? fallback : doc[getter || key]);
  }

  function fileIcon(doc) {
    var mime = String(valueOf(doc, "mime", valueOf(doc, "type", ""))).toLowerCase();
    var name = String(valueOf(doc, "name", "")).toLowerCase();
    if (mime.indexOf("pdf") >= 0 || /\.pdf$/.test(name)) return ["picture_as_pdf", "pdf"];
    if (mime.indexOf("image") >= 0 || /\.(png|jpe?g|gif|webp|svg)$/.test(name)) return ["image", "img"];
    if (/\.(xls|xlsx|csv)$/.test(name) || /sheet|excel|csv/.test(mime)) return ["table_chart", "sheet"];
    if (/\.(doc|docx|txt|rtf)$/.test(name) || /word|document/.test(mime)) return ["description", "doc"];
    if (/\.html?$/.test(name) || /html/.test(mime)) return ["language", "html"];
    return ["draft", "other"];
  }

  function sizeLabel(size) {
    var bytes = Number(size) || 0;
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(bytes < 10240 ? 1 : 0) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  }

  function isAccepted(file) {
    var accept = String(current && current.accept || "").split(",").map(function (item) { return item.trim().toLowerCase(); });
    if (!accept.length || !accept[0]) return true;
    var name = String(file.name || "").toLowerCase();
    var type = String(file.type || "").toLowerCase();
    return accept.some(function (rule) {
      if (rule.charAt(0) === ".") return name.slice(-rule.length) === rule;
      if (rule.slice(-2) === "/*") return type.indexOf(rule.slice(0, -1)) === 0;
      return type === rule;
    });
  }

  function render() {
    if (!current) return;
    var docs = current.documents() || [];
    var title = typeof current.title === "function" ? current.title() : current.title;
    var subtitle = typeof current.subtitle === "function" ? current.subtitle(docs.length) : current.subtitle;
    document.getElementById("gestorDocumentosEyebrow").textContent = current.eyebrow || "Gestión de archivos";
    document.getElementById("gestorDocumentosTitle").textContent = title || "Documentos";
    document.getElementById("gestorDocumentosSub").textContent = subtitle || (docs.length + (docs.length === 1 ? " documento" : " documentos"));

    var typeField = current.types && current.types.length
      ? '<div class="field"><label for="managerDocType">Tipo de documento</label><select class="select" id="managerDocType">' +
        current.types.map(function (type) { return '<option>' + esc(type) + "</option>"; }).join("") + "</select></div>"
      : "";
    var accept = esc(current.accept || ".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.png,.jpg,.jpeg,.webp,.svg");
    var multiple = current.multiple ? " multiple" : "";
    var customName = current.customName
      ? '<div class="field doc-custom-wrap" id="managerCustomWrap" hidden><label for="managerCustomName">Nombre del documento <span class="req">*</span></label>' +
        '<input class="input" type="text" id="managerCustomName" maxlength="120" placeholder="Ej.: Acta de recepción"></div>'
      : "";
    var upload = current.onUpload
      ? '<form class="doc-upload" id="managerDocForm">' +
        '<div class="doc-upload-head"><span class="doc-upload-icon"><span class="ic material-symbols-rounded">attach_file</span></span>' +
        '<div><b>Adjuntar documento</b><p>' + esc(current.uploadHelp || "Arrastra archivos aquí o selecciónalos. La carga se procesa según el almacenamiento configurado.") + '</p></div></div>' +
        '<div class="doc-upload-fields">' + typeField +
        '<div class="field"><label for="managerDocFile">Archivos</label><input class="input doc-file-input" type="file" id="managerDocFile" accept="' + accept + '"' + multiple + '></div>' +
        '<button class="btn primary" type="submit"><span class="ic material-symbols-rounded">upload</span>Adjuntar</button></div>' +
        '<div class="doc-dropzone" id="managerDocDropzone" tabindex="0"><span class="ic material-symbols-rounded">cloud_upload</span>Arrastra y suelta archivos aquí o <button class="link-btn" type="button" id="managerDocBrowse">selecciona archivos</button></div>' +
        customName + '<div class="doc-file-name" id="managerDocFileName">Ningún archivo seleccionado</div></form>'
      : "";
    var list = docs.length ? '<div class="doc-list">' + docs.map(function (doc) {
      var id = valueOf(doc, "id", "");
      var name = valueOf(doc, "name", "Documento");
      var kind = fileIcon(doc);
      var size = valueOf(doc, "size", 0);
      var type = valueOf(doc, "type", "Archivo");
      var date = valueOf(doc, "date", "");
      var path = valueOf(doc, "path", "");
      return '<div class="doc-item"><div class="doc-type-icon ' + kind[1] + '"><span class="ic material-symbols-rounded">' + kind[0] + '</span></div>' +
        '<div class="doc-info"><div class="doc-name">' + esc(name) + '</div><div class="doc-meta">' + esc(type) + ' · ' + esc(sizeLabel(size)) + (date ? " · " + esc(date) : "") + '</div>' +
        (path ? '<div class="doc-file">' + esc(path) + '</div>' : "") + '</div><div class="doc-actions">' +
        (current.onView ? '<button class="icon-btn" type="button" data-manager-action="view" data-id="' + esc(id) + '" title="Ver documento" aria-label="Ver documento"><span class="ic material-symbols-rounded">visibility</span></button>' : "") +
        (current.onDownload ? '<button class="icon-btn" type="button" data-manager-action="download" data-id="' + esc(id) + '" title="Descargar" aria-label="Descargar documento"><span class="ic material-symbols-rounded">download</span></button>' : "") +
        (current.onPath ? '<button class="icon-btn" type="button" data-manager-action="path" data-id="' + esc(id) + '" title="Ver o copiar ruta" aria-label="Ver o copiar ruta"><span class="ic material-symbols-rounded">folder_open</span></button>' : "") +
        (current.onDelete ? '<button class="icon-btn danger" type="button" data-manager-action="delete" data-id="' + esc(id) + '" title="Eliminar" aria-label="Eliminar documento"><span class="ic material-symbols-rounded">delete</span></button>' : "") +
        '</div></div>';
    }).join("") + "</div>" : '<div class="doc-empty"><span class="ic material-symbols-rounded">folder_off</span><p>Sin documentos adjuntos.</p><span>Usa el área de carga para agregar el primero.</span></div>';

    document.getElementById("gestorDocumentosBody").innerHTML =
      upload + '<div class="doc-list-head"><span>Documentos asociados</span><span>' + docs.length + " en total</span></div>" + list;
    bindUpload();
  }

  function bindUpload() {
    var form = document.getElementById("managerDocForm");
    if (!form) return;
    var input = document.getElementById("managerDocFile");
    var label = document.getElementById("managerDocFileName");
    var typeSelect = document.getElementById("managerDocType");
    var customWrap = document.getElementById("managerCustomWrap");
    var customInput = document.getElementById("managerCustomName");
    var updateLabel = function () {
      var files = Array.prototype.slice.call(input.files || []);
      label.textContent = files.length ? files.map(function (file) { return file.name + " · " + sizeLabel(file.size); }).join(", ") : "Ningún archivo seleccionado";
    };
    input.addEventListener("change", updateLabel);
    if (typeSelect && customWrap) typeSelect.addEventListener("change", function () {
      customWrap.hidden = typeSelect.value !== "Otro";
      if (customInput) customInput.required = typeSelect.value === "Otro";
    });
    document.getElementById("managerDocBrowse").addEventListener("click", function () { input.click(); });
    var dropzone = document.getElementById("managerDocDropzone");
    dropzone.addEventListener("dragover", function (event) { event.preventDefault(); dropzone.classList.add("dragover"); });
    dropzone.addEventListener("dragleave", function () { dropzone.classList.remove("dragover"); });
    dropzone.addEventListener("drop", function (event) {
      event.preventDefault();
      dropzone.classList.remove("dragover");
      if (event.dataTransfer && event.dataTransfer.files) {
        input.files = event.dataTransfer.files;
        updateLabel();
      }
    });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var files = Array.prototype.slice.call(input.files || []);
      if (!files.length) {
        if (typeof current.onError === "function") current.onError("Selecciona o arrastra al menos un archivo.");
        return;
      }
      if (current.multiple !== true) files = files.slice(0, 1);
      var invalid = files.find(function (file) { return !isAccepted(file); });
      if (invalid) {
        if (typeof current.onError === "function") current.onError("El formato de " + invalid.name + " no está permitido.");
        return;
      }
      var maxBytes = Number(current.maxBytes) || 0;
      var oversized = maxBytes ? files.filter(function (file) { return file.size > maxBytes; }) : [];
      if (oversized.length) {
        if (typeof current.onError === "function") current.onError("El archivo " + oversized[0].name + " supera el límite permitido.");
        return;
      }
      current.onUpload(files, {
        type: typeSelect ? typeSelect.value : "Documento",
        customName: customInput ? customInput.value.trim() : ""
      });
      input.value = "";
      render();
    });
  }

  function handleAction(event) {
    var button = event.target.closest("[data-manager-action]");
    if (!button || !current) return;
    var doc = (current.documents() || []).find(function (item) {
      return String(valueOf(item, "id", "")) === button.getAttribute("data-id");
    });
    if (!doc) return;
    var action = button.getAttribute("data-manager-action");
    var callback = action === "view" ? current.onView : action === "download" ? current.onDownload : action === "path" ? current.onPath : current.onDelete;
    if (typeof callback === "function") callback(doc);
    render();
  }

  function syncBodyScroll() {
    document.body.style.overflow = document.querySelector(".overlay.open") ? "hidden" : "";
  }

  function close() {
    if (!overlay) return;
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden", "true");
    current = null;
    syncBodyScroll();
  }

  window.GestorDocumentos = {
    open: function (options) {
      current = options;
      ensureOverlay();
      render();
      overlay.classList.add("open");
      overlay.setAttribute("aria-hidden", "false");
      syncBodyScroll();
    },
    refresh: render,
    close: close
  };
})();
