(function () {
  "use strict";

  var KEY = "cmms_biomedico_usuarios_v1";
  var SEED_IDS = ["U-01", "U-02", "U-03", "U-04", "U-05", "U-06"];
  var ROLES = [
    { value: "Ingeniero Clínico Jefe UGEM", kind: "ingeniero", profile: "Administrador UGEM" },
    { value: "Ingeniero Clínico Resp. Mant.", kind: "ingeniero", profile: "Gestor / Ejecutor" },
    { value: "Técnico en Mantenimiento", kind: "tecnico", profile: "Gestor / Ejecutor" },
    { value: "Enfermería - Cuidado Diario Anexo 11", kind: "servicio", profile: "Enfermería / Servicio" },
    { value: "Consulta - Solo Lectura", kind: "consulta", profile: "Consulta" }
  ];
  var DICTIONARY = [
    ["id_usuario", "VARCHAR(36) · PK", "Sí", "cmms", "Identificador único de la cuenta; no se reutiliza."],
    ["nombre_completo", "VARCHAR(120)", "Sí", "cmms", "Nombres y apellidos completos con grado académico o título profesional."],
    ["correo", "VARCHAR(120) · UNIQUE", "Sí", "cmms", "Correo institucional único para notificaciones y acceso."],
    ["rol", "ENUM", "Sí", "cmms", "Perfil de acceso; diferencia funciones UGEM, Cuidado Diario (Anexo 11) y consulta."],
    ["estado", "ENUM", "Sí", "cmms", "Estado de la cuenta. La baja se registra como Inactivo y no borra trazabilidad."],
    ["fecha_creacion", "DATE · ISO-8601", "Sí", "cmms", "Fecha de alta de la cuenta."],
    ["ultima_conexion", "DATETIME · ISO-8601", "Auto", "cmms", "Último inicio de sesión registrado."],
    ["registro_sib", "VARCHAR(32)", "Condicional", "mof", "Matrícula vigente en la Sociedad de Ingenieros de Bolivia; obligatoria para Ingeniería Clínica."],
    ["formacion_academica", "VARCHAR(150)", "Sí", "mof", "Título habilitante y posgrado o curso según Tabla N° 1 del Anexo 2."],
    ["experiencia_anios", "DECIMAL(3,1)", "Sí", "mof", "Años verificados en mantenimiento de equipos médicos, según Tabla N° 1."],
    ["cargo_ugem", "VARCHAR(80)", "Sí", "mof", "Puesto en el organigrama establecido por la Tabla N° 2."],
    ["servicios_asignados", "TEXT / JSON", "Sí", "mof", "Servicios clínicos asignados o funciones transversales." ]
  ];
  var users = [];
  var canPersist = true;
  var editingId = null;
  var pendingDeactivateId = null;
  var activeRoleFilter = "all";
  var activeDictionaryFilter = "all";
  var userViewMode = "tabla";
  var returnFocus = null;

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }
  function renderTechnicalSheet() {
    var description = document.getElementById("technicalDescription");
    var purpose = document.getElementById("technicalPurpose");
    var limitations = document.getElementById("technicalLimitations");
    if (description) {
      description.textContent = "Administra las cuentas CMMS y los campos del padrón MOF UGEM: identidad, correo, rol, estado, registro SIB, formación académica, experiencia, cargo y servicios asignados.";
    }
    if (purpose) {
      purpose.textContent = "Apoya el cumplimiento de RM 0129/2026 (Anexo 2 · MOF UGEM) y el control trazable de perfiles y accesos al CMMS.";
    }
    if (limitations) {
      limitations.textContent = "Persiste en el navegador mediante localStorage; exportación e importación Excel son locales y sin servidor. El padrón MOF contiene únicamente personal UGEM activo o inactivo.";
    }
  }
  function uuid() {
    return window.crypto && window.crypto.randomUUID
      ? window.crypto.randomUUID()
      : "U-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }
  function now() { return new Date().toISOString(); }
  function toast(message) {
    var el = document.getElementById("toast");
    if (!el) return;
    el.innerHTML = '<span class="ic material-symbols-rounded" aria-hidden="true">info</span><span>' + esc(message) + "</span>";
    el.classList.add("show");
    window.clearTimeout(toast.timer);
    toast.timer = window.setTimeout(function () { el.classList.remove("show"); }, 3200);
  }
  function log(type, title, detail, icon) {
    if (typeof window.logAction === "function") window.logAction(type, title, detail, icon);
  }
  function dateLabel(value) {
    if (!value) return "—";
    var match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/);
    return match ? match[3] + "/" + match[2] + "/" + match[1] + (match[4] ? " " + match[4] + ":" + match[5] : "") : String(value);
  }
  function engineerFunctions() {
    return [
      "Formular y supervisar especificaciones para nuevos equipos médicos.",
      "Participar en comités de evaluación y recepción tecnológica.",
      "Gestionar indicadores, Tecnovigilancia y trazabilidad normativa."
    ];
  }
  function technicianFunctions() {
    return [
      "Ejecutar mantenimiento predictivo, preventivo y correctivo de equipos médicos.",
      "Documentar intervenciones en Órdenes de Servicio y Hoja de Vida.",
      "Registrar pruebas, repuestos y hallazgos técnicos en el CMMS."
    ];
  }
  function roleFunctions(role) {
    var info = roleInfo(role);
    if (info && info.kind === "tecnico") return technicianFunctions();
    if (info && info.kind === "servicio") {
      return [
        "Registrar el cuidado diario y las verificaciones de uso de equipos (Anexo 11).",
        "Notificar fallas y solicitar Órdenes de Servicio al equipo UGEM.",
        "Seguir las instrucciones de seguridad y operación del servicio."
      ];
    }
    if (info && info.kind === "consulta") {
      return [
        "Consultar inventario, Bitácora, reportes e indicadores.",
        "No editar ni eliminar registros del sistema."
      ];
    }
    return engineerFunctions();
  }
  function seedStaff() {
    return [
      {
        id_usuario: "U-01", nombre_completo: "Ing. Carlos Méndez Rojas", correo: "c.mendez@hospital.gob.bo",
        rol: "Ingeniero Clínico Jefe UGEM", estado: "Activo", fecha_creacion: "2026-01-05",
        ultima_conexion: "2026-12-16T08:14:00", registro_sib: "SIB RNI-48210",
        formacion_academica: "Lic. Ingeniería Biomédica + Diplomado en Mantenimiento",
        experiencia_anios: 6, cargo_ugem: "Jefe de la Unidad UGEM",
        servicios_asignados: "Coordinación general UGEM, comités de recepción y Tecnovigilancia",
        funciones_normativas: [
          "Formular y supervisar especificaciones para nuevos equipos médicos.",
          "Participar en comités de evaluación y recepción tecnológica.",
          "Manejar indicadores de estructura, proceso y resultado (Anexo 8).",
          "Representar a la UGEM ante Dirección y Administración y Finanzas."
        ],
        perfil_cmms: "Administrador UGEM"
      },
      {
        id_usuario: "U-02", nombre_completo: "Ing. Valeria Quispe Mamani", correo: "v.quispe@hospital.gob.bo",
        rol: "Ingeniero Clínico Resp. Mant.", estado: "Activo", fecha_creacion: "2026-01-05",
        ultima_conexion: "2026-12-16T07:52:00", registro_sib: "SIB RNI-51904",
        formacion_academica: "Lic. Ingeniería Electrónica + Maestría en Gestión Biomédica",
        experiencia_anios: 4, cargo_ugem: "Responsable de Gestión de Mantenimiento",
        servicios_asignados: "Servicios Críticos y Hospitalización",
        funciones_normativas: [
          "Elaborar el plan de mantenimiento preventivo y calcular frecuencias (Anexo 12).",
          "Coordinar y verificar mantenimientos ejecutados por servicios externos.",
          "Gestionar el stock mínimo esencial de repuestos (Anexo 4).",
          "Instruir al personal clínico en manejo seguro y cuidado diario (Anexo 11)."
        ],
        perfil_cmms: "Gestor / Ejecutor"
      },
      {
        id_usuario: "U-03", nombre_completo: "Téc. Sofía Rojas Paredes", correo: "s.rojas@hospital.gob.bo",
        rol: "Técnico en Mantenimiento", estado: "Activo", fecha_creacion: "2026-01-05",
        ultima_conexion: "2026-12-16T07:30:00", registro_sib: "",
        formacion_academica: "Técnico Superior en Electromedicina",
        experiencia_anios: 3, cargo_ugem: "Técnica de Servicios Críticos",
        servicios_asignados: "UCI, Quirófano y Urgencias",
        funciones_normativas: [
          "Instalar y ejecutar mantenimiento predictivo, preventivo y correctivo.",
          "Documentar intervenciones en Órdenes de Servicio (Anexo 6) y CMMS.",
          "Detectar equipos obsoletos o con fallas recurrentes para evaluación de baja."
        ],
        perfil_cmms: "Gestor / Ejecutor"
      },
      {
        id_usuario: "U-04", nombre_completo: "Téc. Diego Torrez Salazar", correo: "d.torrez@hospital.gob.bo",
        rol: "Técnico en Mantenimiento", estado: "Activo", fecha_creacion: "2026-01-05",
        ultima_conexion: "2026-12-15T17:45:00", registro_sib: "",
        formacion_academica: "Técnico Medio en Biomédica",
        experiencia_anios: 4, cargo_ugem: "Técnico de Diagnóstico",
        servicios_asignados: "Imagenología y Laboratorio Clínico",
        funciones_normativas: [
          "Ejecutar protocolos preventivos (Anexo 10) en equipos de diagnóstico.",
          "Asistir en verificaciones de calibración y desempeño técnico.",
          "Capacitar al personal usuario en cuidado diario (Anexo 11)."
        ],
        perfil_cmms: "Gestor / Ejecutor"
      },
      {
        id_usuario: "U-05", nombre_completo: "Téc. Marco Vega Chávez", correo: "m.vega@hospital.gob.bo",
        rol: "Técnico en Mantenimiento", estado: "Activo", fecha_creacion: "2026-01-05",
        ultima_conexion: "2026-12-15T14:20:00", registro_sib: "",
        formacion_academica: "Técnico Superior en Electrónica + Curso de Equipos Médicos",
        experiencia_anios: 2, cargo_ugem: "Técnico de Servicios Ambulatorios",
        servicios_asignados: "Consulta Externa, Odontología y Esterilización",
        funciones_normativas: [
          "Ejecutar inspecciones operativas y mantenimientos preventivos programados.",
          "Registrar consumo de repuestos e insumos asociados a cada orden.",
          "Mantener trazabilidad en Hoja de Vida (Anexo 7)."
        ],
        perfil_cmms: "Gestor / Ejecutor"
      },
      {
        id_usuario: "U-06", nombre_completo: "Téc. Lucía Fernández Arce", correo: "l.fernandez@hospital.gob.bo",
        rol: "Técnico en Mantenimiento", estado: "Activo", fecha_creacion: "2026-01-05",
        ultima_conexion: "2026-12-16T06:10:00", registro_sib: "",
        formacion_academica: "Técnico Superior en Electromedicina",
        experiencia_anios: 2, cargo_ugem: "Técnica de Seguridad Eléctrica y Guardia",
        servicios_asignados: "Seguridad eléctrica y guardia",
        funciones_normativas: [
          "Realizar inspecciones de seguridad eléctrica de equipos médicos.",
          "Brindar soporte técnico inmediato en fallas de Apoyo Vital (Anexo 13).",
          "Registrar mediciones con analizadores calibrados."
        ],
        perfil_cmms: "Gestor / Ejecutor"
      }
    ];
  }
  function normalizeUser(user) {
    var result = Object.assign({}, user);
    result.id_usuario = String(result.id_usuario || uuid());
    result.nombre_completo = String(result.nombre_completo || "");
    result.correo = String(result.correo || "");
    result.rol = String(result.rol || "Consulta");
    result.estado = result.estado === "Inactivo" ? "Inactivo" : "Activo";
    result.fecha_creacion = String(result.fecha_creacion || now().slice(0, 10));
    result.ultima_conexion = String(result.ultima_conexion || "");
    result.registro_sib = String(result.registro_sib || "");
    result.formacion_academica = String(result.formacion_academica || "");
    result.experiencia_anios = result.experiencia_anios == null ? "" : result.experiencia_anios;
    result.cargo_ugem = String(result.cargo_ugem || "");
    result.servicios_asignados = String(result.servicios_asignados || "");
    result.funciones_normativas = Array.isArray(result.funciones_normativas) ? result.funciones_normativas : [];
    return result;
  }
  function persist(nextUsers) {
    if (!canPersist) {
      toast("No se puede guardar: el almacenamiento local no está disponible.");
      return false;
    }
    try {
      localStorage.setItem(KEY, JSON.stringify(nextUsers));
      users = nextUsers;
      return true;
    } catch (error) {
      toast("No se pudo guardar el usuario en este navegador.");
      return false;
    }
  }
  function loadUsers() {
    var raw;
    try {
      raw = localStorage.getItem(KEY);
    } catch (error) {
      canPersist = false;
      users = seedStaff();
      toast("No se pudo acceder al almacenamiento local; los cambios están deshabilitados.");
      return;
    }

    if (raw === null) {
      users = seedStaff();
      persist(users);
    } else {
      try {
        var parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) throw new Error("El formato de usuarios no es válido.");
        users = parsed.filter(function (user) { return user && typeof user === "object"; }).map(normalizeUser);
        if (!users.length) users = seedStaff();
      } catch (error) {
        canPersist = false;
        users = [];
        toast("No se pudieron leer los usuarios guardados; no se sobrescribieron los datos.");
        return;
      }
    }

    var seedIds = {};
    users.forEach(function (user) { seedIds[user.id_usuario] = true; });
    var missingStaff = seedStaff().filter(function (user) { return !seedIds[user.id_usuario]; });
    if (missingStaff.length) {
      var initialUsers = users.concat(missingStaff);
      if (!persist(initialUsers)) canPersist = false;
    }
  }
  function roleInfo(role) {
    for (var i = 0; i < ROLES.length; i++) if (ROLES[i].value === role) return ROLES[i];
    if (/ingeniero clínico/i.test(role)) return { kind: "ingeniero", profile: "Gestor / Ejecutor" };
    if (/técnico.*mantenimiento/i.test(role)) return { kind: "tecnico", profile: "Gestor / Ejecutor" };
    if (/enfermería/i.test(role)) return { kind: "servicio", profile: "Enfermería / Servicio" };
    if (/consulta/i.test(role)) return { kind: "consulta", profile: "Consulta" };
    return null;
  }
  function staffUsers() {
    return users.filter(function (user) { return roleInfo(user.rol) !== null; });
  }
  function rosterUsers() {
    return staffUsers().filter(function (user) {
      var info = roleInfo(user.rol);
      return info.kind === "ingeniero" || info.kind === "tecnico";
    });
  }
  function isComplete(user) {
    var info = roleInfo(user.rol);
    return Boolean(user.nombre_completo && user.correo && user.formacion_academica &&
      user.experiencia_anios !== "" && user.cargo_ugem && user.servicios_asignados &&
      (info.kind !== "ingeniero" || user.registro_sib));
  }
  function renderStats() {
    var roster = rosterUsers();
    var personnel = staffUsers();
    var active = roster.filter(function (user) { return user.estado === "Activo"; });
    var engineers = active.filter(function (user) { return roleInfo(user.rol).kind === "ingeniero"; });
    var withSib = engineers.filter(function (user) { return user.registro_sib.trim(); });
    var complete = active.filter(isComplete).length;
    var percentage = active.length ? Math.round((complete / active.length) * 100) : 0;
    document.getElementById("statStaff").textContent = active.length + " activos";
    document.getElementById("statCompliance").textContent = percentage + "%";
    document.getElementById("statSib").textContent = withSib.length + " / " + engineers.length;
    document.getElementById("personalCount").textContent = personnel.length;
    document.getElementById("engineerCount").textContent = roster.filter(function (user) { return roleInfo(user.rol).kind === "ingeniero"; }).length;
    document.getElementById("technicianCount").textContent = roster.filter(function (user) { return roleInfo(user.rol).kind === "tecnico"; }).length;
    document.getElementById("staffTotalCount").textContent = personnel.length;
    document.getElementById("engineerFilterCount").textContent = roster.filter(function (user) { return roleInfo(user.rol).kind === "ingeniero"; }).length;
    document.getElementById("technicianFilterCount").textContent = roster.filter(function (user) { return roleInfo(user.rol).kind === "tecnico"; }).length;
  }
  function profileClass(role) {
    var kind = roleInfo(role);
    if (!kind) return "b-gray";
    if (kind.kind === "ingeniero") return "b-teal";
    if (kind.kind === "tecnico") return "b-blue";
    if (kind.kind === "servicio") return "b-ok";
    return "b-gray";
  }
  function userActionStack(user, extraClass) {
    return '<div class="row-actions-stack' + (extraClass ? " " + extraClass : "") + '">' +
      '<div class="action-line">' +
      '<button class="icon-btn" type="button" data-user-action="view" data-id="' + esc(user.id_usuario) + '" title="Ver ficha MOF" aria-label="Ver ficha MOF de ' + esc(user.nombre_completo) + '"><span class="ic material-symbols-rounded" aria-hidden="true">visibility</span></button>' +
      '<button class="icon-btn" type="button" data-user-action="edit" data-id="' + esc(user.id_usuario) + '" title="Editar" aria-label="Editar ' + esc(user.nombre_completo) + '"' + (canPersist ? "" : " disabled") + '><span class="ic material-symbols-rounded" aria-hidden="true">edit</span></button>' +
      (user.estado === "Activo" ? '<button class="icon-btn danger" type="button" data-user-action="deactivate" data-id="' + esc(user.id_usuario) + '" title="Dar de baja" aria-label="Dar de baja ' + esc(user.nombre_completo) + '"' + (canPersist ? "" : " disabled") + '><span class="ic material-symbols-rounded" aria-hidden="true">delete</span></button>' : "") +
      '</div></div>';
  }
  function renderTable() {
    var tbody = document.getElementById("users-tbody");
    var tableCard = document.getElementById("usersTableCard");
    var cardGrid = document.getElementById("usersCardGrid");
    if (tableCard) tableCard.hidden = userViewMode !== "tabla";
    if (cardGrid) cardGrid.hidden = userViewMode !== "tarjetas";
    var staff = staffUsers();
    if (!staff.length) {
      tbody.innerHTML = '<tr><td colspan="6"><div class="empty"><span class="ic material-symbols-rounded" aria-hidden="true">group_off</span><h3>No hay personal UGEM registrado</h3><p>Registra personal para completar el padrón MOF.</p></div></td></tr>';
      if (cardGrid) cardGrid.innerHTML = '<div class="empty" style="grid-column:1/-1"><span class="ic material-symbols-rounded" aria-hidden="true">group_off</span><h3>No hay personal UGEM registrado</h3><p>Registra personal para completar el padrón MOF.</p></div>';
      renderStats();
      return;
    }
    tbody.innerHTML = staff.map(function (user) {
      var role = roleInfo(user.rol);
      var profile = user.perfil_cmms || role.profile;
      var search = [
        user.nombre_completo, user.correo, user.rol, user.registro_sib, user.cargo_ugem,
        user.formacion_academica, user.servicios_asignados, profile
      ].join(" ").toLowerCase();
      return '<tr data-user-id="' + esc(user.id_usuario) + '" data-role-kind="' + role.kind + '" data-state="' + esc(user.estado) + '" data-search="' + esc(search) + '">' +
        '<td><div class="eq-name">' + esc(user.nombre_completo) + '</div><div class="cell-muted">' + esc(user.formacion_academica || "Formación pendiente") + (user.experiencia_anios !== "" ? " · " + esc(user.experiencia_anios) + " años exp." : "") + '</div><div class="eq-sub">' + esc(user.registro_sib || user.id_usuario) + '</div></td>' +
        '<td><span class="badge ' + profileClass(user.rol) + '">' + esc(user.rol) + '</span></td>' +
        '<td><div class="cell-main">' + esc(user.cargo_ugem || "Cargo pendiente") + '</div><div class="cell-muted">' + esc(user.servicios_asignados || "Servicios pendientes") + '</div></td>' +
        '<td><span class="badge ' + profileClass(user.rol) + '">' + esc(profile) + '</span></td>' +
        '<td><span class="badge ' + (user.estado === "Activo" ? "b-ok" : "b-danger") + '"><i></i>' + esc(user.estado) + '</span></td>' +
        '<td class="td-actions">' + userActionStack(user, "") + '</td></tr>';
    }).join("");
    if (cardGrid) {
      cardGrid.innerHTML = staff.map(function (user) {
        var role = roleInfo(user.rol);
        var profile = user.perfil_cmms || role.profile;
        var search = [
          user.nombre_completo, user.correo, user.rol, user.registro_sib, user.cargo_ugem,
          user.formacion_academica, user.servicios_asignados, profile
        ].join(" ").toLowerCase();
        return '<article class="rep-card" data-user-id="' + esc(user.id_usuario) + '" data-role-kind="' + role.kind + '" data-state="' + esc(user.estado) + '" data-search="' + esc(search) + '">' +
          '<div class="rep-card-head"><div><span class="rep-card-pn">' + esc(user.registro_sib || user.id_usuario) + '</span><h3>' + esc(user.nombre_completo) + '</h3></div>' +
          '<span class="badge ' + (user.estado === "Activo" ? "b-ok" : "b-danger") + '"><i></i>' + esc(user.estado) + '</span></div>' +
          '<dl class="rep-card-meta">' +
            '<div><dt>Rol normativo</dt><dd><span class="badge ' + profileClass(user.rol) + '">' + esc(user.rol) + '</span></dd></div>' +
            '<div><dt>Cargo UGEM</dt><dd>' + esc(user.cargo_ugem || "Cargo pendiente") + '</dd></div>' +
            '<div><dt>Servicios</dt><dd>' + esc(user.servicios_asignados || "Servicios pendientes") + '</dd></div>' +
          '</dl>' +
          '<div class="rep-card-bottom"><span class="badge ' + profileClass(user.rol) + '">' + esc(profile) + '</span></div>' +
          userActionStack(user, "rep-card-actions") +
        '</article>';
      }).join("");
    }
    renderStats();
    applyFilters();
  }
  function applyFilters() {
    var search = document.getElementById("search-users").value.trim().toLowerCase();
    var state = document.getElementById("userStateFilter").value;
    var visible = 0;
    document.querySelectorAll("#users-tbody tr[data-user-id]").forEach(function (row) {
      var roleMatch = activeRoleFilter === "all" || row.getAttribute("data-role-kind") === activeRoleFilter;
      var searchMatch = !search || (row.getAttribute("data-search") || "").indexOf(search) >= 0;
      var stateMatch = !state || row.getAttribute("data-state") === state;
      row.hidden = !(roleMatch && searchMatch && stateMatch);
      if (!row.hidden) visible++;
    });
    document.querySelectorAll("#usersCardGrid article[data-user-id]").forEach(function (card) {
      var roleMatch = activeRoleFilter === "all" || card.getAttribute("data-role-kind") === activeRoleFilter;
      var searchMatch = !search || (card.getAttribute("data-search") || "").indexOf(search) >= 0;
      var stateMatch = !state || card.getAttribute("data-state") === state;
      card.hidden = !(roleMatch && searchMatch && stateMatch);
    });
    document.getElementById("userResultCount").textContent = visible + " de " + staffUsers().length + " perfiles";
  }
  function setRoleFilter(role) {
    activeRoleFilter = role;
    document.querySelectorAll("[data-user-filter]").forEach(function (button) {
      var active = button.getAttribute("data-user-filter") === role;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
    });
    applyFilters();
  }
  function renderDictionary() {
    document.getElementById("usersDictBody").innerHTML = DICTIONARY.map(function (row) {
      var origin = row[3];
      var requiredClass = row[2] === "Sí" ? "b-ok" : row[2] === "Condicional" ? "b-warn" : "b-gray";
      return '<tr data-dict-origin="' + origin + '">' +
        '<td><span class="mono">' + esc(row[0]) + "</span></td>" +
        '<td><span class="mono">' + esc(row[1]) + "</span></td>" +
        '<td><span class="badge ' + requiredClass + '">' + esc(row[2]) + "</span></td>" +
        '<td><span class="badge ' + (origin === "cmms" ? "b-gray" : "b-teal") + '">' + (origin === "cmms" ? "Cuenta CMMS" : "MOF Anexo 2") + "</span></td>" +
        "<td>" + esc(row[4]) + "</td></tr>";
    }).join("");
    applyDictionaryFilter();
  }
  function applyDictionaryFilter() {
    var visible = 0;
    document.querySelectorAll("#usersDictBody tr").forEach(function (row) {
      row.hidden = activeDictionaryFilter !== "all" && row.getAttribute("data-dict-origin") !== activeDictionaryFilter;
      if (!row.hidden) visible++;
    });
    document.getElementById("dictResultCount").textContent = visible + " campos";
    document.querySelectorAll("[data-dict-filter]").forEach(function (button) {
      var active = button.getAttribute("data-dict-filter") === activeDictionaryFilter;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }
  function openOverlay(id, focusSelector) {
    var overlay = document.getElementById(id);
    returnFocus = document.activeElement;
    overlay.classList.add("open");
    overlay.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    if (focusSelector) {
      var focusTarget = overlay.querySelector(focusSelector);
      if (focusTarget) focusTarget.focus({ preventScroll: true });
    }
  }
  function closeOverlay(id) {
    var overlay = document.getElementById(id);
    if (!overlay || !overlay.classList.contains("open")) return;
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden", "true");
    if (!document.querySelector(".overlay.open")) document.body.style.overflow = "";
    if (returnFocus && typeof returnFocus.focus === "function") returnFocus.focus({ preventScroll: true });
    returnFocus = null;
  }
  function updateSibRequirement() {
    var role = document.getElementById("userRole").value;
    var required = roleInfo(role) && roleInfo(role).kind === "ingeniero";
    var input = document.getElementById("userSib");
    input.required = Boolean(required);
    document.getElementById("userSibRequired").hidden = !required;
    document.getElementById("userSibOptional").hidden = Boolean(required);
  }
  function openUser(id) {
    editingId = id || null;
    var user = id ? users.find(function (item) { return item.id_usuario === id; }) : null;
    if (id && !user) return;
    document.getElementById("userModalTitle").textContent = user ? "Editar Personal UGEM" : "Registrar Personal UGEM";
    document.getElementById("userModalSub").textContent = user ? "Actualiza la cuenta y los atributos del MOF." : "Completa los datos de cuenta y el perfil normativo.";
    document.getElementById("userId").value = user ? user.id_usuario : "";
    document.getElementById("userName").value = user ? user.nombre_completo : "";
    document.getElementById("userEmail").value = user ? user.correo : "";
    document.getElementById("userRole").innerHTML = ROLES.map(function (role) {
      return '<option value="' + esc(role.value) + '">' + esc(role.value) + "</option>";
    }).join("");
    if (user && !ROLES.some(function (role) { return role.value === user.rol; })) {
      document.getElementById("userRole").insertAdjacentHTML("beforeend", '<option value="' + esc(user.rol) + '">Rol heredado: ' + esc(user.rol) + "</option>");
    }
    document.getElementById("userRole").value = user ? user.rol : ROLES[0].value;
    document.getElementById("userSib").value = user ? user.registro_sib : "";
    document.getElementById("userEducation").value = user ? user.formacion_academica : "";
    document.getElementById("userExperience").value = user && user.experiencia_anios !== "" ? user.experiencia_anios : "";
    document.getElementById("userCargo").value = user ? user.cargo_ugem : "";
    document.getElementById("userServices").value = user ? user.servicios_asignados : "";
    document.getElementById("userPassword").value = "";
    document.getElementById("userPasswordConfirm").value = "";
    document.getElementById("userPassword").required = !user;
    document.getElementById("passwordLabel").textContent = user ? "Contraseña nueva (opcional)" : "Contraseña";
    document.getElementById("userPasswordHint").textContent = user ? "Déjala vacía para conservar la contraseña actual." : "Necesaria para crear la cuenta de acceso.";
    document.getElementById("userPasswordConfirm").required = !user;
    updateSibRequirement();
    openOverlay("userOverlay", "#userName");
  }
  function closeUser() {
    closeOverlay("userOverlay");
    editingId = null;
    document.getElementById("userForm").reset();
  }
  function openDrawer(id) {
    var user = users.find(function (item) { return item.id_usuario === id; });
    if (!user) return;
    var info = roleInfo(user.rol) || { profile: "Cuenta CMMS" };
    document.getElementById("drawer-name").textContent = user.nombre_completo;
    document.getElementById("drawer-role").textContent = user.rol;
    document.getElementById("drawer-code").textContent = user.registro_sib || user.id_usuario;
    document.getElementById("drawer-id").textContent = user.id_usuario;
    document.getElementById("drawer-profile").textContent = user.perfil_cmms || info.profile;
    document.getElementById("drawer-edu").textContent = user.formacion_academica || "No registrado";
    document.getElementById("drawer-exp").textContent = user.experiencia_anios === "" ? "No registrada" : user.experiencia_anios + " años";
    document.getElementById("drawer-sib").textContent = user.registro_sib || "No registrado";
    document.getElementById("drawer-email").textContent = user.correo || "No registrado";
    document.getElementById("drawer-last-login").textContent = dateLabel(user.ultima_conexion);
    document.getElementById("drawer-created").textContent = dateLabel(user.fecha_creacion);
    document.getElementById("drawer-scope").textContent = user.servicios_asignados || "No registrados";
    document.getElementById("drawer-cargo").textContent = user.cargo_ugem || "No registrado";
    var statusBadge = document.getElementById("drawer-status");
    statusBadge.textContent = user.estado;
    statusBadge.className = "badge " + (user.estado === "Activo" ? "b-ok" : "b-danger");
    var functions = Array.isArray(user.funciones_normativas) && user.funciones_normativas.length
      ? user.funciones_normativas
      : roleFunctions(user.rol);
    document.getElementById("drawer-funcs").innerHTML = functions.map(function (item) { return "<li>" + esc(item) + "</li>"; }).join("");
    openOverlay("userDrawerOverlay", "#userDrawerClose");
  }
  function openDeactivate(id) {
    var user = users.find(function (item) { return item.id_usuario === id; });
    if (!user || user.estado !== "Activo") return;
    pendingDeactivateId = id;
    document.getElementById("deactivateUserMessage").textContent =
      "¿Confirmar la baja lógica de " + user.nombre_completo + "? La cuenta quedará Inactiva y se conservará su historial en Bitácora, Órdenes de Servicio y Hoja de Vida.";
    openOverlay("deactivateOverlay", "#deactivateCancel");
  }
  function saveUser(event) {
    event.preventDefault();
    var form = document.getElementById("userForm");
    if (!form.reportValidity()) return;
    var name = document.getElementById("userName").value.trim();
    var email = document.getElementById("userEmail").value.trim().toLowerCase();
    var role = document.getElementById("userRole").value;
    var sib = document.getElementById("userSib").value.trim();
    var password = document.getElementById("userPassword").value;
    var passwordConfirm = document.getElementById("userPasswordConfirm").value;
    if (users.some(function (user) { return user.correo.toLowerCase() === email && user.id_usuario !== editingId; })) {
      toast("El correo ya está registrado.");
      document.getElementById("userEmail").focus();
      return;
    }
    if (password && password !== passwordConfirm) {
      toast("Las contraseñas no coinciden.");
      document.getElementById("userPasswordConfirm").focus();
      return;
    }
    if (!editingId && !password) {
      toast("Ingresa una contraseña para crear la cuenta.");
      document.getElementById("userPassword").focus();
      return;
    }
    var info = roleInfo(role);
    if (info && info.kind === "ingeniero" && !sib) {
      toast("El Registro SIB es obligatorio para Ingeniero Clínico.");
      document.getElementById("userSib").focus();
      return;
    }
    var prior = editingId ? users.find(function (user) { return user.id_usuario === editingId; }) : null;
    var nextUser = Object.assign({}, prior || {}, {
      id_usuario: prior ? prior.id_usuario : uuid(),
      nombre_completo: name,
      correo: email,
      rol: role,
      estado: prior ? prior.estado : "Activo",
      fecha_creacion: prior ? prior.fecha_creacion : now().slice(0, 10),
      ultima_conexion: prior ? prior.ultima_conexion : "",
      registro_sib: sib,
      formacion_academica: document.getElementById("userEducation").value.trim(),
      experiencia_anios: Number(document.getElementById("userExperience").value),
      cargo_ugem: document.getElementById("userCargo").value.trim(),
      servicios_asignados: document.getElementById("userServices").value.trim(),
      funciones_normativas: prior && Array.isArray(prior.funciones_normativas) && prior.funciones_normativas.length
        ? prior.funciones_normativas
        : roleFunctions(role),
      perfil_cmms: info ? info.profile : ""
    });
    if (password) nextUser.password = password;
    var nextUsers = users.slice();
    var index = editingId ? nextUsers.findIndex(function (user) { return user.id_usuario === editingId; }) : -1;
    if (index >= 0) nextUsers[index] = nextUser;
    else nextUsers.push(nextUser);
    if (!persist(nextUsers)) return;
    var action = prior ? "update" : "create";
    log(action, (prior ? "Usuario actualizado: " : "Usuario creado: ") + name,
      "Perfil: " + role + "; cargo UGEM: " + nextUser.cargo_ugem + ".", prior ? "edit" : "person_add");
    closeUser();
    renderTable();
    toast(prior ? "Personal actualizado." : "Personal registrado.");
  }
  function confirmDeactivate() {
    var user = users.find(function (item) { return item.id_usuario === pendingDeactivateId; });
    if (!user || user.estado !== "Activo") {
      closeOverlay("deactivateOverlay");
      pendingDeactivateId = null;
      return;
    }
    var nextUsers = users.map(function (item) {
      return item.id_usuario === pendingDeactivateId ? Object.assign({}, item, { estado: "Inactivo" }) : item;
    });
    if (!persist(nextUsers)) return;
    log("update", "Usuario desactivado: " + user.nombre_completo,
      "Baja lógica; estado Inactivo. Se conserva la trazabilidad en Bitácora, Órdenes de Servicio y Hoja de Vida.", "person_off");
    pendingDeactivateId = null;
    closeOverlay("deactivateOverlay");
    renderTable();
    toast("Usuario desactivado con baja lógica.");
  }
  function importUsers(file) {
    if (!file || typeof XLSX === "undefined") {
      if (file) toast("No se encontró el motor de Excel.");
      return;
    }
    var isCsv = /\.csv$/i.test(file.name || "");
    var reader = new FileReader();
    reader.onload = function (event) {
      try {
        var wb = XLSX.read(event.target.result, { type: isCsv ? "string" : "array", codepage: 65001 });
        var ws = wb.Sheets[wb.SheetNames[0]];
        var rows = XLSX.utils.sheet_to_json(ws, { defval: "" });
        var count = 0;
        var nextUsers = users.slice();
        rows.forEach(function (row) {
          var norm = {};
          Object.keys(row).forEach(function (k) {
            var key = k.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
            norm[key] = String(row[k] == null ? "" : row[k]).trim();
          });
          if (!norm.nombre_completo || !norm.correo) return;
          var idx = nextUsers.findIndex(function (u) { return u.correo.toLowerCase() === norm.correo.toLowerCase(); });
          var prior = idx >= 0 ? nextUsers[idx] : null;
          var record = normalizeUser(Object.assign({}, prior || {}, norm, {
            id_usuario: (prior && prior.id_usuario) || norm.id_usuario || uuid(),
            experiencia_anios: norm.experiencia_anios === "" ? (prior ? prior.experiencia_anios : 0) : Number(norm.experiencia_anios)
          }));
          if (idx >= 0) nextUsers[idx] = record;
          else nextUsers.push(record);
          count++;
        });
        if (!count) { toast("No se encontraron registros válidos para importar."); return; }
        if (!persist(nextUsers)) return;
        renderTable();
        log("import", "Usuarios importados", count + " perfiles procesados desde " + file.name + ".", "upload");
        toast(count + " usuarios importados.");
      } catch (e) {
        toast("No se pudo importar el archivo.");
      }
    };
    if (isCsv) reader.readAsText(file, "UTF-8");
    else reader.readAsArrayBuffer(file);
  }
  function handleUserAction(event) {
    var button = event.target.closest("[data-user-action]");
    if (!button) return;
    var id = button.getAttribute("data-id");
    var action = button.getAttribute("data-user-action");
    if (action === "view") openDrawer(id);
    else if (action === "edit" && canPersist) openUser(id);
    else if (action === "deactivate" && canPersist) openDeactivate(id);
  }
  function exportMof() {
    var fields = DICTIONARY.map(function (row) { return row[0]; });
    var quote = function (value) { return '"' + String(value == null ? "" : value).replace(/"/g, '""') + '"'; };
    var rows = [fields.map(quote).join(";")].concat(staffUsers().map(function (user) {
      return fields.map(function (field) {
        return quote(field === "fecha_creacion" || field === "ultima_conexion" ? dateLabel(user[field]) : user[field]);
      }).join(";");
    }));
    try {
      var blob = new Blob(["\uFEFF" + rows.join("\r\n")], { type: "text/csv;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var link = document.createElement("a");
      link.href = url;
      link.download = "Personal_UGEM_MOF.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      log("export", "Padrón MOF exportado", staffUsers().length + " perfiles UGEM en Personal_UGEM_MOF.csv.", "download");
      toast("Padrón MOF exportado.");
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    } catch (error) {
      toast("No se pudo exportar el padrón MOF.");
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (typeof window.initHistory === "function") window.initHistory();
    loadUsers();
    renderTechnicalSheet();
    renderDictionary();
    renderTable();
    document.getElementById("newUserBtn").disabled = !canPersist;

    document.getElementById("search-users").addEventListener("input", applyFilters);
    document.getElementById("userStateFilter").addEventListener("change", applyFilters);
    document.querySelectorAll("[data-user-filter]").forEach(function (button) {
      button.addEventListener("click", function () { setRoleFilter(button.getAttribute("data-user-filter")); });
    });
    document.getElementById("dictFilters").addEventListener("click", function (event) {
      var button = event.target.closest("[data-dict-filter]");
      if (!button) return;
      activeDictionaryFilter = button.getAttribute("data-dict-filter");
      applyDictionaryFilter();
    });
    document.getElementById("newUserBtn").addEventListener("click", function () { if (canPersist) openUser(null); });
    document.getElementById("exportMofBtn").addEventListener("click", exportMof);
    var importUsersBtn = document.getElementById("importUsersBtn");
    var importUsersFile = document.getElementById("importUsersFile");
    if (importUsersBtn && importUsersFile) {
      importUsersBtn.addEventListener("click", function () { importUsersFile.click(); });
      importUsersFile.addEventListener("change", function (event) { importUsers(event.target.files[0]); event.target.value = ""; });
    }
    var clearUserFilters = document.getElementById("clearUserFilters");
    if (clearUserFilters) {
      clearUserFilters.addEventListener("click", function () {
        document.getElementById("search-users").value = "";
        document.getElementById("userStateFilter").value = "";
        setRoleFilter("all");
      });
    }
    document.querySelectorAll("[data-user-view]").forEach(function (button) {
      button.addEventListener("click", function () {
        userViewMode = button.getAttribute("data-user-view");
        document.querySelectorAll("[data-user-view]").forEach(function (b) {
          var active = b === button;
          b.classList.toggle("active", active);
          b.setAttribute("aria-pressed", active ? "true" : "false");
        });
        renderTable();
      });
    });
    document.getElementById("userRole").addEventListener("change", updateSibRequirement);
    document.getElementById("userForm").addEventListener("submit", saveUser);
    document.getElementById("userCancel").addEventListener("click", closeUser);
    document.getElementById("userClose").addEventListener("click", closeUser);
    document.getElementById("users-tbody").addEventListener("click", handleUserAction);
    var usersCardGrid = document.getElementById("usersCardGrid");
    if (usersCardGrid) usersCardGrid.addEventListener("click", handleUserAction);
    document.getElementById("userDrawerClose").addEventListener("click", function () { closeOverlay("userDrawerOverlay"); });
    document.querySelectorAll("[data-close-drawer]").forEach(function (button) {
      button.addEventListener("click", function () { closeOverlay("userDrawerOverlay"); });
    });
    document.getElementById("userDrawerOverlay").addEventListener("click", function (event) {
      if (event.target === this) closeOverlay("userDrawerOverlay");
    });
    document.getElementById("deactivateCancel").addEventListener("click", function () {
      pendingDeactivateId = null;
      closeOverlay("deactivateOverlay");
    });
    document.getElementById("deactivateClose").addEventListener("click", function () {
      pendingDeactivateId = null;
      closeOverlay("deactivateOverlay");
    });
    document.getElementById("deactivateConfirm").addEventListener("click", confirmDeactivate);
    document.getElementById("userOverlay").addEventListener("click", function (event) {
      if (event.target === this) closeUser();
    });
    document.getElementById("deactivateOverlay").addEventListener("click", function (event) {
      if (event.target === this) {
        pendingDeactivateId = null;
        closeOverlay("deactivateOverlay");
      }
    });
    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape") return;
      if (document.getElementById("userOverlay").classList.contains("open")) closeUser();
      else if (document.getElementById("deactivateOverlay").classList.contains("open")) {
        pendingDeactivateId = null;
        closeOverlay("deactivateOverlay");
      } else if (document.getElementById("userDrawerOverlay").classList.contains("open")) closeOverlay("userDrawerOverlay");
    });
  });

  window.CMMS_USUARIOS = {
    getUsers: function () { return users.map(function (user) { return Object.assign({}, user); }); },
    reload: function () { loadUsers(); renderTable(); }
  };
})();
