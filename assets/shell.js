/* =========================================================
   CMMS-BioAI · Shell transversal
   Menú lateral de 14 módulos, temas, ayuda contextual,
   pestañas internas y menú hamburguesa en móvil.
   ========================================================= */
(function () {
  "use strict";

  var SIDEBAR_KEY = "cmms_biomedico_sidebar_v1";
  var THEME_KEY = "cmms_biomedico_theme_v1";

  var PAGES = [
    { id: "inicio", label: "Inicio", icon: "home", href: "index.html" },
    { id: "equipos", label: "Equipos", icon: "monitor_heart", href: "Equipos.html" },
    { id: "repuestos", label: "Repuestos", icon: "inventory_2", href: "Repuestos.html" },
    { id: "herramientas", label: "Herramientas", icon: "handyman", href: "Herramientas.html" },
    { id: "proveedores", label: "Proveedores", icon: "apartment", href: "Proveedores.html" },
    { id: "contratos", label: "Contratos", icon: "gavel", href: "Contratos.html" },
    { id: "ordenes", label: "Órdenes", icon: "assignment", href: "Ordenes.html" },
    { id: "preventivo", label: "Preventivo", icon: "event_repeat", href: "Preventivo.html" },
    { id: "planificacion", label: "Planificación", icon: "calendar_month", href: "Planificacion.html" },
    { id: "predictivo", label: "Predictivo", icon: "psychology", href: "Predictivo.html" },
    { id: "reportes", label: "Reportes", icon: "bar_chart", href: "Reportes.html" },
    { id: "usuarios", label: "Usuarios", icon: "group", href: "Usuarios.html" },
    { id: "configuracion", label: "Configuración", icon: "settings", href: "Configuracion.html" },
    { id: "bitacora", label: "Bitácora", icon: "history_edu", href: "Bitacora.html", separated: true }
  ];

  var THEMES = [
    { id: "claro", label: "Claro", dot: "#F8FAFC" },
    { id: "intermedio-claro", label: "Intermedio Claro", dot: "#E5EEFF" },
    { id: "central", label: "Central", dot: "#38485D" },
    { id: "intermedio-oscuro", label: "Intermedio Oscuro", dot: "#1B2B3F" },
    { id: "oscuro", label: "Oscuro", dot: "#031427" }
  ];

  /* Textos exactos de ayuda contextual (sección 4 del brief). */
  var HELP = {
    inicio: {
      title: "Inicio · Dashboard",
      icon: "home",
      desc: "Vista panorámica con gráficos, semáforos y alertas críticas del sistema.",
      purpose: "Permitir la toma de decisiones gerenciales y operativas en menos de 10 segundos.",
      limit: "Su precisión depende al 100% de que los técnicos registren los datos (cierres de OT, stock) en tiempo real."
    },
    equipos: {
      title: "Equipos",
      icon: "monitor_heart",
      desc: "Registro maestro de activos biomédicos con su clasificación, estado, ubicación y documentos.",
      purpose: "Crear una única fuente de verdad sobre qué equipos existen, dónde están y cuál es su riesgo.",
      limit: "No gestiona la depreciación contable ni el ciclo de vida financiero profundo."
    },
    repuestos: {
      title: "Repuestos",
      icon: "inventory_2",
      desc: "Control de inventario de consumibles y componentes de recambio.",
      purpose: "Evitar que un equipo crítico quede fuera de servicio por esperar un repuesto que tarda semanas en llegar.",
      limit: "No es un sistema de gestión de almacén farmacéutico (no maneja lotes complejos de medicamentos)."
    },
    herramientas: {
      title: "Herramientas",
      icon: "handyman",
      desc: "Inventario de activos reutilizables del taller (multímetros, simuladores, llaves).",
      purpose: "Trazabilidad de quién usa qué y, crucialmente, cuándo se debe calibrar la herramienta de medición.",
      limit: "Diseñado para control interno del taller, no para préstamos a largo plazo a otras instituciones."
    },
    proveedores: {
      title: "Proveedores",
      icon: "apartment",
      desc: "Base de datos centralizada de fabricantes, importadores, servicios técnicos autorizados y laboratorios de calibración acreditados.",
      purpose: "Centralizar información para agilizar cotizaciones, garantías, mantenimientos externalizados y calibraciones, cumpliendo la trazabilidad de RM 0129/2026.",
      limit: "No genera órdenes de compra formales ni se conecta con facturación electrónica. La evaluación de desempeño debe actualizarse periódicamente."
    },
    contratos: {
      title: "Contratos",
      icon: "gavel",
      desc: "Seguimiento de acuerdos de mantenimiento externalizado con terceros.",
      purpose: "Controlar fechas de vencimiento, coberturas y costos de servicios externalizados.",
      limit: "No sustituye un departamento legal ni gestiona multas o cláusulas complejas."
    },
    ordenes: {
      title: "Órdenes de Trabajo",
      icon: "assignment",
      desc: "Corazón operativo del sistema. Registro de fallas, asignación, ejecución, uso de repuestos y cierre.",
      purpose: "Documentar cada intervención correctiva con tiempos, costos y responsables.",
      limit: "Requiere disciplina humana. Si el técnico no la cierra, el inventario y las métricas se descuadran."
    },
    preventivo: {
      title: "Preventivo",
      icon: "event_repeat",
      desc: "Motor que genera automáticamente tareas periódicas basadas en frecuencias.",
      purpose: "Cumplir con las recomendaciones del fabricante y normativas locales antes de que el equipo falle.",
      limit: "Trabaja con frecuencias fijas. No adapta la frecuencia por sí solo (para eso está Predictivo)."
    },
    planificacion: {
      title: "Planificación",
      icon: "calendar_month",
      desc: "Vista de calendario o Gantt que consolida todas las actividades.",
      purpose: "Organizar la carga de trabajo semanal o mensual del personal biomédico.",
      limit: "La asignación es manual. No optimiza automáticamente rutas o cargas de trabajo."
    },
    predictivo: {
      title: "Predictivo · Módulo IA",
      icon: "psychology",
      desc: "Vista de alertas y probabilidades de falla generadas por algoritmos de aprendizaje automático.",
      purpose: "Anticiparse a la falla antes de que ocurra, sugiriendo intervenciones basadas en patrones.",
      limit: "Requiere un historial mínimo de 6 a 12 meses de datos limpios para que las predicciones tengan valor estadístico."
    },
    reportes: {
      title: "Reportes",
      icon: "bar_chart",
      desc: "Generación y exportación de documentos resumidos para gerencia o entidades reguladoras.",
      purpose: "Cumplimiento normativo (SEDES) y justificación de presupuestos anuales.",
      limit: "Los formatos son predefinidos. No es un generador ad-hoc ilimitado."
    },
    usuarios: {
      title: "Usuarios",
      icon: "group",
      desc: "Administración de cuentas, perfiles y permisos del sistema.",
      purpose: "Seguridad de la información y trazabilidad de quién hizo cada cambio. Los usuarios con rol Ingeniero Clínico son candidatos para responsable UGEM.",
      limit: "Sistema de autenticación local. No se sincroniza con Active Directory en esta versión."
    },
    configuracion: {
      title: "Configuración",
      icon: "settings",
      desc: "Ajustes globales del sistema (nombre de la clínica, rutas de archivos, prefijos, backups).",
      purpose: "Permitir que el sistema se adapte a diferentes instituciones sin tocar el código fuente.",
      limit: "Cambios estructurales profundos (migrar de SQLite a PostgreSQL) requieren intervención técnica."
    },
    bitacora: {
      title: "Bitácora",
      icon: "history_edu",
      desc: "Página interna que documenta la evolución del software, versiones, cambios y guía visual.",
      purpose: "Mantener trazabilidad del desarrollo, garantizar consistencia visual y servir como hoja de ruta.",
      limit: "Es de uso exclusivo interno (desarrollador/tutor). No aporta valor operativo al hospital."
    }
  };

  function ico(name) {
    return '<span class="ic material-symbols-rounded" aria-hidden="true">' + name + "</span>";
  }
  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function pageId() {
    return document.body.getAttribute("data-page") || "equipos";
  }
  function currentPage() {
    var id = pageId();
    for (var i = 0; i < PAGES.length; i++) if (PAGES[i].id === id) return PAGES[i];
    return PAGES[1];
  }

  /* ---------- Sidebar ---------- */
  function buildSidebar() {
    var app = document.querySelector(".app");
    if (!app || document.getElementById("appSidebar")) return;
    var active = pageId();

    var nav = PAGES.map(function (p) {
      var cls = "nav-item" + (p.id === active ? " active" : "");
      var sep = p.separated ? '<div class="nav-sep" role="separator"></div>' : "";
      return sep +
        '<a class="' + cls + '" href="' + p.href + '" data-nav="' + p.id + '" data-label="' + esc(p.label) +
        '" title="' + esc(p.label) + '"' + (p.id === active ? ' aria-current="page"' : "") + ">" +
        ico(p.icon) + '<span class="nav-text">' + esc(p.label) + "</span></a>";
    }).join("");

    var themeOptions = THEMES.map(function (t) {
      return '<button class="theme-option" type="button" role="menuitemradio" data-theme-choice="' + t.id + '" aria-checked="false">' +
        '<span class="theme-dot" style="background:' + t.dot + '"></span>' +
        '<span>' + esc(t.label) + "</span>" +
        '<span class="ic material-symbols-rounded check">check</span>' +
      "</button>";
    }).join("");

    var resetHtml = (active === "equipos" || active === "repuestos")
      ? '<button class="reset-btn" id="resetBtn" data-label="Restablecer datos" title="Restablecer datos">' +
          ico("restart_alt") + '<span class="nav-text">Restablecer datos</span></button>'
      : "";

    var aside = document.createElement("aside");
    aside.className = "sidebar";
    aside.id = "appSidebar";
    aside.innerHTML =
      '<button class="sidebar-toggle" id="sidebarToggle" type="button" title="Contraer menú" aria-label="Contraer menú" aria-expanded="true">' +
        ico("chevron_left") +
      "</button>" +
      '<div class="brand">' +
        '<div class="brand-mark">' + ico("monitor_heart") + "</div>" +
        '<div class="brand-text">' +
          '<div class="brand-name">CMMS-BioAI</div>' +
          '<div class="brand-sub">Prototipo</div>' +
        "</div>" +
      "</div>" +
      '<nav class="nav" aria-label="Navegación principal">' + nav + "</nav>" +
      '<div class="sidebar-foot">' +
        '<div class="theme-picker" id="themePicker">' +
          '<button class="reset-btn theme-btn" id="themeBtn" type="button" data-label="Tema: Claro" title="Tema: Claro" aria-label="Tema: Claro" aria-haspopup="true" aria-expanded="false">' +
            ico("palette") + '<span class="nav-text">Tema: <b id="themeLabel">Claro</b></span>' +
          "</button>" +
          '<div class="theme-menu" id="themeMenu" role="menu" aria-label="Tema visual">' + themeOptions + "</div>" +
        "</div>" +
        resetHtml +
        '<div class="nav-sep"></div>' +
        '<p class="sidebar-note">Prototipo local. Los cambios se guardan en este navegador.</p>' +
      "</div>";

    app.insertBefore(aside, app.firstChild);
  }

  /* ---------- Tema ---------- */
  function storedTheme() {
    var theme = null;
    try { theme = localStorage.getItem(THEME_KEY); } catch (e) { /* sin almacenamiento */ }
    if (!THEMES.some(function (t) { return t.id === theme; })) {
      theme = document.documentElement.getAttribute("data-theme") || "claro";
    }
    return THEMES.some(function (t) { return t.id === theme; }) ? theme : "claro";
  }
  function themeLabel(id) {
    for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i].label;
    return "Claro";
  }
  function applyTheme(id) {
    var valid = THEMES.some(function (t) { return t.id === id; });
    if (!valid) id = "claro";
    document.documentElement.setAttribute("data-theme", id);
    var label = document.getElementById("themeLabel");
    if (label) label.textContent = themeLabel(id);
    var themeButton = document.getElementById("themeBtn");
    if (themeButton) {
      var activeLabel = "Tema: " + themeLabel(id);
      themeButton.title = activeLabel;
      themeButton.setAttribute("aria-label", activeLabel);
      themeButton.setAttribute("data-label", activeLabel);
    }
    document.querySelectorAll("[data-theme-choice]").forEach(function (b) {
      var on = b.getAttribute("data-theme-choice") === id;
      b.classList.toggle("active", on);
      b.setAttribute("aria-checked", on ? "true" : "false");
    });
    try { localStorage.setItem(THEME_KEY, id); } catch (e) { /* sin almacenamiento */ }
  }
  function initTheme() {
    applyTheme(storedTheme());
    window.setCMMSTheme = applyTheme;
    var picker = document.getElementById("themePicker");
    var btn = document.getElementById("themeBtn");
    var menu = document.getElementById("themeMenu");
    if (!btn || !menu) return;
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = menu.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    menu.addEventListener("click", function (e) {
      var choice = e.target.closest("[data-theme-choice]");
      if (!choice) return;
      applyTheme(choice.getAttribute("data-theme-choice"));
      menu.classList.remove("open");
      btn.setAttribute("aria-expanded", "false");
    });
    document.addEventListener("click", function (e) {
      if (picker && !picker.contains(e.target)) {
        menu.classList.remove("open");
        btn.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---------- Menú lateral retráctil y móvil ---------- */
  function initSidebar() {
    var toggle = document.getElementById("sidebarToggle");
    var sidebar = document.getElementById("appSidebar");
    var backdrop = document.getElementById("sidebarBackdrop");
    var hamburger = document.getElementById("mobileMenuBtn");
    if (!sidebar) return;

    var collapsed = document.documentElement.classList.contains("sidebar-collapsed");
    try { collapsed = localStorage.getItem(SIDEBAR_KEY) === "collapsed"; } catch (e) { /* sin almacenamiento */ }
    setCollapsed(collapsed, false);

    if (toggle) toggle.addEventListener("click", function () {
      setCollapsed(!document.documentElement.classList.contains("sidebar-collapsed"), true);
    });
    if (hamburger) hamburger.addEventListener("click", function () {
      sidebar.classList.add("open");
      if (backdrop) backdrop.classList.add("show");
      document.body.classList.add("menu-open");
      hamburger.setAttribute("aria-expanded", "true");
    });
    function closeMobile() {
      sidebar.classList.remove("open");
      if (backdrop) backdrop.classList.remove("show");
      document.body.classList.remove("menu-open");
      if (hamburger) hamburger.setAttribute("aria-expanded", "false");
    }
    if (backdrop) backdrop.addEventListener("click", closeMobile);
    sidebar.querySelectorAll("a.nav-item").forEach(function (a) {
      a.addEventListener("click", closeMobile);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeMobile();
    });

    function setCollapsed(value, persist) {
      document.documentElement.classList.toggle("sidebar-collapsed", value);
      var btn = document.getElementById("sidebarToggle");
      if (btn) {
        var label = value ? "Expandir menú" : "Contraer menú";
        btn.innerHTML = ico(value ? "chevron_right" : "chevron_left");
        btn.title = label;
        btn.setAttribute("aria-label", label);
        btn.setAttribute("aria-expanded", String(!value));
      }
      if (persist) {
        try { localStorage.setItem(SIDEBAR_KEY, value ? "collapsed" : "expanded"); } catch (e) { /* sin almacenamiento */ }
      }
    }
  }

  /* ---------- Barra móvil ---------- */
  function buildMobileBar() {
    if (document.querySelector(".mobile-bar")) return;
    var page = currentPage();
    var bar = document.createElement("div");
    bar.className = "mobile-bar";
    bar.innerHTML =
      '<button class="icon-btn mobile-menu-btn" id="mobileMenuBtn" type="button" aria-label="Abrir menú" aria-controls="appSidebar" aria-expanded="false">' +
        ico("menu") +
      "</button>" +
      '<div class="mobile-brand">' + ico("monitor_heart") + "<span>CMMS-BioAI</span></div>" +
      '<span class="mobile-page">' + esc(page.label) + "</span>";
    document.body.insertBefore(bar, document.body.firstChild);

    var backdrop = document.createElement("div");
    backdrop.className = "sidebar-backdrop";
    backdrop.id = "sidebarBackdrop";
    document.body.appendChild(backdrop);
  }

  /* ---------- Ayuda contextual ---------- */
  function buildHelpDrawer() {
    if (document.getElementById("helpOverlay")) return;
    var overlay = document.createElement("div");
    overlay.className = "overlay drawer-overlay";
    overlay.id = "helpOverlay";
    overlay.setAttribute("aria-hidden", "true");
    overlay.innerHTML =
      '<aside class="drawer help-drawer" role="dialog" aria-modal="true" aria-labelledby="helpTitle">' +
        '<div class="drawer-head">' +
          '<div class="help-hero">' +
            '<div class="help-hero-icon" id="helpIcon">' + ico("info") + "</div>" +
            '<div>' +
              '<div class="eyebrow">Ayuda contextual</div>' +
              '<h2 id="helpTitle">Ayuda</h2>' +
            "</div>" +
          "</div>" +
          '<p class="drawer-sub" id="helpSub">Descripción, propósito y limitaciones de esta página.</p>' +
        "</div>" +
        '<div class="drawer-body">' +
          '<section class="help-section"><h4>' + ico("subject") + "Descripción</h4><p id=\"helpDesc\"></p></section>" +
          '<section class="help-section"><h4>' + ico("flag") + "Propósito</h4><p id=\"helpPurpose\"></p></section>" +
          '<section class="help-section"><h4>' + ico("report") + "Limitación</h4><p id=\"helpLimit\"></p></section>" +
          '<div class="help-note">' + ico("lightbulb") + " Esta ayuda describe el alcance del módulo dentro del prototipo y no reemplaza la documentación funcional definitiva.</div>" +
        "</div>" +
        '<div class="drawer-foot">' +
          '<div class="doc-foot-note">CMMS-BioAI · guía de módulos</div>' +
          '<div class="modal-foot-actions"><button class="btn primary" type="button" id="helpDone">Entendido</button></div>' +
        "</div>" +
      "</aside>";
    document.body.appendChild(overlay);

    function closeHelp() {
      overlay.classList.remove("open");
      overlay.setAttribute("aria-hidden", "true");
      document.body.style.overflow = document.querySelector(".overlay.open") ? "hidden" : "";
    }
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) closeHelp();
    });
    var done = document.getElementById("helpDone");
    if (done) done.addEventListener("click", closeHelp);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && overlay.classList.contains("open")) closeHelp();
    });
    window.__closeHelp = closeHelp;
  }

  function openHelp(id) {
    var help = HELP[id] || HELP[pageId()] || HELP.equipos;
    var title = document.getElementById("helpTitle");
    var sub = document.getElementById("helpSub");
    var icon = document.getElementById("helpIcon");
    if (title) title.textContent = help.title;
    if (sub) sub.textContent = "Descripción, propósito y limitaciones de " + help.title + ".";
    if (icon) icon.innerHTML = ico(help.icon || "info");
    var desc = document.getElementById("helpDesc");
    var purpose = document.getElementById("helpPurpose");
    var limit = document.getElementById("helpLimit");
    if (desc) desc.textContent = help.desc;
    if (purpose) purpose.textContent = help.purpose;
    if (limit) limit.textContent = help.limit;
    var overlay = document.getElementById("helpOverlay");
    if (!overlay) return;
    overlay.classList.add("open");
    overlay.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    var done = document.getElementById("helpDone");
    if (done) done.focus({ preventScroll: true });
  }

  function initHelp() {
    document.querySelectorAll("[data-help]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openHelp(btn.getAttribute("data-help") || pageId());
      });
    });
  }

  /* ---------- Pestañas internas ---------- */
  function activateTab(group, name) {
    var tabs = group.querySelectorAll("[data-tab]");
    tabs.forEach(function (t) {
      var on = t.getAttribute("data-tab") === name;
      t.classList.toggle("active", on);
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.setAttribute("tabindex", on ? "0" : "-1");
    });
    var scope = group.closest(".main") || document;
    scope.querySelectorAll("[data-panel]").forEach(function (p) {
      p.hidden = p.getAttribute("data-panel") !== name;
    });
    if (window.history && history.replaceState) {
      try {
        var url = new URL(window.location.href);
        if (name === "inventario" || name === "catalogo") url.searchParams.delete("tab");
        else url.searchParams.set("tab", name);
        history.replaceState(null, "", url.toString());
      } catch (e) { /* file:// sin URL */ }
    }
    document.dispatchEvent(new CustomEvent("cmms:tab", { detail: { page: pageId(), tab: name } }));
  }

  function initTabs() {
    document.querySelectorAll("[data-tabs]").forEach(function (group) {
      // Si el HTML no marca una pestaña activa, activa la primera.
      if (!group.querySelector("[data-tab].active")) {
        var first = group.querySelector("[data-tab]");
        if (first) activateTab(group, first.getAttribute("data-tab"));
      }
      group.addEventListener("click", function (e) {
        var tab = e.target.closest("[data-tab]");
        if (!tab || !group.contains(tab)) return;
        activateTab(group, tab.getAttribute("data-tab"));
      });
      group.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        var tabs = Array.prototype.slice.call(group.querySelectorAll("[data-tab]"));
        var idx = tabs.indexOf(document.activeElement);
        if (idx < 0) return;
        e.preventDefault();
        idx = (idx + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
        tabs[idx].focus();
        activateTab(group, tabs[idx].getAttribute("data-tab"));
      });
    });

    // Restaura la pestaña desde ?tab= cuando exista.
    try {
      var params = new URLSearchParams(window.location.search);
      var tab = params.get("tab");
      if (tab) {
        var group = document.querySelector("[data-tabs]");
        if (group && group.querySelector('[data-tab="' + tab + '"]')) activateTab(group, tab);
      }
    } catch (e) { /* sin URLSearchParams */ }
  }

  /* ---------- Inicio ---------- */
  buildSidebar();
  buildMobileBar();
  buildHelpDrawer();
  initTheme();
  initSidebar();
  initHelp();
  initTabs();

  window.CMMS_SHELL = {
    pages: PAGES,
    themes: THEMES,
    openHelp: openHelp,
    applyTheme: applyTheme,
    applyTab: function (page, tab) {
      var group = document.querySelector("[data-tabs]");
      if (group && group.querySelector('[data-tab="' + tab + '"]')) activateTab(group, tab);
    },
    page: pageId
  };
})();
