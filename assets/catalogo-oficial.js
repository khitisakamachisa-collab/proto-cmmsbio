/* =========================================================
   CMMS-BioAI · Gestión y UI del Catálogo Oficial (Anexo 1)
   Compatible con file:// y http:// (sin fetch).
   ========================================================= */
(function () {
  "use strict";

  var CAT_LS_KEY = "cmms_biomedico_catalogo_oficial_v1";
  var CAT_LOAD_ERROR = "No se pudo cargar el catálogo oficial. Verifique que el archivo exista en assets/data/";
  var catItems = [];
  var catLoadedOk = false;
  var catPager = null;
  var catFilters = { q: "", grupo: "" };
  var catEditingId = null;
  var catHomologarCb = null;
  var catHomologarEq = null;
  var catHomologarGrupo = "";
  var catHomologarQ = "";

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function normText(s) {
    return String(s == null ? "" : s)
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  }

  function showToast(msg, isError) {
    if (typeof toast === "function") {
      toast(msg);
      return;
    }
    var el = document.getElementById("toast");
    if (!el) return;
    el.innerHTML = '<span class="ic material-symbols-rounded" aria-hidden="true">' +
      (isError ? "error" : "check_circle") + "</span><span>" + esc(msg) + "</span>";
    el.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () { el.classList.remove("show"); }, 3000);
  }

  function canAdminCatalog() {
    if (window.CMMS_SHELL && typeof window.CMMS_SHELL.isDeveloperRole === "function" && window.CMMS_SHELL.isDeveloperRole()) {
      return true;
    }
    var keys = ["cmms_biomedico_cuenta", "cmms_biomedico_rol", "cmms_biomedico_modo", "cmms_biomedico_role"];
    for (var i = 0; i < keys.length; i++) {
      try {
        var raw = localStorage.getItem(keys[i]);
        if (raw && /ugem|admin|desarrollador|developer/i.test(String(raw))) return true;
      } catch (e) { /* sin almacenamiento */ }
    }
    return false;
  }

  function validateEntry(item) {
    var errors = [];
    if (!/^0[1-9]$/.test(String(item.grupo_numero || ""))) {
      errors.push("El grupo oficial debe estar entre 01 y 09.");
    }
    var sub = Number(item.subgrupo_numero);
    if (!Number.isInteger(sub) || sub < 1 || sub > 99) {
      errors.push("El subgrupo debe ser un entero entre 1 y 99.");
    }
    if (!String(item.nombre_equipo_oficial || "").trim()) {
      errors.push("El nombre oficial del equipo es obligatorio.");
    }
    var mpa = Number(item.mpa_oficial);
    if ([1, 2, 3].indexOf(mpa) === -1) {
      errors.push("MPA oficial obligatorio (1, 2 o 3).");
    }
    var mins = Number(item.tiempo_mp_minutos);
    if (!Number.isFinite(mins) || mins < 15 || mins > 240) {
      errors.push("Tiempo MP obligatorio entre 15 y 240 minutos.");
    }
    return errors;
  }

  function loadCatalog() {
    var base = window.CATALOGO_EQUIPOS_OFICIAL;
    if (!Array.isArray(base) || !base.length) {
      catLoadedOk = false;
      catItems = [];
      return false;
    }
    catLoadedOk = true;
    try {
      var raw = localStorage.getItem(CAT_LS_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) {
          catItems = parsed;
          return true;
        }
      }
    } catch (e) { /* fallback al catálogo embebido */ }
    catItems = base.map(function (item) { return Object.assign({}, item); });
    return true;
  }

  function saveCatalog() {
    try {
      localStorage.setItem(CAT_LS_KEY, JSON.stringify(catItems));
      return true;
    } catch (e) {
      showToast("No se pudieron guardar los cambios en el catálogo oficial.", true);
      return false;
    }
  }

  function getItems() {
    if (!catLoadedOk && Array.isArray(window.CATALOGO_EQUIPOS_OFICIAL)) loadCatalog();
    return catItems.slice();
  }

  function getActiveItems() {
    return getItems().filter(function (x) { return x.activo !== false; });
  }

  function getGroups() {
    var map = {};
    getItems().forEach(function (item) {
      if (!map[item.grupo_numero]) {
        map[item.grupo_numero] = { numero: item.grupo_numero, nombre: item.nombre_grupo };
      }
    });
    return Object.keys(map).sort().map(function (k) { return map[k]; });
  }

  function findById(id) {
    if (!id) return null;
    var list = getItems();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id_catalogo === id) return list[i];
    }
    return null;
  }

  /* Emparejamiento automático conservador por nombre oficial / alias claros.
     Los casos ambiguos (ej. "Esterilizador a vapor" con 3 variantes en Anexo 1)
     quedan intencionalmente sin homologar para selección manual del usuario. */
  var SAFE_ALIASES = {
    "monitor de signos vitales": "CAT-08-09",
    "desfibrilador portatil": "CAT-07-14",
    "equipo de rayos x portatil": "CAT-06-17",
    "equipo de rayos x movil": "CAT-06-17",
    "bomba de infusion": "CAT-07-07",
    "maquina de anestesia": "CAT-07-45",
    "ventilador mecanico": "CAT-07-65",
    "incubadora neonatal": "CAT-07-39"
  };

  function matchEquipment(equipo) {
    if (!catLoadedOk) loadCatalog();
    if (!catLoadedOk || !equipo) return null;
    if (equipo.id_catalogo) {
      var direct = findById(equipo.id_catalogo);
      if (direct) return direct;
    }
    var target = normText(equipo.nombre_equipo || "");
    if (!target) return null;
    if (SAFE_ALIASES[target]) {
      return findById(SAFE_ALIASES[target]);
    }
    var active = getActiveItems();
    var exact = active.filter(function (c) {
      return normText(c.nombre_equipo_oficial) === target;
    });
    if (exact.length === 1) return exact[0];
    return null;
  }

  function applyCatalogToRecord(record, catItem) {
    if (!record || !catItem) return record;
    record.id_catalogo = catItem.id_catalogo;
    record.grupo_numero = catItem.grupo_numero;
    record.subgrupo_numero = catItem.subgrupo_numero;
    record.mpa_oficial = catItem.mpa_oficial;
    record.tiempo_mp_minutos = catItem.tiempo_mp_minutos;
    record.soporte_vital = !!catItem.es_apoyo_vital;
    return record;
  }

  /* ---------- Render pestaña Catálogo Oficial (Anexo 1) ---------- */
  function getFilteredCatalog() {
    var q = normText(catFilters.q);
    return getItems().filter(function (item) {
      if (catFilters.grupo && item.grupo_numero !== catFilters.grupo) return false;
      if (q) {
        var hay = normText([item.id_catalogo, item.grupo_numero, item.nombre_grupo, item.subgrupo_numero, item.nombre_equipo_oficial, item.analizador_requerido].join(" "));
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    }).sort(function (a, b) {
      var g = String(a.grupo_numero).localeCompare(String(b.grupo_numero));
      return g !== 0 ? g : Number(a.subgrupo_numero) - Number(b.subgrupo_numero);
    });
  }

  function renderCatalogStats() {
    var host = document.getElementById("catStats");
    if (!host) return;
    var items = getItems();
    var activeCount = items.filter(function (x) { return x.activo !== false; }).length;
    var vitalCount = items.filter(function (x) { return x.es_apoyo_vital; }).length;
    var analyzerCount = items.filter(function (x) { return x.requiere_analizador_especializado; }).length;
    var groupsCount = getGroups().length;
    host.innerHTML =
      '<div class="stat"><div class="stat-top"><span>Ítems oficiales</span><span class="stat-icon"><span class="ic material-symbols-rounded" aria-hidden="true">menu_book</span></span></div><div class="stat-value">' + activeCount + '</div><div class="stat-sub">de ' + items.length + ' registrados en Anexo 1</div></div>' +
      '<div class="stat"><div class="stat-top"><span>Grupos RM 0129/2026</span><span class="stat-icon"><span class="ic material-symbols-rounded" aria-hidden="true">category</span></span></div><div class="stat-value">' + groupsCount + '</div><div class="stat-sub">grupos oficiales (01–09)</div></div>' +
      '<div class="stat"><div class="stat-top"><span>Apoyo vital</span><span class="stat-icon"><span class="ic material-symbols-rounded" aria-hidden="true">monitor_heart</span></span></div><div class="stat-value">' + vitalCount + '</div><div class="stat-sub">prioridad crítica (Anexo 13)</div></div>' +
      '<div class="stat"><div class="stat-top"><span>Analizador especializado</span><span class="stat-icon"><span class="ic material-symbols-rounded" aria-hidden="true">precision_manufacturing</span></span></div><div class="stat-value">' + analyzerCount + '</div><div class="stat-sub">requieren patrón específico</div></div>';
  }

  function renderCatalogTable() {
    var body = document.getElementById("catalogoBody");
    var countEl = document.getElementById("catResultCount");
    if (!body) return;
    if (!catLoadedOk) {
      body.innerHTML = '<tr><td colspan="7"><div class="empty"><span class="ic material-symbols-rounded">error</span><h3>Error de carga</h3><p>' + esc(CAT_LOAD_ERROR) + '</p></div></td></tr>';
      if (countEl) countEl.textContent = "0 ítems";
      return;
    }
    var list = getFilteredCatalog();
    var visible = catPager ? catPager.slice(list) : list.slice(0, 10);
    if (countEl) countEl.textContent = list.length + " de " + getItems().length + " ítems";
    var admin = canAdminCatalog();

    if (!visible.length) {
      body.innerHTML = '<tr><td colspan="7"><div class="empty"><span class="ic material-symbols-rounded">filter_alt</span><h3>Sin resultados</h3><p>Ajusta la búsqueda o el filtro de grupo.</p></div></td></tr>';
      return;
    }

    body.innerHTML = visible.map(function (item) {
      var inactive = item.activo === false;
      var vitalBadge = item.es_apoyo_vital
        ? '<span class="badge b-danger"><i></i>Apoyo vital</span>'
        : '<span class="no">—</span>';
      var crudBtns =
        '<button class="icon-btn" type="button" data-cat-view="' + esc(item.id_catalogo) + '" title="Ver detalle" aria-label="Ver detalle"><span class="ic material-symbols-rounded" aria-hidden="true">visibility</span></button>' +
        (admin
          ? '<button class="icon-btn" type="button" data-cat-edit="' + esc(item.id_catalogo) + '" title="Editar" aria-label="Editar"><span class="ic material-symbols-rounded" aria-hidden="true">edit</span></button>' +
            '<button class="icon-btn danger" type="button" data-cat-toggle="' + esc(item.id_catalogo) + '" title="' + (inactive ? "Reactivar" : "Desactivar") + '" aria-label="' + (inactive ? "Reactivar" : "Desactivar") + '"><span class="ic material-symbols-rounded" aria-hidden="true">' + (inactive ? "restore" : "delete") + '</span></button>'
          : "");
      return '<tr data-cat-id="' + esc(item.id_catalogo) + '">' +
        '<td><div class="cell-main mono">G' + esc(item.grupo_numero) + '</div><div class="cell-muted">' + esc(item.nombre_grupo) + '</div></td>' +
        '<td class="mono">' + esc(item.subgrupo_numero) + '</td>' +
        '<td><div class="eq-name">' + esc(item.nombre_equipo_oficial) + (inactive ? ' <span class="inactive-tag">Inactivo</span>' : '') + '</div><div class="eq-sub">' + esc(item.id_catalogo) + (item.analizador_requerido ? " · " + esc(item.analizador_requerido) : "") + '</div></td>' +
        '<td class="mono">' + esc(item.mpa_oficial) + '/año</td>' +
        '<td class="mono">' + esc(item.tiempo_mp_minutos) + ' min</td>' +
        '<td>' + vitalBadge + '</td>' +
        '<td class="td-actions"><div class="row-actions-stack"><div class="action-line">' + crudBtns + '</div></div></td>' +
      '</tr>';
    }).join("");
  }

  function exportCatalogExcel() {
    if (!catLoadedOk) {
      showToast(CAT_LOAD_ERROR, true);
      return;
    }
    if (typeof XLSX === "undefined") {
      showToast("No se encontró el motor de Excel.", true);
      return;
    }
    var headers = [
      "id_catalogo", "grupo_numero", "nombre_grupo", "subgrupo_numero", "nombre_equipo_oficial",
      "mpa_oficial", "tiempo_mp_minutos", "requiere_analizador_especializado", "analizador_requerido",
      "es_apoyo_vital", "puntaje_funcion_default", "puntaje_riesgo_default", "puntaje_requisitos_default", "activo"
    ];
    var rows = [headers].concat(getItems().map(function (x) {
      return [
        x.id_catalogo, x.grupo_numero, x.nombre_grupo, x.subgrupo_numero, x.nombre_equipo_oficial,
        x.mpa_oficial, x.tiempo_mp_minutos, x.requiere_analizador_especializado ? "Sí" : "No",
        x.analizador_requerido || "", x.es_apoyo_vital ? "Sí" : "No",
        x.puntaje_funcion_default, x.puntaje_riesgo_default, x.puntaje_requisitos_default,
        x.activo !== false ? "Sí" : "No"
      ];
    }));
    var ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = headers.map(function (h) { return { wch: Math.max(h.length + 3, 16) }; });
    ws["!autofilter"] = { ref: "A1:N" + rows.length };
    var wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Catalogo_Anexo1");
    var today = new Date().toISOString().slice(0, 10);
    var file = "Catalogo_Oficial_Anexo1_" + today + ".xlsx";
    XLSX.writeFile(wb, file);
    if (typeof logAction === "function") {
      logAction("export", "Catálogo Oficial Anexo 1 exportado", getItems().length + " ítems · " + file, "download");
    }
    showToast("Catálogo exportado: " + file);
  }

  /* ---------- Drawer de solo lectura del ítem de catálogo ---------- */
  function openCatalogDetail(id) {
    var item = findById(id);
    if (!item) return;
    ensureCatalogModals();
    document.getElementById("catDetailHead").innerHTML =
      '<div class="drawer-head-row"><div><div class="eyebrow">Catálogo Oficial · ' + esc(item.id_catalogo) + '</div>' +
      '<h2 id="catDetailTitle">' + esc(item.nombre_equipo_oficial) + '</h2>' +
      '<div class="drawer-sub">Grupo ' + esc(item.grupo_numero) + ' · ' + esc(item.nombre_grupo) + ' · Subgrupo ' + esc(item.subgrupo_numero) + '</div>' +
      '<div class="drawer-badges">' +
        '<span class="badge b-blue">MPA ' + esc(item.mpa_oficial) + '/año</span>' +
        '<span class="badge b-gray">' + esc(item.tiempo_mp_minutos) + ' min</span>' +
        (item.es_apoyo_vital ? '<span class="badge b-danger">Apoyo vital</span>' : "") +
        (item.activo === false ? '<span class="badge b-gray">Inactivo</span>' : '<span class="badge b-ok">Activo</span>') +
      '</div></div><button class="icon-btn" type="button" data-cat-detail-close aria-label="Cerrar"><span class="ic material-symbols-rounded">close</span></button></div>';
    var geDefault = Number(item.puntaje_funcion_default || 0) + Number(item.puntaje_riesgo_default || 0) + Number(item.puntaje_requisitos_default || 0);
    document.getElementById("catDetailBody").innerHTML =
      '<div class="detail-group"><h4>Identificación Anexo 1</h4>' +
        '<div class="detail-row"><dt>ID catálogo (PK)</dt><dd class="mono">' + esc(item.id_catalogo) + '</dd></div>' +
        '<div class="detail-row"><dt>Grupo</dt><dd>' + esc(item.grupo_numero + " — " + item.nombre_grupo) + '</dd></div>' +
        '<div class="detail-row"><dt>Subgrupo</dt><dd class="mono">' + esc(item.subgrupo_numero) + '</dd></div>' +
        '<div class="detail-row"><dt>Nombre oficial</dt><dd>' + esc(item.nombre_equipo_oficial) + '</dd></div>' +
        '<div class="detail-row"><dt>Estado</dt><dd>' + (item.activo === false ? "Inactivo" : "Activo") + '</dd></div>' +
      '</div>' +
      '<div class="detail-group"><h4>Parámetros de Mantenimiento</h4>' +
        '<div class="detail-row"><dt>MPA oficial (al año)</dt><dd class="mono">' + esc(item.mpa_oficial) + '</dd></div>' +
        '<div class="detail-row"><dt>Tiempo por MP (min)</dt><dd class="mono">' + esc(item.tiempo_mp_minutos) + '</dd></div>' +
        '<div class="detail-row"><dt>Tiempo anual por unidad</dt><dd class="mono">' + esc(Number(item.mpa_oficial) * Number(item.tiempo_mp_minutos)) + ' min/año</dd></div>' +
        '<div class="detail-row"><dt>Apoyo vital (Anexo 13)</dt><dd>' + (item.es_apoyo_vital ? "Sí" : "No") + '</dd></div>' +
        '<div class="detail-row"><dt>Requiere analizador especializado</dt><dd>' + (item.requiere_analizador_especializado ? "Sí" : "No") + '</dd></div>' +
        '<div class="detail-row"><dt>Analizador requerido</dt><dd>' + esc(item.analizador_requerido || "—") + '</dd></div>' +
      '</div>' +
      '<div class="detail-group"><h4>Puntajes sugeridos Fennigkoh-Smith (Anexo 12)</h4>' +
        '<div class="detail-row"><dt>Función (1–10)</dt><dd class="mono">' + esc(item.puntaje_funcion_default) + '</dd></div>' +
        '<div class="detail-row"><dt>Riesgo físico (1–5)</dt><dd class="mono">' + esc(item.puntaje_riesgo_default) + '</dd></div>' +
        '<div class="detail-row"><dt>Requisitos de mant. (1–5)</dt><dd class="mono">' + esc(item.puntaje_requisitos_default) + '</dd></div>' +
        '<div class="detail-row"><dt>GE base (sin antecedentes)</dt><dd class="mono">' + esc(geDefault) + '</dd></div>' +
      '</div>';
    if (typeof openOverlay === "function") openOverlay("catDetailOverlay");
    else {
      var ov = document.getElementById("catDetailOverlay");
      if (ov) { ov.classList.add("open"); ov.setAttribute("aria-hidden", "false"); }
    }
  }

  /* ---------- Modal Crear/Editar ítem (solo UGEM / Admin / Desarrollador) ---------- */
  function openCatalogForm(id) {
    if (!canAdminCatalog()) {
      showToast("Solo UGEM, Admin o Desarrollador pueden administrar el catálogo.", true);
      return;
    }
    ensureCatalogModals();
    catEditingId = id || null;
    var item = catEditingId ? findById(catEditingId) : null;
    document.getElementById("catFormTitle").textContent = item ? "Editar ítem del catálogo oficial" : "Nuevo ítem del catálogo oficial";
    var groups = getGroups();
    var gSel = document.getElementById("catF_grupo");
    gSel.innerHTML = groups.map(function (g) {
      return '<option value="' + esc(g.numero) + '">' + esc(g.numero + " — " + g.nombre) + '</option>';
    }).join("");
    document.getElementById("catF_grupo").value = item ? item.grupo_numero : (groups[0] ? groups[0].numero : "01");
    document.getElementById("catF_subgrupo").value = item ? item.subgrupo_numero : "";
    document.getElementById("catF_nombre").value = item ? item.nombre_equipo_oficial : "";
    document.getElementById("catF_mpa").value = item ? item.mpa_oficial : 1;
    document.getElementById("catF_tiempo").value = item ? item.tiempo_mp_minutos : 60;
    document.getElementById("catF_vital").value = item && item.es_apoyo_vital ? "true" : "false";
    document.getElementById("catF_req_analizador").value = item && item.requiere_analizador_especializado ? "true" : "false";
    document.getElementById("catF_analizador").value = item ? (item.analizador_requerido || "") : "";
    document.getElementById("catF_func").value = item ? item.puntaje_funcion_default : 6;
    document.getElementById("catF_riesgo").value = item ? item.puntaje_riesgo_default : 3;
    document.getElementById("catF_reqs").value = item ? item.puntaje_requisitos_default : 3;
    if (typeof openOverlay === "function") openOverlay("catFormOverlay");
  }

  function saveCatalogForm(e) {
    e.preventDefault();
    if (!canAdminCatalog()) return;
    var gNum = document.getElementById("catF_grupo").value;
    var grpObj = getGroups().find(function (g) { return g.numero === gNum; });
    var subNum = Number(document.getElementById("catF_subgrupo").value);
    var record = {
      id_catalogo: catEditingId || ("CAT-" + gNum + "-" + String(subNum).padStart(2, "0")),
      grupo_numero: gNum,
      nombre_grupo: grpObj ? grpObj.nombre : "",
      subgrupo_numero: subNum,
      nombre_equipo_oficial: document.getElementById("catF_nombre").value.trim(),
      mpa_oficial: Number(document.getElementById("catF_mpa").value),
      tiempo_mp_minutos: Number(document.getElementById("catF_tiempo").value),
      es_apoyo_vital: document.getElementById("catF_vital").value === "true",
      requiere_analizador_especializado: document.getElementById("catF_req_analizador").value === "true",
      analizador_requerido: document.getElementById("catF_analizador").value.trim(),
      puntaje_funcion_default: Number(document.getElementById("catF_func").value) || 6,
      puntaje_riesgo_default: Number(document.getElementById("catF_riesgo").value) || 3,
      puntaje_requisitos_default: Number(document.getElementById("catF_reqs").value) || 3,
      activo: true
    };
    var errs = validateEntry(record);
    if (errs.length) {
      showToast(errs[0], true);
      return;
    }
    var idx = catItems.findIndex(function (x) { return x.id_catalogo === record.id_catalogo; });
    if (catEditingId && idx >= 0) {
      record.activo = catItems[idx].activo !== false;
      catItems[idx] = record;
    } else if (!catEditingId && idx >= 0) {
      showToast("Ya existe un ítem con ID " + record.id_catalogo + ".", true);
      return;
    } else {
      catItems.push(record);
    }
    if (!saveCatalog()) return;
    if (typeof closeOverlay === "function") closeOverlay("catFormOverlay");
    renderCatalogStats();
    renderCatalogTable();
    if (typeof logAction === "function") {
      logAction(catEditingId ? "update" : "create", "Catálogo oficial actualizado: " + record.nombre_equipo_oficial,
        record.id_catalogo + " · MPA " + record.mpa_oficial + " · " + record.tiempo_mp_minutos + " min.", "menu_book");
    }
    showToast(catEditingId ? "Ítem oficial actualizado" : "Ítem oficial agregado");
  }

  /* ---------- Modal Homologar equipo ("Sin homologar") ---------- */
  function openHomologarModal(equipo, onSelect) {
    if (!catLoadedOk) {
      showToast(CAT_LOAD_ERROR, true);
      return;
    }
    ensureCatalogModals();
    catHomologarEq = equipo;
    catHomologarCb = onSelect;
    catHomologarGrupo = "";
    catHomologarQ = "";
    document.getElementById("homologarSub").textContent = (equipo.codigo_interno || "Sin código") + " · " + (equipo.nombre_equipo || "Equipo");
    var gSel = document.getElementById("homologarGrupo");
    gSel.innerHTML = '<option value="">Todos los grupos (01–09)</option>' +
      getGroups().map(function (g) {
        return '<option value="' + esc(g.numero) + '">' + esc(g.numero + " — " + g.nombre) + '</option>';
      }).join("");
    document.getElementById("homologarSearch").value = "";
    renderHomologarList();
    if (typeof openOverlay === "function") openOverlay("homologarOverlay");
  }

  function renderHomologarList() {
    var host = document.getElementById("homologarList");
    if (!host) return;
    var q = normText(catHomologarQ);
    var rows = getActiveItems().filter(function (item) {
      if (catHomologarGrupo && item.grupo_numero !== catHomologarGrupo) return false;
      if (!q) return true;
      return normText(item.nombre_equipo_oficial + " " + item.id_catalogo + " " + item.nombre_grupo).indexOf(q) !== -1;
    }).slice(0, 60);
    if (!rows.length) {
      host.innerHTML = '<div class="empty"><span class="ic material-symbols-rounded">search_off</span><p>Sin coincidencias en el catálogo oficial.</p></div>';
      return;
    }
    host.innerHTML = rows.map(function (item) {
      return '<button type="button" class="homologar-option" data-homologar-pick="' + esc(item.id_catalogo) + '">' +
        '<div><b>' + esc(item.nombre_equipo_oficial) + '</b><div class="cell-muted">' +
        esc(item.id_catalogo + " · Grupo " + item.grupo_numero + " (" + item.nombre_grupo + ")") + '</div></div>' +
        '<div class="homologar-meta"><span class="badge b-blue">MPA ' + esc(item.mpa_oficial) + '</span>' +
        '<span class="badge b-gray">' + esc(item.tiempo_mp_minutos) + ' min</span>' +
        (item.es_apoyo_vital ? '<span class="badge b-danger">Apoyo vital</span>' : "") + '</div>' +
      '</button>';
    }).join("");
  }

  function ensureCatalogModals() {
    if (!document.getElementById("catDetailOverlay")) {
      document.body.insertAdjacentHTML("beforeend",
        '<div class="overlay drawer-overlay" id="catDetailOverlay" aria-hidden="true">' +
          '<aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="catDetailTitle">' +
            '<div class="drawer-head" id="catDetailHead"></div>' +
            '<div class="drawer-body" id="catDetailBody"></div>' +
            '<div class="drawer-foot"><button class="btn" type="button" data-cat-detail-close>Cerrar</button></div>' +
          '</aside>' +
        '</div>');
      document.querySelectorAll("[data-cat-detail-close]").forEach(function (b) {
        b.addEventListener("click", function () { if (typeof closeOverlay === "function") closeOverlay("catDetailOverlay"); });
      });
      document.getElementById("catDetailOverlay").addEventListener("click", function (e) {
        if (e.target === e.currentTarget && typeof closeOverlay === "function") closeOverlay("catDetailOverlay");
      });
    }
    if (!document.getElementById("catFormOverlay")) {
      document.body.insertAdjacentHTML("beforeend",
        '<div class="overlay" id="catFormOverlay" aria-hidden="true">' +
          '<div class="modal modal-form" role="dialog" aria-modal="true" aria-labelledby="catFormTitle">' +
            '<div class="modal-head"><div><h2 class="modal-title" id="catFormTitle">Nuevo ítem oficial</h2><div class="modal-sub">Catálogo RM 0129/2026 · Anexo 1</div></div>' +
              '<button class="icon-btn" type="button" data-cat-form-close aria-label="Cerrar"><span class="ic material-symbols-rounded">close</span></button></div>' +
            '<div class="modal-body"><form class="form-layout" id="catItemForm">' +
              '<nav class="form-groups" aria-label="Categorías"><button type="button" class="form-group-btn active"><span>Identificación</span><span class="count">3</span></button>' +
              '<button type="button" class="form-group-btn"><span>Mantenimiento</span><span class="count">5</span></button>' +
              '<button type="button" class="form-group-btn"><span>Fennigkoh-Smith</span><span class="count">3</span></button></nav>' +
              '<div class="form-scroll">' +
                '<section class="form-section"><h3>Identificación</h3><div class="form-grid">' +
                  '<div class="field full"><label for="catF_grupo">Grupo oficial (01–09) <span class="req">*</span></label><select class="select" id="catF_grupo" required></select></div>' +
                  '<div class="field"><label for="catF_subgrupo">Subgrupo (1–99) <span class="req">*</span></label><input class="input" type="number" id="catF_subgrupo" min="1" max="99" required></div>' +
                  '<div class="field"><label for="catF_nombre">Nombre oficial <span class="req">*</span></label><input class="input" type="text" id="catF_nombre" maxlength="160" required></div>' +
                '</div></section>' +
                '<section class="form-section"><h3>Mantenimiento (Anexo 1)</h3><div class="form-grid">' +
                  '<div class="field"><label for="catF_mpa">MPA oficial (1–3) <span class="req">*</span></label><select class="select" id="catF_mpa" required><option value="1">1</option><option value="2">2</option><option value="3">3</option></select></div>' +
                  '<div class="field"><label for="catF_tiempo">Tiempo MP (15–240 min) <span class="req">*</span></label><input class="input" type="number" id="catF_tiempo" min="15" max="240" required></div>' +
                  '<div class="field"><label for="catF_vital">Es apoyo vital</label><select class="select" id="catF_vital"><option value="false">No</option><option value="true">Sí</option></select></div>' +
                  '<div class="field"><label for="catF_req_analizador">Requiere analizador especializado</label><select class="select" id="catF_req_analizador"><option value="false">No</option><option value="true">Sí</option></select></div>' +
                  '<div class="field full"><label for="catF_analizador">Analizador requerido</label><input class="input" type="text" id="catF_analizador" maxlength="160"></div>' +
                '</div></section>' +
                '<section class="form-section"><h3>Puntajes sugeridos (Anexo 12)</h3><div class="form-grid">' +
                  '<div class="field"><label for="catF_func">Función (2–10)</label><input class="input" type="number" id="catF_func" min="2" max="10"></div>' +
                  '<div class="field"><label for="catF_riesgo">Riesgo físico (1–5)</label><input class="input" type="number" id="catF_riesgo" min="1" max="5"></div>' +
                  '<div class="field"><label for="catF_reqs">Requisitos mant. (1–5)</label><input class="input" type="number" id="catF_reqs" min="1" max="5"></div>' +
                '</div></section>' +
              '</div></form></div>' +
            '<div class="modal-foot"><span class="cell-muted">Administración exclusiva para UGEM, Admin o Desarrollador.</span><div class="modal-foot-actions">' +
              '<button class="btn" type="button" data-cat-form-close>Cancelar</button>' +
              '<button class="btn primary" type="submit" form="catItemForm">Guardar ítem</button></div></div>' +
          '</div>' +
        '</div>');
      document.querySelectorAll("[data-cat-form-close]").forEach(function (b) {
        b.addEventListener("click", function () { if (typeof closeOverlay === "function") closeOverlay("catFormOverlay"); });
      });
      document.getElementById("catItemForm").addEventListener("submit", saveCatalogForm);
      document.getElementById("catFormOverlay").addEventListener("click", function (e) {
        if (e.target === e.currentTarget && typeof closeOverlay === "function") closeOverlay("catFormOverlay");
      });
    }
    if (!document.getElementById("homologarOverlay")) {
      document.body.insertAdjacentHTML("beforeend",
        '<div class="overlay" id="homologarOverlay" aria-hidden="true">' +
          '<div class="modal modal-docs" role="dialog" aria-modal="true" aria-labelledby="homologarTitle">' +
            '<div class="modal-head"><div><div class="eyebrow">Homologación Anexo 1</div><h2 class="modal-title" id="homologarTitle">Vincular con Catálogo Oficial</h2><div class="modal-sub" id="homologarSub"></div></div>' +
              '<button class="icon-btn" type="button" data-homologar-close aria-label="Cerrar"><span class="ic material-symbols-rounded">close</span></button></div>' +
            '<div class="modal-body" style="padding:18px 22px">' +
              '<div class="filters" style="margin-top:0"><div class="search"><span class="ic material-symbols-rounded" aria-hidden="true">search</span><input class="input" id="homologarSearch" type="search" placeholder="Buscar equipo oficial…"></div>' +
                '<div class="filters-controls"><select class="select filter-select" id="homologarGrupo" aria-label="Filtrar por grupo"></select></div></div>' +
              '<div class="homologar-list" id="homologarList"></div>' +
            '</div>' +
            '<div class="modal-foot"><span class="cell-muted">Al seleccionar, se actualizan MPA, tiempo MP y apoyo vital heredados.</span><div class="modal-foot-actions"><button class="btn" type="button" data-homologar-close>Cancelar</button></div></div>' +
          '</div>' +
        '</div>');
      document.querySelectorAll("[data-homologar-close]").forEach(function (b) {
        b.addEventListener("click", function () { if (typeof closeOverlay === "function") closeOverlay("homologarOverlay"); });
      });
      document.getElementById("homologarGrupo").addEventListener("change", function (e) {
        catHomologarGrupo = e.target.value;
        renderHomologarList();
      });
      document.getElementById("homologarSearch").addEventListener("input", function (e) {
        catHomologarQ = e.target.value;
        renderHomologarList();
      });
      document.getElementById("homologarList").addEventListener("click", function (e) {
        var btn = e.target.closest("[data-homologar-pick]");
        if (!btn) return;
        var picked = findById(btn.getAttribute("data-homologar-pick"));
        if (picked && typeof catHomologarCb === "function") {
          catHomologarCb(picked, catHomologarEq);
        }
        if (typeof closeOverlay === "function") closeOverlay("homologarOverlay");
      });
      document.getElementById("homologarOverlay").addEventListener("click", function (e) {
        if (e.target === e.currentTarget && typeof closeOverlay === "function") closeOverlay("homologarOverlay");
      });
    }
  }

  function initCatalogView() {
    var host = document.getElementById("catalogoOficialView");
    if (!host) return;
    loadCatalog();
    if (!catLoadedOk) {
      host.innerHTML = '<div class="manual-warning" role="alert"><b>Error:</b> ' + esc(CAT_LOAD_ERROR) + '</div>';
      return;
    }
    var admin = canAdminCatalog();
    host.innerHTML =
      '<div class="stats" id="catStats"></div>' +
      '<div class="rep-view-row">' +
        '<div class="cell-muted" style="font-size:12.5px">' +
          (admin ? 'Modo administración habilitado (UGEM / Admin / Desarrollador).' : 'Modo consulta (solo lectura). Administración reservada a UGEM / Admin / Desarrollador.') +
        '</div>' +
        '<div class="rep-action-buttons">' +
          '<button class="btn" type="button" id="catExportBtn"><span class="ic material-symbols-rounded" aria-hidden="true">download</span>Exportar Excel</button>' +
          (admin ? '<button class="btn primary" type="button" id="catNewBtn"><span class="ic material-symbols-rounded" aria-hidden="true">add</span>Nuevo ítem oficial</button>' : "") +
        '</div>' +
      '</div>' +
      '<div class="filters">' +
        '<div class="search"><span class="ic material-symbols-rounded" aria-hidden="true">search</span><input class="input" id="catSearchInput" type="search" placeholder="Buscar por nombre oficial, código o analizador…" autocomplete="off"></div>' +
        '<div class="filters-controls">' +
          '<select class="select filter-select" id="catGroupFilter" aria-label="Filtrar por grupo oficial"><option value="">Todos los grupos (01–09)</option>' +
            getGroups().map(function (g) { return '<option value="' + esc(g.numero) + '">' + esc(g.numero + " — " + g.nombre) + '</option>'; }).join("") +
          '</select>' +
          '<button class="link-btn" type="button" id="catClearFilters">Limpiar</button>' +
          '<div class="result-count" id="catResultCount"></div>' +
        '</div>' +
      '</div>' +
      '<div class="card"><div class="table-wrap"><table class="data"><thead><tr>' +
        '<th>Grupo</th><th>Subgrupo</th><th>Nombre</th><th>MPA</th><th>Tiempo MP</th><th>Apoyo Vital</th><th class="th-actions">Acciones</th>' +
      '</tr></thead><tbody id="catalogoBody"></tbody></table></div></div>' +
      '<div class="pagination" id="catalogoPagination"></div>';

    catPager = window.CMMS_Pagination.create("catalogoPagination", renderCatalogTable);
    renderCatalogStats();
    renderCatalogTable();

    document.getElementById("catSearchInput").addEventListener("input", function (e) {
      catFilters.q = e.target.value;
      catPager.reset();
      renderCatalogTable();
    });
    document.getElementById("catGroupFilter").addEventListener("change", function (e) {
      catFilters.grupo = e.target.value;
      catPager.reset();
      renderCatalogTable();
    });
    document.getElementById("catClearFilters").addEventListener("click", function () {
      catFilters = { q: "", grupo: "" };
      document.getElementById("catSearchInput").value = "";
      document.getElementById("catGroupFilter").value = "";
      catPager.reset();
      renderCatalogTable();
    });
    document.getElementById("catExportBtn").addEventListener("click", exportCatalogExcel);
    var newBtn = document.getElementById("catNewBtn");
    if (newBtn) newBtn.addEventListener("click", function () { openCatalogForm(null); });
    document.getElementById("catalogoBody").addEventListener("click", function (e) {
      var v = e.target.closest("[data-cat-view]");
      if (v) { openCatalogDetail(v.getAttribute("data-cat-view")); return; }
      var ed = e.target.closest("[data-cat-edit]");
      if (ed) { openCatalogForm(ed.getAttribute("data-cat-edit")); return; }
      var tg = e.target.closest("[data-cat-toggle]");
      if (tg) {
        var id = tg.getAttribute("data-cat-toggle");
        var item = findById(id);
        if (!item) return;
        item.activo = item.activo === false;
        saveCatalog();
        renderCatalogStats();
        renderCatalogTable();
        showToast(item.activo ? "Ítem reactivado" : "Ítem desactivado");
        return;
      }
      var tr = e.target.closest("tr[data-cat-id]");
      if (tr) openCatalogDetail(tr.getAttribute("data-cat-id"));
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    loadCatalog();
    initCatalogView();
  });

  var GRUPO_TO_CATEGORIA = {
    "01": "Otro",
    "02": "Esterilización",
    "03": "Laboratorio",
    "04": "Terapia",
    "05": "Diagnóstico",
    "06": "Diagnóstico",
    "07": "Terapia",
    "08": "Diagnóstico",
    "09": "Otro"
  };

  function mapGrupoToCategoria(grupoNumero, esApoyoVital) {
    if (esApoyoVital === true) return "Soporte vital";
    var key = String(grupoNumero || "").padStart(2, "0");
    return GRUPO_TO_CATEGORIA[key] || "Otro";
  }

  function computeGE(item) {
    if (!item) return 0;
    return Number(item.puntaje_funcion_default || 0) +
      Number(item.puntaje_riesgo_default || 0) +
      Number(item.puntaje_requisitos_default || 0);
  }

  function computePuntajeCriticidad(item) {
    var ge = computeGE(item);
    return Math.min(10, Math.max(1, Math.round(ge / 2)));
  }

  function suggestCriticidad(item) {
    if (!item) return "";
    var ge = computeGE(item);
    if (item.es_apoyo_vital === true || ge >= 12) return "Alta";
    if (ge >= 8) return "Media";
    return "Baja";
  }

  var MPA_TO_DIAS = { 1: 365, 2: 180, 3: 120 };

  function mpaToPreventivoDias(mpa) {
    var key = Number(mpa);
    return MPA_TO_DIAS[key] || "";
  }

  window.CMMSCatalogoOficial = {
    ERROR_MSG: CAT_LOAD_ERROR,
    isLoaded: function () { return catLoadedOk || Array.isArray(window.CATALOGO_EQUIPOS_OFICIAL); },
    getItems: getItems,
    getActiveItems: getActiveItems,
    getGroups: getGroups,
    findById: findById,
    matchEquipment: matchEquipment,
    applyCatalogToRecord: applyCatalogToRecord,
    mapGrupoToCategoria: mapGrupoToCategoria,
    computeGE: computeGE,
    computePuntajeCriticidad: computePuntajeCriticidad,
    suggestCriticidad: suggestCriticidad,
    mpaToPreventivoDias: mpaToPreventivoDias,
    openHomologarModal: openHomologarModal,
    canAdmin: canAdminCatalog,
    refresh: function () { renderCatalogStats(); renderCatalogTable(); }
  };
})();
