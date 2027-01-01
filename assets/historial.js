(function () {
  "use strict";

  var state = { q:"", equipo:"", tipo:"", ocultarEjemplos:false, vista:"tabla", events:[] };

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c];
    });
  }
  function loadArray(key) {
    try { var v = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }
  function fmtDate(value) {
    var m = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/);
    return m ? m[3]+"/"+m[2]+"/"+m[1]+(m[4] ? " "+m[4]+":"+m[5] : "") : String(value || "—");
  }
  function money(value) {
    return "Bs " + Number(value || 0).toLocaleString("es-BO", { minimumFractionDigits:2, maximumFractionDigits:2 });
  }
  function dateOf(item) {
    return item.fecha || item.fecha_evento || item.fecha_cierre || item.fecha_inicio || item.creado_en || item.fecha_emision || "";
  }
  function codeOf(item) {
    return item.codigo_interno || item.equipo_codigo || item.codigo_equipo || item.codigo || "";
  }
  function nameOf(item) {
    return item.nombre_equipo || item.equipo_nombre || item.nombre || "";
  }

  function normalizarOts() {
    return loadArray("cmms_biomedico_ots_v1").map(function (r, i) {
      var tipoRaw = String(r.tipo || r.tipo_evento || "Correctivo").toLowerCase();
      var tipo = /prevent|mantenimiento/.test(tipoRaw) ? "Preventivo" : "Correctivo";
      return {
        id_evento:r.id_orden || r.id || ("ot-real-"+i),
        codigo_interno:codeOf(r),
        nombre_equipo:nameOf(r),
        tipo_evento:tipo,
        subtipo:r.numero_orden || r.subtipo || "OT",
        fecha:dateOf(r),
        descripcion:r.descripcion || r.titulo || r.falla || "Orden de trabajo",
        tecnico_responsable:r.tecnico_responsable || r.responsable || r.tecnico || "Sin asignar",
        repuestos_consumidos:Array.isArray(r.repuestos_consumidos) ? r.repuestos_consumidos : [],
        tiempo_fuera_servicio_min:Number(r.tiempo_fuera_servicio_min || r.tiempo_total_min || 0),
        resultado:r.estado || r.resultado || "Registrado",
        observaciones:r.observaciones || r.cierre_observaciones || "",
        es_ejemplo:false
      };
    });
  }
  function normalizarPreventivos() {
    return loadArray("cmms_biomedico_preventivos_v1").map(function (r, i) {
      return {
        id_evento:r.id_preventivo || r.id || ("pm-real-"+i),
        codigo_interno:codeOf(r),
        nombre_equipo:nameOf(r),
        tipo_evento:"Preventivo",
        subtipo:r.subtipo || r.tipo_mantenimiento || "PM",
        fecha:dateOf(r),
        descripcion:r.descripcion || r.actividad || "Mantenimiento preventivo",
        tecnico_responsable:r.tecnico_responsable || r.responsable || "Sin asignar",
        repuestos_consumidos:Array.isArray(r.repuestos_consumidos) ? r.repuestos_consumidos : [],
        tiempo_fuera_servicio_min:Number(r.tiempo_fuera_servicio_min || r.tiempo_min || 0),
        resultado:r.resultado || r.estado || "Registrado",
        observaciones:r.observaciones || "",
        es_ejemplo:false
      };
    });
  }
  function normalizarCalibraciones() {
    var equipos = loadArray("cmms_biomedico_equipos_v1");
    var equipoIds = {};
    var equipoCodigos = {};
    equipos.forEach(function (equipo) {
      if (equipo.id_equipo != null) equipoIds[String(equipo.id_equipo)] = true;
      ["codigo_interno","equipo_codigo","codigo_equipo","codigo"].forEach(function (key) {
        if (equipo[key]) equipoCodigos[String(equipo[key])] = true;
      });
    });
    return loadArray("cmms_biomedico_calibraciones_v1").filter(function (r) {
      var ambito = String(r.ambito || "").toLowerCase();
      if (ambito && ambito !== "equipo") return false;

      var idEquipo = r.id_equipo != null ? String(r.id_equipo) : "";
      var codigoEquipo = r.codigo_interno || r.equipo_codigo || r.codigo_equipo || "";
      var vinculacionPorAmbito = ambito === "equipo";
      var vinculacionPorId = idEquipo && equipoIds[idEquipo];
      var vinculacionPorCodigo = codigoEquipo && equipoCodigos[String(codigoEquipo)];

      return vinculacionPorAmbito || vinculacionPorId || vinculacionPorCodigo;
    }).map(function (r, i) {
      return {
        id_evento:r.id_calibracion || r.id || ("cal-real-"+i),
        codigo_interno:r.codigo_interno || r.equipo_codigo || r.codigo_equipo || r.codigo || "",
        nombre_equipo:r.nombre_equipo || r.equipo_nombre || "",
        tipo_evento:"Calibración",
        subtipo:r.tipo_calibracion || r.norma_aplicada || "Calibración",
        fecha:r.fecha_emision || r.fecha || r.creado_en || "",
        descripcion:r.descripcion || ("Calibración " + (r.numero_certificado || r.id_calibracion || "")),
        tecnico_responsable:r.nombre_tecnico_responsable || r.tecnico_responsable || "Sin asignar",
        repuestos_consumidos:[],
        tiempo_fuera_servicio_min:Number(r.tiempo_fuera_servicio_min || 0),
        resultado:r.resultado || "Registrado",
        observaciones:r.observaciones || "",
        es_ejemplo:false
      };
    });
  }

  window.obtenerEventosHistorial = function () {
    var reales = normalizarOts().concat(normalizarPreventivos(), normalizarCalibraciones());
    var ejemplos = Array.isArray(window.HISTORIAL_EJEMPLO) ? window.HISTORIAL_EJEMPLO : [];
    return reales.concat(ejemplos).sort(function (a, b) {
      return String(dateOf(b)).localeCompare(String(dateOf(a)));
    });
  };

  function visibleEvents() {
    var q = state.q.trim().toLowerCase();
    return state.events.filter(function (e) {
      if (state.ocultarEjemplos && e.es_ejemplo) return false;
      if (state.equipo && e.codigo_interno !== state.equipo) return false;
      if (state.tipo && e.tipo_evento !== state.tipo) return false;
      if (!q) return true;
      return [e.codigo_interno,e.nombre_equipo,e.tipo_evento,e.subtipo,e.descripcion,e.tecnico_responsable,e.resultado].join(" ").toLowerCase().indexOf(q) >= 0;
    });
  }
  function toast(message) {
    var el = document.getElementById("toast");
    if (!el) return;
    el.innerHTML = '<span class="ic material-symbols-rounded">check_circle</span><span>' + esc(message) + "</span>";
    el.classList.add("show");
    clearTimeout(toast._timer);
    toast._timer = setTimeout(function () { el.classList.remove("show"); }, 2800);
  }
  function exampleBadge(e) {
    return e.es_ejemplo ? '<span class="ic material-symbols-rounded" title="Evento de ejemplo" aria-label="Evento de ejemplo" style="font-size:16px;margin-left:5px">info</span>' : "";
  }
  function renderKpis(events) {
    var preventivos = events.filter(function (e) { return e.tipo_evento === "Preventivo"; }).length;
    var correctivos = events.filter(function (e) { return e.tipo_evento === "Correctivo"; });
    var calibraciones = events.filter(function (e) { return e.tipo_evento === "Calibración"; }).length;
    var mttr = correctivos.length ? Math.round(correctivos.reduce(function (n,e) { return n + Number(e.tiempo_fuera_servicio_min || 0); }, 0) / correctivos.length) : 0;
    document.getElementById("histKpis").innerHTML =
      '<div class="stat"><div class="stat-top"><span>Eventos registrados</span><span class="stat-icon"><span class="ic material-symbols-rounded">history</span></span></div><div class="stat-value">'+events.length+'</div><div class="stat-sub">visibles con filtros activos</div></div>' +
      '<div class="stat"><div class="stat-top"><span>Preventivos</span><span class="stat-icon"><span class="ic material-symbols-rounded">event_repeat</span></span></div><div class="stat-value">'+preventivos+'</div><div class="stat-sub">mantenimientos programados</div></div>' +
      '<div class="stat"><div class="stat-top"><span>Correctivos / MTTR</span><span class="stat-icon"><span class="ic material-symbols-rounded">build</span></span></div><div class="stat-value">'+correctivos.length+' / '+mttr+' min</div><div class="stat-sub">promedio tiempo fuera</div></div>' +
      '<div class="stat"><div class="stat-top"><span>Calibraciones y GE</span><span class="stat-icon"><span class="ic material-symbols-rounded">verified</span></span></div><div class="stat-value">'+calibraciones+'</div><div class="stat-sub">calibración y recalculo</div></div>';
  }
  function openDetail(id) {
    var e = state.events.find(function (item) { return item.id_evento === id; });
    if (!e) return;
    document.getElementById("histDetailHead").innerHTML =
      '<div class="drawer-head-row"><div><div class="eyebrow">'+esc(e.codigo_interno || "Equipo")+'</div><h2 id="histDetailTitle">'+esc(e.nombre_equipo || "Equipo")+'</h2><div class="drawer-sub">'+esc(fmtDate(e.fecha))+' · '+esc(e.tipo_evento)+exampleBadge(e)+'</div></div>' +
      '<button class="icon-btn" type="button" id="histDetailCloseX" aria-label="Cerrar"><span class="ic material-symbols-rounded">close</span></button></div>';
    var reps = Array.isArray(e.repuestos_consumidos) && e.repuestos_consumidos.length
      ? e.repuestos_consumidos.map(function (r) { return '<div class="detail-row"><dt>'+esc(r.nombre || "Repuesto")+'</dt><dd>'+Number(r.cantidad || 0)+' · '+money(r.costo)+'</dd></div>'; }).join("")
      : '<div class="detail-row"><dt>Repuestos</dt><dd>Sin repuestos registrados</dd></div>';
    document.getElementById("histDetailBody").innerHTML =
      '<div class="detail-group"><h4>Evento</h4>' +
        '<div class="detail-row"><dt>Fecha</dt><dd>'+esc(fmtDate(e.fecha))+'</dd></div>' +
        '<div class="detail-row"><dt>Tipo / subtipo</dt><dd>'+esc(e.tipo_evento)+(e.subtipo ? " · "+esc(e.subtipo) : "")+'</dd></div>' +
        '<div class="detail-row"><dt>Descripción</dt><dd>'+esc(e.descripcion || "—")+'</dd></div>' +
        '<div class="detail-row"><dt>Técnico responsable</dt><dd>'+esc(e.tecnico_responsable || "—")+'</dd></div>' +
      '</div>' +
      '<div class="detail-group"><h4>Repuestos consumidos</h4>'+reps+'</div>' +
      '<div class="detail-group"><h4>Cierre</h4>' +
        '<div class="detail-row"><dt>Tiempo fuera de servicio</dt><dd>'+Number(e.tiempo_fuera_servicio_min || 0)+' min</dd></div>' +
        '<div class="detail-row"><dt>Resultado</dt><dd>'+esc(e.resultado || "—")+'</dd></div>' +
        '<div class="detail-row"><dt>Observaciones</dt><dd>'+esc(e.observaciones || "—")+'</dd></div>' +
      '</div>';
    document.getElementById("histDetailCloseX").addEventListener("click", closeDetail);
    var overlay = document.getElementById("histDetailOverlay");
    overlay.classList.add("open");
    overlay.setAttribute("aria-hidden","false");
  }
  function closeDetail() {
    var overlay = document.getElementById("histDetailOverlay");
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden","true");
  }
  function render() {
    var events = visibleEvents();
    renderKpis(events);
    document.getElementById("histCount").textContent = events.length+" eventos";
    var tableCard = document.getElementById("histTableCard");
    var timeline = document.getElementById("histTimeline");
    tableCard.hidden = state.vista !== "tabla";
    timeline.hidden = state.vista !== "timeline";
    document.getElementById("histBody").innerHTML = events.length ? events.map(function (e) {
      return '<tr><td><b class="mono">'+esc(fmtDate(e.fecha))+'</b></td><td><div class="cell-main">'+esc(e.nombre_equipo || "Equipo")+'</div><div class="cell-muted mono">'+esc(e.codigo_interno || "—")+exampleBadge(e)+'</div></td>' +
        '<td><span class="badge b-gray">'+esc(e.tipo_evento)+'</span><div class="cell-muted">'+esc(e.subtipo || "")+'</div></td>' +
        '<td>'+esc(e.descripcion || "—")+'</td><td>'+esc(e.tecnico_responsable || "—")+'</td><td>'+esc(e.resultado || "—")+'</td>' +
        '<td class="td-actions"><div class="row-actions-stack"><div class="action-line"><button class="icon-btn" type="button" data-hist-view-detail="'+esc(e.id_evento)+'" title="Ver detalle" aria-label="Ver detalle"><span class="ic material-symbols-rounded">visibility</span></button></div></div></td></tr>';
    }).join("") : '<tr><td colspan="7"><div class="empty"><h3>Sin eventos</h3><p>No hay registros que coincidan con los filtros.</p></div></td></tr>';
    timeline.innerHTML = events.length ? events.map(function (e) {
      return '<div class="detail-group" style="margin-bottom:10px"><h4>'+esc(fmtDate(e.fecha))+' · '+esc(e.tipo_evento)+exampleBadge(e)+'</h4>' +
        '<div class="detail-row"><dt>'+esc(e.codigo_interno || "Equipo")+'</dt><dd><b>'+esc(e.nombre_equipo || "Equipo")+'</b><br>'+esc(e.descripcion || "—")+'</dd></div>' +
        '<div style="text-align:right"><button class="btn" type="button" data-hist-view-detail="'+esc(e.id_evento)+'"><span class="ic material-symbols-rounded">visibility</span>Ver detalle</button></div></div>';
    }).join("") : '<div class="empty"><h3>Sin eventos</h3></div>';
    renderResumen(events);
  }
  function renderResumen(events) {
    var codes = [];
    events.forEach(function (e) { if (e.codigo_interno && codes.indexOf(e.codigo_interno)<0) codes.push(e.codigo_interno); });
    document.getElementById("histResumenBody").innerHTML = codes.length ? codes.map(function (code) {
      var rows = events.filter(function (e) { return e.codigo_interno === code; }).sort(function (a,b) { return String(dateOf(b)).localeCompare(String(dateOf(a))); });
      var name = rows[0] && rows[0].nombre_equipo ? rows[0].nombre_equipo : "Equipo";
      var countType = function (t) { return rows.filter(function (e) { return e.tipo_evento === t; }).length; };
      var estados = rows.filter(function (e) { return e.tipo_evento === "Estado"; }).length;
      return '<tr><td><b>'+esc(name)+'</b><div class="cell-muted mono">'+esc(code)+'</div></td><td>'+rows.length+'</td><td>'+countType("Preventivo")+'</td><td>'+countType("Correctivo")+'</td><td>'+countType("Calibración")+'</td><td>'+estados+'</td><td>'+esc(fmtDate(rows[0].fecha))+'</td></tr>';
    }).join("") : '<tr><td colspan="7"><div class="empty"><h3>Sin datos por equipo</h3></div></td></tr>';
  }
  function csvValue(v) {
    var s = String(v == null ? "" : v).replace(/"/g,'""');
    return '"'+s+'"';
  }
  function exportData() {
    var events = visibleEvents();
    var rows = events.map(function (e) {
      return {
        id_evento:e.id_evento,codigo_interno:e.codigo_interno,nombre_equipo:e.nombre_equipo,tipo_evento:e.tipo_evento,subtipo:e.subtipo,fecha:e.fecha,
        descripcion:e.descripcion,tecnico_responsable:e.tecnico_responsable,repuestos_consumidos:JSON.stringify(e.repuestos_consumidos||[]),
        tiempo_fuera_servicio_min:e.tiempo_fuera_servicio_min || 0,resultado:e.resultado,observaciones:e.observaciones,es_ejemplo:e.es_ejemplo ? true : false
      };
    });
    if (window.XLSX) {
      var ws = XLSX.utils.json_to_sheet(rows);
      var wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Historial Evento");
      var summary = [
        ["Campo","Tipo","Obligatorio","Clave","Descripción","Valores / regla","Fase"],
        ["id_evento","UUID","Sí","PK","Identificador único","Generado por sistema","MVP"],
        ["codigo_interno","VARCHAR(50)","Sí","FK","Código del equipo","Relaciona con Equipos","MVP"],
        ["nombre_equipo","VARCHAR(150)","Sí","—","Nombre descriptivo","Texto","MVP"],
        ["tipo_evento","ENUM","Sí","—","Tipo de evento","Preventivo|Correctivo|Calibración|Estado","MVP"],
        ["subtipo","VARCHAR(100)","No","—","Subclasificación","Texto libre controlado","MVP"],
        ["fecha","TIMESTAMP","Sí","—","Fecha y hora del evento","ISO 8601","MVP"],
        ["descripcion","TEXT","Sí","—","Descripción clínica/técnica","Texto","MVP"],
        ["tecnico_responsable","VARCHAR(150)","Sí","—","Responsable","Usuario o laboratorio","MVP"],
        ["repuestos_consumidos","JSON","No","—","Repuestos y costos","Lista de objetos","MVP"],
        ["tiempo_fuera_servicio_min","INTEGER","No","—","Tiempo fuera de servicio","Minutos >= 0","MVP"],
        ["resultado","VARCHAR(100)","Sí","—","Resultado","Exitoso|Pendiente|Aprobado|Registrado|Otros","MVP"],
        ["observaciones","TEXT","No","—","Notas de cierre","Texto","MVP"],
        ["es_ejemplo","BOOLEAN","Sí","—","Marca datos de demostración","true|false","MVP"]
      ];
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summary), "Diccionario");
      XLSX.writeFile(wb, "Hoja_de_Vida_Equipos.xlsx");
    } else {
      var keys = ["id_evento","codigo_interno","nombre_equipo","tipo_evento","subtipo","fecha","descripcion","tecnico_responsable","repuestos_consumidos","tiempo_fuera_servicio_min","resultado","observaciones","es_ejemplo"];
      var csv = keys.join(",")+"\n"+rows.map(function(r){ return keys.map(function(k){return csvValue(r[k]);}).join(","); }).join("\n");
      var blob = new Blob([csv], {type:"text/csv;charset=utf-8"});
      var a = document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="Hoja_de_Vida_Equipos.csv"; a.click(); URL.revokeObjectURL(a.href);
    }
    toast("Hoja de Vida exportada");
  }
  function renderDictionary() {
    var fields = [
      ["id_evento","UUID","Sí","PK","Identificador único","Generado por sistema","MVP"],
      ["codigo_interno","VARCHAR(50)","Sí","FK","Código del equipo","Relaciona con Equipos","MVP"],
      ["nombre_equipo","VARCHAR(150)","Sí","—","Nombre descriptivo","Texto","MVP"],
      ["tipo_evento","ENUM","Sí","—","Tipo de evento","Preventivo|Correctivo|Calibración|Estado","MVP"],
      ["subtipo","VARCHAR(100)","No","—","Subclasificación","Texto libre controlado","MVP"],
      ["fecha","TIMESTAMP","Sí","—","Fecha y hora del evento","ISO 8601","MVP"],
      ["descripcion","TEXT","Sí","—","Descripción clínica/técnica","Texto","MVP"],
      ["tecnico_responsable","VARCHAR(150)","Sí","—","Responsable","Usuario o laboratorio","MVP"],
      ["repuestos_consumidos","JSON","No","—","Repuestos y costos","Lista de objetos","MVP"],
      ["tiempo_fuera_servicio_min","INTEGER","No","—","Tiempo fuera de servicio","Minutos >= 0","MVP"],
      ["resultado","VARCHAR(100)","Sí","—","Resultado","Exitoso|Pendiente|Aprobado|Registrado|Otros","MVP"],
      ["observaciones","TEXT","No","—","Notas de cierre","Texto","MVP"],
      ["es_ejemplo","BOOLEAN","Sí","—","Marca datos de demostración","true|false","MVP"]
    ];
    document.getElementById("histDictSummary").innerHTML =
      '<span class="chip"><b>'+fields.length+'</b> campos</span><span class="chip">Categoría: Evento</span><span class="chip">13 campos · 7 columnas estándar</span>';
    document.getElementById("histDictTable").innerHTML =
      '<div class="card"><div class="table-wrap"><table class="data"><thead><tr><th>Campo</th><th>Tipo</th><th>Obligatorio</th><th>Clave</th><th>Descripción</th><th>Valores / regla</th><th>Fase</th></tr></thead><tbody>'+
      fields.map(function(f){return '<tr><td><b class="mono">'+esc(f[0])+'</b></td><td>'+esc(f[1])+'</td><td>'+esc(f[2])+'</td><td>'+esc(f[3])+'</td><td>'+esc(f[4])+'</td><td>'+esc(f[5])+'</td><td>'+esc(f[6])+'</td></tr>';}).join("")+
      '</tbody></table></div></div>';
  }
  function init() {
    state.events = window.obtenerEventosHistorial();
    var codes = [];
    state.events.forEach(function(e){if(e.codigo_interno&&codes.indexOf(e.codigo_interno)<0)codes.push(e.codigo_interno);});
    var select = document.getElementById("histEquipo");
    codes.sort().forEach(function(code){
      var e=state.events.find(function(x){return x.codigo_interno===code;});
      select.add(new Option(code+" · "+(e&&e.nombre_equipo?e.nombre_equipo:""),code));
    });
    try { var params=new URLSearchParams(window.location.search); var equipo=params.get("equipo"); if(equipo){state.equipo=equipo;select.value=equipo;} } catch(e){}
    document.getElementById("histSearch").addEventListener("input",function(e){state.q=e.target.value;render();});
    select.addEventListener("change",function(e){state.equipo=e.target.value;render();});
    document.getElementById("histTipo").addEventListener("change",function(e){state.tipo=e.target.value;render();});
    document.getElementById("histOcultarEjemplos").addEventListener("change",function(e){state.ocultarEjemplos=e.target.checked;render();});
    document.getElementById("histLimpiar").addEventListener("click",function(){
      state={q:"",equipo:"",tipo:"",ocultarEjemplos:false,vista:state.vista,events:state.events};
      document.getElementById("histSearch").value="";
      select.value="";
      document.getElementById("histTipo").value="";
      document.getElementById("histOcultarEjemplos").checked=false;
      render();
    });
    document.querySelectorAll("[data-hist-view]").forEach(function(btn){
      btn.addEventListener("click",function(){
        state.vista=btn.dataset.histView;
        document.querySelectorAll("[data-hist-view]").forEach(function(b){var on=b===btn;b.classList.toggle("active",on);b.setAttribute("aria-pressed",on?"true":"false");});
        render();
      });
    });
    document.addEventListener("click",function(e){
      var view=e.target.closest("[data-hist-view-detail]");
      if(view) openDetail(view.getAttribute("data-hist-view-detail"));
    });
    document.getElementById("histDetailClose").addEventListener("click",closeDetail);
    document.getElementById("histDetailOverlay").addEventListener("click",function(e){if(e.target===e.currentTarget)closeDetail();});
    document.getElementById("histIrEquipos").addEventListener("click",function(){window.location.href="Equipos.html";});
    document.getElementById("histExportar").addEventListener("click",exportData);
    var dev=document.getElementById("histDevPanel");
    if(window.CMMS_SHELL&&window.CMMS_SHELL.isDeveloperRole)dev.hidden=!window.CMMS_SHELL.isDeveloperRole();
    renderDictionary();
    render();
  }

  document.addEventListener("DOMContentLoaded",init);
})();
