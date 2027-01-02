(function () {
  "use strict";

  var OT_KEY="cmms_biomedico_ots_v1";
  var SEQ_KEY="cmms_biomedico_ot_sequence_v1";
  var DOC_KEY="cmms_biomedico_documentos_ordenes_v1";
  var MOV_KEY="cmms_biomedico_repuestos_movimientos_v1";
  var HIST_KEY="cmms_biomedico_historial_v1";
  var activeStates=["Abierta","En_diagnostico","En_ejecucion","Por_validar"];
  var nextStates={"Abierta":"En_diagnostico","En_diagnostico":"En_ejecucion","En_ejecucion":"Por_validar","Por_validar":"Cerrada"};
  var orders=[],equipments=[],users=[],contracts=[],suppliers=[],repuestos=[],tools=[],documents=[];
  var editingId=null,viewMode="tabla",chip="todas",draftSpares={},draftTools=[];

  function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
  function uuid(){return window.crypto&&crypto.randomUUID?crypto.randomUUID(): "OT-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,8);}
  function isoNow(){var d=new Date(),p=function(n){return String(n).padStart(2,"0");};return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+"T"+p(d.getHours())+":"+p(d.getMinutes())+":"+p(d.getSeconds());}
  function loadArray(k){try{var v=JSON.parse(localStorage.getItem(k)||"[]");return Array.isArray(v)?v:[]}catch(e){return[];}}
  function fmtDate(v){var m=String(v||"").match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/);return m?m[3]+"/"+m[2]+"/"+m[1]+(m[4]?" "+m[4]+":"+m[5]+"":""): "—";}
  function toast(v){var el=document.getElementById("toast");if(!el)return;el.innerHTML='<span class="material-symbols-rounded">check_circle</span><span>'+esc(v)+"</span>";el.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(function(){el.classList.remove("show");},3200);}
  function logAction(type,title,detail,icon){try{var list=loadArray(HIST_KEY);list.unshift({id:uuid(),type:type,title:title,detail:detail||"",icon:icon||"assignment",module:"Órdenes",at:isoNow()});localStorage.setItem(HIST_KEY,JSON.stringify(list.slice(0,400)));}catch(e){}}

  function normalize(o){
    var stamp=isoNow();
    o.id_orden=o.id_orden||o.id||uuid();
    o.numero_orden=o.numero_orden||o.codigo_interno_ot||o.id_orden;
    o.codigo_interno=o.codigo_interno||o.equipo_codigo||o.codigo_equipo||"";
    o.nombre_equipo=o.nombre_equipo||o.equipo_nombre||equipmentName(o.codigo_interno);
    o.tipo=o.tipo||"Correctivo";
    o.prioridad=o.prioridad||"Media";
    o.estado=o.estado||"Abierta";
    o.descripcion=o.descripcion||o.falla||"";
    o.falla=o.falla||o.descripcion||"";
    o.diagnostico=o.diagnostico||"";
    o.trabajo_realizado=o.trabajo_realizado||"";
    o.tecnico_responsable=o.tecnico_responsable||userName(o.tecnico_id);
    o.tecnico_id=o.tecnico_id||"";
    o.solicitante_id=o.solicitante_id||"";
    o.id_contrato=o.id_contrato||"";
    o.id_proveedor=o.id_proveedor||"";
    o.repuestos_consumidos=Array.isArray(o.repuestos_consumidos)?o.repuestos_consumidos:[];
    o.herramientas_ids=Array.isArray(o.herramientas_ids)?o.herramientas_ids:[];
    o.tiempo_fuera_servicio_min=Number(o.tiempo_fuera_servicio_min||0);
    o.fecha_inicio=o.fecha_inicio||o.creado_en||stamp;
    o.fecha_cierre=o.fecha_cierre||"";
    o.observaciones=o.observaciones||"";
    o.creado_en=o.creado_en||stamp;o.actualizado_en=o.actualizado_en||stamp;o.creado_por=o.creado_por||"00000000-0000-4000-8000-000000000001";
    return o;
  }

  function load(){
    equipments=loadArray("cmms_biomedico_equipos_v1");
    if(!equipments.length&&typeof seedData==="function"){
      equipments=seedData();
      if(equipments.length){
        try{localStorage.setItem("cmms_biomedico_equipos_v1",JSON.stringify(equipments));}catch(e){}
      }
    }
    users=loadArray("cmms_biomedico_usuarios_v1");
    contracts=loadArray("cmms_biomedico_contratos_v1");
    suppliers=loadArray("cmms_biomedico_proveedores_v1");
    repuestos=loadArray("cmms_biomedico_repuestos_v1");
    tools=loadArray("cmms_biomedico_herramientas_v1");
    documents=loadArray(DOC_KEY);
    orders=loadArray(OT_KEY).map(normalize);
    save(false);
  }
  function save(sync){try{localStorage.setItem(OT_KEY,JSON.stringify(orders));localStorage.setItem(DOC_KEY,JSON.stringify(documents));return true;}catch(e){toast("No se pudo guardar la información");return false;}}

  function equipmentName(id){var e=equipments.find(function(x){return x.id_equipo===id||x.codigo_interno===id;});return e?e.nombre_equipo||"Equipo":"—";}
  function equipmentCode(id){var e=equipments.find(function(x){return x.id_equipo===id||x.codigo_interno===id;});return e?e.codigo_interno||id:String(id||"");}
  function equipmentService(id){var e=equipments.find(function(x){return x.id_equipo===id||x.codigo_interno===id;});return e?e.area_servicio||e.servicio||e.ubicacion||"Sin servicio":"Sin servicio";}
  function userName(id){var u=users.find(function(x){return x.id_usuario===id;});return u?u.nombre_completo||"":"Sin asignar";}
  function supplierName(id){var s=suppliers.find(function(x){return x.id_proveedor===id;});return s?s.nombre_comercial||s.razon_social:"";}
  function contractName(id){var c=contracts.find(function(x){return(x.id_contrato||x.numero_contrato)===id;});return c?c.numero_contrato||c.id_contrato:"";}
  function nextNumber(){
    var year=new Date().getFullYear(),saved=0;
    try{var seq=JSON.parse(localStorage.getItem(SEQ_KEY)||"{}");if(seq.year===year)saved=Number(seq.sequence||0);}catch(e){}
    var n=saved+1;
    return "OT-"+year+"-"+String(n).padStart(3,"0");
  }
  function reserveNumber(){
    var year=new Date().getFullYear(),n=1;
    try{var seq=JSON.parse(localStorage.getItem(SEQ_KEY)||"{}");n=(seq.year===year?Number(seq.sequence||0):0)+1;}catch(e){}
    localStorage.setItem(SEQ_KEY,JSON.stringify({year:year,sequence:n}));
    return "OT-"+year+"-"+String(n).padStart(3,"0");
  }

  function filtered(){
    var q=(document.getElementById("otSearch").value||"").trim().toLowerCase(),state=document.getElementById("otStateFilter").value,priority=document.getElementById("otPriorityFilter").value;
    return orders.filter(function(o){
      if(o.estado==="Cerrada"||o.estado==="Cancelada")return false;
      if(q&&[o.numero_orden,o.codigo_interno,o.nombre_equipo,o.tecnico_responsable,o.falla,o.descripcion].join(" ").toLowerCase().indexOf(q)<0)return false;
      if(state&&o.estado!==state)return false;
      if(priority&&o.prioridad!==priority)return false;
      if(chip==="urgentes"&&o.prioridad!=="Urgente")return false;
      if(chip==="correctivo"&&o.tipo!=="Correctivo")return false;
      if(chip==="preventivo"&&o.tipo!=="Preventivo")return false;
      if(chip==="por-validar"&&o.estado!=="Por_validar")return false;
      return true;
    });
  }

  function responseHours(o){var start=new Date(o.fecha_inicio||o.creado_en||0),now=o.fecha_cierre?new Date(o.fecha_cierre):new Date();if(isNaN(start)||isNaN(now))return 0;return Math.max(0,(now-start)/3600000);}
  function renderStats(){
    var active=orders.filter(function(o){return o.estado!=="Cerrada"&&o.estado!=="Cancelada";});
    var urg=active.filter(function(o){return o.prioridad==="Urgente";}).length,prev=active.filter(function(o){return o.tipo==="Preventivo";}).length,corr=active.filter(function(o){return o.tipo==="Correctivo";}).length;
    var waiting=active.filter(function(o){return o.estado==="Abierta"||o.estado==="En_diagnostico"||o.prioridad==="Urgente";}).length;
    var now=new Date(),month=now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0");
    var closed=orders.filter(function(o){return o.estado==="Cerrada"&&String(o.fecha_cierre||"").slice(0,7)===month;});
    var avg=active.length?active.reduce(function(n,o){return n+responseHours(o);},0)/active.length:0;
    var pct=closed.length?Math.round(closed.filter(function(o){return responseHours(o)<=4}).length*100/closed.length):0;
    document.getElementById("otStats").innerHTML=[
      ['Órdenes Abiertas',active.length,urg+" urgentes · "+prev+" preventivas · "+corr+" correctivas","pending_actions"],
      ['Tiempo Medio Respuesta',avg.toFixed(1)+" h","Meta institucional ≤ 4.0 h","schedule"],
      ['En Espera / Urgentes',waiting,"Abiertas, diagnóstico o urgentes","priority_high"],
      ['Cerradas este Mes',closed.length,pct+"% resueltas dentro de plazo","task_alt"]
    ].map(function(v){return '<article class="stat"><span class="stat-top"><span>'+v[0]+'</span><span class="stat-icon"><span class="ic material-symbols-rounded">'+v[3]+'</span></span></span><span class="stat-value">'+v[1]+"</span><span class=\"stat-sub\">"+esc(v[2])+"</span></article>";}).join("");
  }

  function badge(text,type){return '<span class="badge '+type+'"><i></i>'+esc(text)+"</span>";}
  function priorityBadge(p){return badge(p,p==="Urgente"?"b-danger":p==="Alta"?"b-warn":p==="Media"?"b-blue":"b-gray");}
  function stateBadge(s){return badge(String(s).replace(/_/g," "),s==="Cerrada"?"b-ok":s==="Cancelada"?"b-gray":s==="Por_validar"?"b-warn":"b-blue");}

  function actionStack(o){
    var id=esc(o.id_orden),count=otDocuments(o.id_orden).length,context=o.estado==="Por_validar"?
      '<button class="icon-btn" type="button" data-ot-advance="'+id+'" title="Cerrar OT" aria-label="Cerrar OT"><span class="ic material-symbols-rounded">check_circle</span></button>':
      '<button class="icon-btn" type="button" data-ot-advance="'+id+'" title="Avanzar estado" aria-label="Avanzar estado"><span class="ic material-symbols-rounded">play_arrow</span></button>';
    return '<div class="row-actions-stack"><div class="action-line"><button class="icon-btn doc-action" type="button" data-ot-docs="'+id+'" title="Documentos: '+count+'" aria-label="Documentos: '+count+'"><span class="ic material-symbols-rounded">attach_file</span>'+ (count?'<span class="doc-badge">'+count+"</span>":"")+'</button>'+context+'</div><div class="action-line"><button class="icon-btn" type="button" data-ot-view="'+id+'" title="Ver detalle" aria-label="Ver detalle"><span class="ic material-symbols-rounded">visibility</span></button><button class="icon-btn" type="button" data-ot-edit="'+id+'" title="Editar" aria-label="Editar"><span class="ic material-symbols-rounded">edit</span></button><button class="icon-btn danger" type="button" data-ot-delete="'+id+'" title="Eliminar" aria-label="Eliminar"><span class="ic material-symbols-rounded">delete</span></button></div></div>';
  }

  function render(){
    renderStats();renderActive();renderKanban();renderHistory();renderDictionary();
  }
  function renderActive(){
    var rows=filtered();
    document.getElementById("otTableCard").hidden=viewMode==="tarjetas";
    document.getElementById("otCardGrid").hidden=viewMode==="tabla";
    document.getElementById("otTableBody").innerHTML=rows.length?rows.map(function(o){
      return '<tr><td><b class="mono">'+esc(o.numero_orden)+"</b></td><td><div class=\"eq-name\">"+esc(o.nombre_equipo||equipmentName(o.codigo_interno))+'</div><div class="eq-sub">'+esc(equipmentService(o.codigo_interno))+"</div></td><td>"+esc(o.tipo)+"</td><td>"+priorityBadge(o.prioridad)+"</td><td>"+esc(o.tecnico_responsable||userName(o.tecnico_id))+"</td><td>"+stateBadge(o.estado)+"</td><td class=\"td-actions\">"+actionStack(o)+"</td></tr>";
    }).join(""):'<tr><td colspan="7"><div class="empty"><span class="ic material-symbols-rounded">assignment</span><h3>No hay órdenes activas</h3></div></td></tr>';
    document.getElementById("otCardGrid").innerHTML=rows.length?rows.map(function(o){
      return '<article class="rep-card"><div class="rep-card-head"><div><span class="rep-card-pn">'+esc(o.numero_orden)+"</span><h3>"+esc(o.nombre_equipo||equipmentName(o.codigo_interno))+"</h3></div>"+priorityBadge(o.prioridad)+"</div>"+
        '<div class="contract-card-metrics"><div><span>Tipo</span><b>'+esc(o.tipo)+"</b></div><div><span>Responsable</span><b>"+esc(o.tecnico_responsable||"Sin asignar")+"</b></div><div><span>Estado</span><b>"+esc(String(o.estado).replace(/_/g," "))+"</b></div></div>"+
        '<div class="eq-sub">'+esc(o.falla||o.descripcion||"Sin descripción")+'</div><div class="rep-card-actions">'+actionStack(o)+"</div></article>";
    }).join(""):'<div class="empty"><span class="ic material-symbols-rounded">assignment</span><h3>No hay órdenes activas</h3></div>';
  }

  function renderKanban(){
    var labels={"Abierta":"Abierta","En_diagnostico":"En Diagnóstico","En_ejecucion":"En Ejecución","Por_validar":"Por Validar"};
    document.getElementById("otKanban").innerHTML=activeStates.map(function(state){
      var rows=orders.filter(function(o){return o.estado===state;});
      return '<section class="ot-kanban-column"><div class="ot-kanban-head"><h3>'+labels[state]+" </h3><span class=\"badge b-gray\">"+rows.length+"</span></div>"+(rows.length?rows.map(function(o){
        return '<article class="ot-kanban-card"><b class="mono">'+esc(o.numero_orden)+"</b><div>"+esc(o.nombre_equipo||equipmentName(o.codigo_interno))+"</div><div>"+esc(o.tipo)+" · "+esc(o.prioridad)+"</div><div class=\"cell-muted\">"+esc(o.tecnico_responsable||"Sin asignar")+"</div><div class=\"ot-kanban-actions\"><button class=\"icon-btn\" type=\"button\" data-ot-view=\""+esc(o.id_orden)+"\" title=\"Ver detalle\" aria-label=\"Ver detalle\"><span class=\"ic material-symbols-rounded\">visibility</span></button><button class=\"icon-btn\" type=\"button\" data-ot-advance=\""+esc(o.id_orden)+"\" title=\"Mover al siguiente estado\" aria-label=\"Mover al siguiente estado\"><span class=\"ic material-symbols-rounded\">"+(state==="Por_validar"?"check_circle":"arrow_forward")+"</span></button></div></article>";
      }).join(""):'<div class="empty" style="padding:20px 8px"><p>Sin órdenes</p></div>')+'</section>';
    }).join("");
  }
  function renderHistory(){
    var rows=orders.filter(function(o){return o.estado==="Cerrada"||o.estado==="Cancelada";});
    document.getElementById("otHistoryBody").innerHTML=rows.length?rows.map(function(o){
      var hours=Number(o.tiempo_fuera_servicio_min||0)/60;
      return '<tr><td><b class="mono">'+esc(o.numero_orden)+"</b></td><td>"+esc(o.nombre_equipo||equipmentName(o.codigo_interno))+"</td><td>"+esc(o.tipo)+"</td><td>"+esc(o.tecnico_responsable||"Sin asignar")+"</td><td>"+esc(o.tiempo_fuera_servicio_min)+" min / "+hours.toFixed(1)+" h</td><td>"+fmtDate(o.fecha_cierre)+"</td><td>"+stateBadge(o.estado)+"</td><td class=\"td-actions\"><button class=\"icon-btn\" type=\"button\" data-ot-view=\""+esc(o.id_orden)+"\" title=\"Ver detalle\" aria-label=\"Ver detalle\"><span class=\"ic material-symbols-rounded\">visibility</span></button><a class=\"icon-btn\" href=\"Historial.html?equipo="+encodeURIComponent(o.codigo_interno||"")+"\" title=\"Ver Historial Anexo 7\" aria-label=\"Ver Historial Anexo 7\"><span class=\"ic material-symbols-rounded\">history</span></a></td></tr>";
    }).join(""):'<tr><td colspan="8"><div class="empty"><span class="ic material-symbols-rounded">task_alt</span><h3>Sin órdenes cerradas o canceladas</h3></div></td></tr>';
  }
  function renderDictionary(){
    var rows=[
      ["id_orden","UUID","Sí","PK","Identificador único","UUID","Operación"],["numero_orden","VARCHAR","Sí","UNIQUE","Código secuencial anual","OT-AAAA-NNN","Operación"],["codigo_interno","VARCHAR","Sí","FK","Código del equipo asociado","cmms_biomedico_equipos_v1","Operación"],
      ["tipo","ENUM","Sí","","Tipo de intervención","Correctivo · Preventivo · Calibración","Operación"],["prioridad","ENUM","Sí","","Prioridad clínica","Urgente · Alta · Media · Baja","Operación"],["estado","ENUM","Sí","","Estado del flujo","Abierta · En_diagnostico · En_ejecucion · Por_validar · Cerrada · Cancelada","Operación"],
      ["descripcion","TEXT","Sí","","Falla o solicitud","Texto técnico","Operación"],["diagnostico","TEXT","Condicional","","Diagnóstico técnico","Texto","Operación"],["trabajo_realizado","TEXT","Condicional","","Trabajo ejecutado","Obligatorio al cerrar","Operación"],
      ["tecnico_id","UUID","Sí","FK","Técnico responsable","cmms_biomedico_usuarios_v1","Operación"],["solicitante_id","UUID","No","FK","Solicitante","cmms_biomedico_usuarios_v1","Operación"],["id_contrato","UUID","No","FK","Contrato externo","cmms_biomedico_contratos_v1","Operación"],["id_proveedor","UUID","No","FK","Proveedor externo","cmms_biomedico_proveedores_v1","Operación"],
      ["repuestos_consumidos","JSON/ARRAY","No","M:N","Repuestos y cantidades","id_repuesto · cantidad · movimiento_registrado","Operación"],["herramientas_ids","JSON/ARRAY","No","M:N","Herramientas utilizadas","cmms_biomedico_herramientas_v1","Operación"],["tiempo_fuera_servicio_min","INTEGER","Condicional","","Tiempo fuera de servicio","≥ 0","Operación"],["fecha_inicio","TIMESTAMP","Sí","","Inicio de la OT","ISO local","Operación"],["fecha_cierre","TIMESTAMP","Condicional","","Cierre automático","ISO local","Operación"],
      ["creado_en","TIMESTAMP","No","Aud.","Creación automática","ISO local","Operación"],["actualizado_en","TIMESTAMP","No","Aud.","Actualización automática","ISO local","Operación"],["creado_por","UUID","No","Aud.","Actor creador","UUID local","Operación"]
    ];
    var groups=[
      {k:"todos",n:"Todos",rows:rows},
      {k:"identificacion",n:"Identificación y Equipo",rows:rows.filter(function(r){return["id_orden","numero_orden","codigo_interno","tipo","prioridad","estado","descripcion"].indexOf(r[0])>=0;})},
      {k:"ejecucion",n:"Ejecución y Enlaces",rows:rows.filter(function(r){return["diagnostico","trabajo_realizado","tecnico_id","solicitante_id","id_contrato","id_proveedor","repuestos_consumidos","herramientas_ids"].indexOf(r[0])>=0;})},
      {k:"cierre",n:"Cierre y Trazabilidad",rows:rows.filter(function(r){return["tiempo_fuera_servicio_min","fecha_inicio","fecha_cierre"].indexOf(r[0])>=0;})},
      {k:"auditoria",n:"Auditoría",rows:rows.filter(function(r){return["creado_en","actualizado_en","creado_por"].indexOf(r[0])>=0;})}
    ];
    var filter=document.getElementById("otDictGroups").getAttribute("data-filter")||"todos";
    document.getElementById("otDictGroups").innerHTML=groups.map(function(g){return '<button class="gchip '+(filter===g.k?"active":"")+'" type="button" data-ot-dict="'+g.k+'">'+g.n+" <span>"+g.rows.length+"</span></button>";}).join("");
    var selected=groups.find(function(g){return g.k===filter;})||groups[0];
    document.getElementById("otDictionaryBody").innerHTML=selected.rows.map(function(r){return "<tr><td><b>"+esc(r[0])+"</b></td><td>"+esc(r[1])+"</td><td>"+esc(r[2])+"</td><td>"+esc(r[3])+"</td><td>"+esc(r[4])+"</td><td>"+esc(r[5])+"</td><td>"+esc(r[6])+"</td></tr>";}).join("");
  }

  function fillSelects(){
    document.getElementById("otEquipment").innerHTML=equipments.length
      ?'<option value="">Seleccionar equipo</option>'+equipments.map(function(e){return '<option value="'+esc(e.id_equipo||e.codigo_interno)+'">'+esc((e.codigo_interno||"Sin código")+" · "+(e.nombre_equipo||"Equipo"))+"</option>";}).join("")
      :'<option value="">No hay equipos registrados — ve a Equipos</option>';
    document.getElementById("otTechnician").innerHTML='<option value="">Sin asignar</option>'+users.map(function(u){return '<option value="'+esc(u.id_usuario)+'">'+esc(u.nombre_completo||u.id_usuario)+"</option>";}).join("");
    document.getElementById("otRequester").innerHTML='<option value="">Sin solicitante</option>'+users.map(function(u){return '<option value="'+esc(u.id_usuario)+'">'+esc(u.nombre_completo||u.id_usuario)+"</option>";}).join("");
    document.getElementById("otContract").innerHTML='<option value="">Sin contrato</option>'+contracts.map(function(c){return '<option value="'+esc(c.id_contrato||c.numero_contrato)+'">'+esc(c.numero_contrato||c.id_contrato)+"</option>";}).join("");
    document.getElementById("otProvider").innerHTML='<option value="">Sin proveedor</option>'+suppliers.map(function(s){return '<option value="'+esc(s.id_proveedor)+'">'+esc(s.nombre_comercial||s.razon_social||"Proveedor")+"</option>";}).join("");
  }
  function renderSpares(q){
    q=(q||"").toLowerCase().trim();
    var rows=repuestos.filter(function(r){return!q||[r.codigo_interno,r.nombre,r.categoria].join(" ").toLowerCase().indexOf(q)>=0;});
    document.getElementById("otSpareList").innerHTML=rows.length?rows.map(function(r){
      var d=draftSpares[r.id_repuesto];
      return '<label class="ot-resource-row"><input type="checkbox" data-spare-id="'+esc(r.id_repuesto)+'" '+(d?"checked":"")+'> <span><b>'+esc(r.codigo_interno||"Sin código")+"</b><br>"+esc(r.nombre||"Repuesto")+' <small class="cell-muted">· stock '+esc(r.stock_actual||0)+" / mín "+esc(r.stock_minimo||0)+"</small></span>"+(d?'<input type="number" min="1" step="1" value="'+esc(d.cantidad||1)+'" data-spare-qty="'+esc(r.id_repuesto)+'" aria-label="Cantidad">':"<span></span>")+"</label>";
    }).join(""):'<div class="empty" style="padding:12px"><p>No hay repuestos disponibles</p></div>';
  }
  function renderTools(){
    document.getElementById("otToolList").innerHTML=tools.length?tools.map(function(t){
      var id=t.id_herramienta||t.codigo_interno,checked=draftTools.indexOf(id)>=0;
      return '<label class="ot-resource-row"><input type="checkbox" value="'+esc(id)+'" '+(checked?"checked":"")+'> <span><b>'+esc(t.codigo_interno||"Sin código")+'</b> · '+esc(t.nombre_equipo||t.nombre||"Herramienta")+'</span><span class="badge '+(t.estado_calibracion==="Vencida"?"b-danger":t.estado_calibracion==="Por Vencer"?"b-warn":"b-ok")+'">'+esc(t.estado_calibracion||"No Aplica")+"</span></label>";
    }).join(""):'<div class="empty" style="padding:12px"><p>No hay herramientas disponibles</p></div>';
  }
  function openForm(id){
    var o=id?orders.find(function(x){return x.id_orden===id;}):null;
    editingId=o?o.id_orden:null;fillSelects();
    draftSpares={};draftTools=[];
    if(o&&Array.isArray(o.repuestos_consumidos))o.repuestos_consumidos.forEach(function(d){draftSpares[d.id_repuesto||d.codigo]={id_repuesto:d.id_repuesto||d.codigo,codigo:d.codigo||"",nombre:d.nombre||"",cantidad:Number(d.cantidad||1),movimiento_registrado:d.movimiento_registrado===true};});
    if(o&&Array.isArray(o.herramientas_ids))draftTools=o.herramientas_ids.slice();
    var stamp=isoNow();
    document.getElementById("otFormTitle").textContent=o?"Editar Orden":"Nueva Orden";
    document.getElementById("otNumber").value=o?o.numero_orden:nextNumber();
    document.getElementById("otType").value=o?o.tipo:"Correctivo";
    var equipmentValue=o?(equipments.find(function(e){return e.codigo_interno===o.codigo_interno||e.id_equipo===o.codigo_interno})||{}).id_equipo||o.codigo_interno:"";
    document.getElementById("otEquipment").value=equipmentValue;
    document.getElementById("otPriority").value=o?o.prioridad:"Media";
    document.getElementById("otState").value=o?o.estado:"Abierta";
    document.getElementById("otFailure").value=o?o.descripcion||o.falla:"";
    document.getElementById("otTechnician").value=o?o.tecnico_id:"";
    document.getElementById("otRequester").value=o?o.solicitante_id:"";
    document.getElementById("otContract").value=o?o.id_contrato:"";
    document.getElementById("otProvider").value=o?o.id_proveedor:"";
    document.getElementById("otDiagnosis").value=o?o.diagnostico:"";
    document.getElementById("otWork").value=o?o.trabajo_realizado:"";
    document.getElementById("otDownTime").value=o?o.tiempo_fuera_servicio_min:0;
    document.getElementById("otCloseDate").value=o&&o.fecha_cierre?o.fecha_cierre.slice(0,16):"";
    document.getElementById("otObservations").value=o?o.observaciones:"";
    document.getElementById("otCreatedAt").value=o?o.creado_en:stamp;document.getElementById("otUpdatedAt").value=o?o.actualizado_en:stamp;document.getElementById("otCreatedBy").value=o?o.creado_por:"00000000-0000-4000-8000-000000000001";
    renderSpares(document.getElementById("otSpareSearch").value);renderTools();updateVitalBadge();
    document.getElementById("otFormOverlay").classList.add("open");document.getElementById("otFormOverlay").setAttribute("aria-hidden","false");
  }
  function closeForm(){document.getElementById("otFormOverlay").classList.remove("open");document.getElementById("otFormOverlay").setAttribute("aria-hidden","true");editingId=null;}
  function updateVitalBadge(){
    var id=document.getElementById("otEquipment").value,e=equipments.find(function(x){return(x.id_equipo||x.codigo_interno)===id;});
    var vital=e&&(e.soporte_vital===true||e.es_apoyo_vital===true);
    document.getElementById("otVitalBadge").innerHTML=vital?'<span class="badge b-warn"><i></i>Apoyo Vital · Anexo 13</span>':"";
    if(vital&&document.getElementById("otPriority").value==="Media")document.getElementById("otPriority").value="Alta";
  }

  function expiredTools(){
    var rows=[];
    draftTools.forEach(function(id){
      var t=tools.find(function(x){return(x.id_herramienta||x.codigo_interno)===id;});
      if(!t)return;
      var state=t.estado_calibracion;
      if(state==="Vencida") {rows.push({tool:t,days:-1,state:"Vencida"});return;}
      if(state==="Por Vencer") {rows.push({tool:t,days:30,state:"Por Vencer"});return;}
      if(!t.fecha_proxima_calibracion)return;
      var exp=t.fecha_proxima_calibracion,m=/^(\d{4})-(\d{2})-(\d{2})/.exec(exp);
      if(m){var target=new Date(m[1],Number(m[2])-1,m[3]),today=new Date();today.setHours(0,0,0,0);var days=Math.ceil((target-today)/86400000);if(days<0||days<=30)rows.push({tool:t,days:days,state:"Vencida"});}
    });
    return rows;
  }
  function processSpares(o){
    var movements=loadArray(MOV_KEY);
    var low=[];
    for(var checkId in draftSpares){
      var check=draftSpares[checkId],checkRep=repuestos.find(function(x){return x.id_repuesto===checkId||x.codigo_interno===checkId;});
      if(checkRep&&check.movimiento_registrado!==true){
        var checkQty=Number(check.cantidad||0),checkBefore=Number(checkRep.stock_actual||0);
        if(checkQty<1||checkBefore<checkQty)return "Stock insuficiente para "+(checkRep.nombre||checkRep.codigo_interno||checkId)+". Stock actual: "+checkBefore+", solicitado: "+checkQty;
      }
    }
    for(var id in draftSpares){
      var d=draftSpares[id],r=repuestos.find(function(x){return x.id_repuesto===id||x.codigo_interno===id;});
      if(!r||d.movimiento_registrado===true)continue;
      var qty=Number(d.cantidad||0);
      var before=Number(r.stock_actual||0);
      if(qty<1||before<qty)return "Stock insuficiente para "+(r.nombre||r.codigo_interno||id)+". Stock actual: "+before+", solicitado: "+qty;
      var after=before-qty;
      r.stock_actual=after;
      movements.unshift({id_movimiento:uuid(),tipo_movimiento:"Salida",id_orden_trabajo:o.id_orden,numero_orden:o.numero_orden,id_equipo:o.codigo_interno,cantidad:qty,stock_anterior:before,stock_posterior:after,fecha_movimiento:isoNow()});
      d.movimiento_registrado=true;d.id_repuesto=r.id_repuesto||id;d.codigo=r.codigo_interno||id;d.nombre=r.nombre||d.nombre;
      if(after<(Number(r.stock_minimo)||0))low.push(r);
    }
    try{localStorage.setItem(MOV_KEY,JSON.stringify(movements));localStorage.setItem("cmms_biomedico_repuestos_v1",JSON.stringify(repuestos));}catch(e){return "No se pudo registrar el movimiento de repuestos";}
    low.forEach(function(r){toast("Alerta de stock mínimo: "+(r.nombre||r.codigo_interno)+" quedó en "+r.stock_actual);logAction("update","Stock mínimo de repuesto","El consumo en "+o.numero_orden+" dejó "+(r.nombre||r.codigo_interno)+" con stock "+r.stock_actual,"warning");});
    return "";
  }
  function saveForm(){
    var equipment=document.getElementById("otEquipment").value.trim(),failure=document.getElementById("otFailure").value.trim();
    if(!equipment){toast("Seleccione un equipo antes de guardar la orden");return;}
    if(!failure){toast("Ingrese la descripción o falla antes de guardar la orden");return;}
    var state=document.getElementById("otState").value,work=document.getElementById("otWork").value.trim(),down=Number(document.getElementById("otDownTime").value);
    if(state==="Cerrada"&&(!work||down<0)){toast("Al cerrar, complete trabajo realizado y tiempo fuera de servicio");return;}
    var expired=expiredTools();
    if(expired.length){
      var names=expired.map(function(x){var d=x.days<0?"vencida hace "+Math.abs(x.days)+" días":"por vencer";return (x.tool.codigo_interno||"Herramienta")+" "+(x.tool.nombre_equipo||x.tool.nombre||"")+" ("+d+")";}).join(", ");
      if(!window.confirm("Las siguientes herramientas tienen calibración vencida o próxima: "+names+". ¿Desea continuar de todas formas? Esta acción quedará registrada en la bitácora."))return;
      logAction("update","Herramientas con calibración no vigente","OT "+document.getElementById("otNumber").value+": "+names,"warning");
    }
    var o=editingId?orders.find(function(x){return x.id_orden===editingId;}):null;
    if(!o){o={id_orden:uuid(),numero_orden:reserveNumber(),creado_en:isoNow(),creado_por:"00000000-0000-4000-8000-000000000001"};orders.push(o);}else{o.numero_orden=document.getElementById("otNumber").value;}
    o.tipo=document.getElementById("otType").value;o.codigo_interno=equipmentCode(document.getElementById("otEquipment").value);o.nombre_equipo=equipmentName(document.getElementById("otEquipment").value);o.prioridad=document.getElementById("otPriority").value;o.estado=state;o.descripcion=document.getElementById("otFailure").value.trim();o.falla=o.descripcion;o.tecnico_id=document.getElementById("otTechnician").value;o.tecnico_responsable=userName(o.tecnico_id);o.solicitante_id=document.getElementById("otRequester").value;o.id_contrato=document.getElementById("otContract").value;o.id_proveedor=document.getElementById("otProvider").value;o.diagnostico=document.getElementById("otDiagnosis").value.trim();o.trabajo_realizado=work;o.repuestos_consumidos=Object.keys(draftSpares).map(function(k){return draftSpares[k];});o.herramientas_ids=draftTools.slice();o.tiempo_fuera_servicio_min=Math.max(0,Number(document.getElementById("otDownTime").value)||0);o.observaciones=document.getElementById("otObservations").value.trim();o.actualizado_en=isoNow();
    if(state==="Cerrada"){o.fecha_cierre=isoNow();}else if(state==="Cancelada"&&!o.fecha_cierre){o.fecha_cierre=isoNow();}
    var spareError=processSpares(o);if(spareError){toast(spareError);return;}
    save();closeForm();render();toast(state==="Cerrada"?"Orden cerrada":"Orden guardada");
  }

  function otDocuments(id){return documents.filter(function(d){return d.orden_id===id;});}
  function openDocuments(id){
    var o=orders.find(function(x){return x.id_orden===id;});if(!o||!window.GestorDocumentos)return;
    window.GestorDocumentos.open({
      eyebrow:"Documentos de la OT",title:o.numero_orden,subtitle:o.nombre_equipo||equipmentName(o.codigo_interno),folder:"uploads/ORDENES/"+o.numero_orden,
      documents:function(){return otDocuments(id);},id:"id_documento",name:"name",type:"type",size:"size",date:function(d){return fmtDate(d.uploaded_at);},path:"ruta_relativa",
      accept:".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg",multiple:true,maxBytes:1.2*1024*1024,
      onError:toast,
      onUpload:function(files){
        Array.prototype.forEach.call(files,function(file){var reader=new FileReader();reader.onload=function(ev){
          var route=window.CMMSRutas?window.CMMSRutas.buildDocPath("orden",{codigo_interno:o.numero_orden,nombre:o.nombre_equipo,creado_en:o.creado_en},"Documento",file.name,otDocuments(id).map(function(d){return d.ruta_relativa||"";})):null;
          documents.unshift({id_documento:uuid(),orden_id:id,name:file.name,file_name:file.name,type:file.type||"Documento",size:file.size,uploaded_at:isoNow(),url:ev.target.result,ruta_relativa:route?route.relativePath:"",subcarpeta:route?route.subfolder:"DOC"});
          save();render();if(window.GestorDocumentos)window.GestorDocumentos.refresh();toast("Documento adjuntado");
        };reader.readAsDataURL(file);});
      },
      onView:function(d){if(d.url){var w=window.open(d.url,"_blank");if(w)w.opener=null;}else toast("Sin contenido local disponible");},
      onDownload:function(d){if(!d.url)return toast("Sin contenido descargable");var a=document.createElement("a");a.href=d.url;a.download=d.file_name||d.name;document.body.appendChild(a);a.click();a.remove();},
      onDelete:function(d){if(!window.confirm("¿Eliminar "+d.name+"?"))return;documents=documents.filter(function(x){return x.id_documento!==d.id_documento;});save();render();toast("Documento eliminado");}
    });
  }

  function openDetail(id){
    var o=orders.find(function(x){return x.id_orden===id;});if(!o)return;
    document.getElementById("otDetailTitle").textContent=o.numero_orden;document.getElementById("otDetailSub").textContent=(o.nombre_equipo||equipmentName(o.codigo_interno))+" · "+equipmentService(o.codigo_interno);
    var data=[["Equipo",o.nombre_equipo||equipmentName(o.codigo_interno)],["Servicio",equipmentService(o.codigo_interno)],["Tipo",o.tipo],["Prioridad",o.prioridad],["Estado",String(o.estado).replace(/_/g," ")],["Responsable",o.tecnico_responsable||userName(o.tecnico_id)],["Contrato",contractName(o.id_contrato)||"—"],["Proveedor",supplierName(o.id_proveedor)||"—"],["Descripción / falla",o.descripcion||o.falla||"—"],["Diagnóstico",o.diagnostico||"—"],["Trabajo realizado",o.trabajo_realizado||"—"],["Tiempo fuera de servicio",(o.tiempo_fuera_servicio_min||0)+" min"]];
    var html='<div class="detail-group"><h4>Datos principales</h4>'+data.map(function(v){return'<dl class="detail-row"><dt>'+esc(v[0])+"</dt><dd>"+esc(v[1])+"</dd></dl>";}).join("")+"</div>";
    var sp=o.repuestos_consumidos&&o.repuestos_consumidos.length?o.repuestos_consumidos.map(function(r){return esc((r.codigo||r.id_repuesto||"Repuesto")+" · "+(r.nombre||"")+" × "+(r.cantidad||0));}).join("<br>"):"Sin repuestos consumidos";
    var tt=(o.herramientas_ids||[]).map(function(id){var t=tools.find(function(x){return(x.id_herramienta||x.codigo_interno)===id;});return t?(t.codigo_interno+" · "+(t.nombre_equipo||t.nombre||"Herramienta")):id;}).join("<br>");
    html+='<div class="detail-group"><h4>Recursos</h4><dl class="detail-row"><dt>Repuestos</dt><dd>'+sp+"</dd></dl><dl class=\"detail-row\"><dt>Herramientas</dt><dd>"+(tt||"Sin herramientas asignadas")+"</dd></dl></div>";
    html+='<div class="detail-group"><h4>Observaciones</h4><p>'+esc(o.observaciones||"—")+"</p></div>";
    html+='<div class="detail-group"><h4>Auditoría</h4><dl class="detail-row"><dt>Creado en</dt><dd>'+esc(o.creado_en||"—")+'</dd></dl><dl class="detail-row"><dt>Actualizado en</dt><dd>'+esc(o.actualizado_en||"—")+'</dd></dl><dl class="detail-row"><dt>Creado por</dt><dd>'+esc(o.creado_por||"—")+"</dd></dl></div>";
    document.getElementById("otDetailBody").innerHTML=html;
    document.getElementById("otDetailOverlay").classList.add("open");document.getElementById("otDetailOverlay").setAttribute("aria-hidden","false");
  }
  function closeDetail(){document.getElementById("otDetailOverlay").classList.remove("open");document.getElementById("otDetailOverlay").setAttribute("aria-hidden","true");}

  function advance(id){
    var o=orders.find(function(x){return x.id_orden===id;});if(!o)return;
    var next=nextStates[o.estado];if(!next)return;
    if(next==="Cerrada"){openForm(o.id_orden);document.getElementById("otState").value="Cerrada";return;}
    o.estado=next;o.actualizado_en=isoNow();save();render();toast("Orden avanzada a "+String(next).replace(/_/g," "));
  }
  function deleteOrder(id){
    var o=orders.find(function(x){return x.id_orden===id;});if(!o)return;
    var hasLinks=(o.repuestos_consumidos&&o.repuestos_consumidos.length)||(o.herramientas_ids&&o.herramientas_ids.length)||o.estado==="Cerrada";
    if(hasLinks||o.estado==="Por_validar"||o.estado==="En_ejecucion"||o.estado==="En_diagnostico"){
      if(!window.confirm("La OT tiene vínculos o no es borrador. ¿Moverla a Cancelada conservando trazabilidad?"))return;o.estado="Cancelada";o.actualizado_en=isoNow();if(!o.fecha_cierre)o.fecha_cierre=isoNow();save();render();toast("OT cancelada; registro conservado");return;
    }
    if(!window.confirm("¿Eliminar físicamente la OT "+o.numero_orden+"?"))return;
    orders=orders.filter(function(x){return x.id_orden!==id;});documents=documents.filter(function(d){return d.orden_id!==id;});save();render();toast("Orden eliminada");
  }
  function exportCSV(){
    var fields=["id_orden","numero_orden","codigo_interno","nombre_equipo","tipo","prioridad","estado","descripcion","diagnostico","trabajo_realizado","tecnico_id","tecnico_responsable","solicitante_id","id_contrato","id_proveedor","repuestos_consumidos","herramientas_ids","tiempo_fuera_servicio_min","fecha_inicio","fecha_cierre","observaciones","creado_en","actualizado_en","creado_por"];
    var csv=[fields.join(",")].concat(orders.map(function(o){return fields.map(function(f){var v=Array.isArray(o[f])?JSON.stringify(o[f]):o[f]==null?"":o[f];var s=String(v);return/[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;}).join(",");})).join("\n");
    var a=document.createElement("a"),blob=new Blob([csv],{type:"text/csv;charset=utf-8"});a.href=URL.createObjectURL(blob);a.download="Ordenes_CMMS_BioAI_"+new Date().toISOString().slice(0,10)+".csv";document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(a.href);toast("CSV exportado");
  }
  function importFile(file){
    if(!file)return;var reader=new FileReader();reader.onload=function(e){try{
      var rows;
      if(/\.json$/i.test(file.name)){
        rows=JSON.parse(String(e.target.result));
      }else{
        var lines=String(e.target.result).split(/\r?\n/).filter(Boolean);
        var headers=lines.shift().split(",");
        rows=lines.map(function(line){
          var values=line.split(","),row={};
          headers.forEach(function(key,index){row[key]=values[index]?values[index].replace(/^"|"$/g,"").replace(/""/g,'"'): "";});
          return row;
        });
      }
      var count=0;(Array.isArray(rows)?rows:[]).forEach(function(r){if(!r.numero_orden&&!r.id_orden)return;if(r.repuestos_consumidos&&typeof r.repuestos_consumidos==="string")try{r.repuestos_consumidos=JSON.parse(r.repuestos_consumidos);}catch(e){r.repuestos_consumidos=[];}if(r.herramientas_ids&&typeof r.herramientas_ids==="string")try{r.herramientas_ids=JSON.parse(r.herramientas_ids);}catch(e){r.herramientas_ids=[];}var o=normalize(r),idx=orders.findIndex(function(x){return x.id_orden===o.id_orden||x.numero_orden===o.numero_orden;});if(idx>=0)orders[idx]=Object.assign(orders[idx],o);else orders.push(o);count++;});save();render();toast(count+" órdenes importadas");
    }catch(e){toast("No se pudo importar el archivo");}};reader.readAsText(file);
  }

  document.addEventListener("DOMContentLoaded",function(){
    load();render();
    document.querySelectorAll("[data-ot-view]").forEach(function(b){b.addEventListener("click",function(){viewMode=b.getAttribute("data-ot-view");document.querySelectorAll("[data-ot-view]").forEach(function(x){var active=x===b;x.classList.toggle("active",active);x.setAttribute("aria-pressed",active?"true":"false");});renderActive();});});
    document.getElementById("otSearch").addEventListener("input",renderActive);
    document.getElementById("otStateFilter").addEventListener("change",renderActive);document.getElementById("otPriorityFilter").addEventListener("change",renderActive);
    document.getElementById("otChips").addEventListener("click",function(e){var b=e.target.closest("[data-ot-chip]");if(!b)return;chip=b.getAttribute("data-ot-chip");document.querySelectorAll("[data-ot-chip]").forEach(function(x){x.classList.toggle("active",x===b);});renderActive();});
    document.getElementById("clearOtFilters").addEventListener("click",function(){chip="todas";document.getElementById("otSearch").value="";document.getElementById("otStateFilter").value="";document.getElementById("otPriorityFilter").value="";document.querySelectorAll("[data-ot-chip]").forEach(function(x){x.classList.toggle("active",x.getAttribute("data-ot-chip")==="todas");});renderActive();});
    document.getElementById("newOtBtn").addEventListener("click",function(){openForm();});
    document.getElementById("otFormClose").addEventListener("click",closeForm);document.getElementById("otFormCancel").addEventListener("click",closeForm);document.getElementById("otFormOverlay").addEventListener("click",function(e){if(e.target===this)closeForm();});document.getElementById("otFormSave").addEventListener("click",saveForm);
    document.getElementById("otFormGroups").addEventListener("click",function(e){var b=e.target.closest("[data-ot-section]");if(!b)return;document.querySelectorAll("[data-ot-section]").forEach(function(x){x.classList.toggle("active",x===b);});var p=document.querySelector('[data-ot-panel="'+b.getAttribute("data-ot-section")+'"]');if(p)p.scrollIntoView({block:"start",behavior:"smooth"});});
    document.getElementById("otEquipment").addEventListener("change",updateVitalBadge);
    document.getElementById("otSpareSearch").addEventListener("input",function(e){renderSpares(e.target.value);});
    document.getElementById("otSpareList").addEventListener("change",function(e){
      var box=e.target.closest("[data-spare-id]"),qty=e.target.closest("[data-spare-qty]");
      if(box){var id=box.getAttribute("data-spare-id"),r=repuestos.find(function(x){return x.id_repuesto===id||x.codigo_interno===id;});if(box.checked&&!draftSpares[id])draftSpares[id]={id_repuesto:id,codigo:r?r.codigo_interno:"",nombre:r?r.nombre:"",cantidad:1,movimiento_registrado:false};if(!box.checked)delete draftSpares[id];renderSpares(document.getElementById("otSpareSearch").value);}
      if(qty){var qi=qty.getAttribute("data-spare-qty");if(draftSpares[qi])draftSpares[qi].cantidad=Math.max(1,Number(qty.value)||1);}
    });
    document.getElementById("otToolList").addEventListener("change",function(e){var box=e.target.closest('input[type="checkbox"]');if(!box)return;var id=box.value,index=draftTools.indexOf(id);if(box.checked&&index<0)draftTools.push(id);if(!box.checked&&index>=0)draftTools.splice(index,1);});
    document.querySelectorAll("[data-close-ot-detail]").forEach(function(b){b.addEventListener("click",closeDetail);});document.getElementById("otDetailOverlay").addEventListener("click",function(e){if(e.target===this)closeDetail();});
    function handle(e){
      var view=e.target.closest("[data-ot-view]"),edit=e.target.closest("[data-ot-edit]"),docs=e.target.closest("[data-ot-docs]"),advBtn=e.target.closest("[data-ot-advance]"),del=e.target.closest("[data-ot-delete]");
      if(view)return openDetail(view.getAttribute("data-ot-view"));if(edit)return openForm(edit.getAttribute("data-ot-edit"));if(docs)return openDocuments(docs.getAttribute("data-ot-docs"));if(advBtn)return advance(advBtn.getAttribute("data-ot-advance"));if(del)return deleteOrder(del.getAttribute("data-ot-delete"));
    }
    document.getElementById("otTableBody").addEventListener("click",handle);document.getElementById("otCardGrid").addEventListener("click",handle);document.getElementById("otKanban").addEventListener("click",handle);document.getElementById("otHistoryBody").addEventListener("click",handle);
    document.getElementById("otDictGroups").addEventListener("click",function(e){var b=e.target.closest("[data-ot-dict]");if(!b)return;document.getElementById("otDictGroups").setAttribute("data-filter",b.getAttribute("data-ot-dict"));renderDictionary();});
    document.getElementById("exportOtBtn").addEventListener("click",exportCSV);document.getElementById("importOtBtn").addEventListener("click",function(){document.getElementById("otImportFile").click();});document.getElementById("otImportFile").addEventListener("change",function(e){importFile(e.target.files[0]);e.target.value="";});
    var developer=false;["cmms_biomedico_cuenta","cmms_biomedico_rol","cmms_biomedico_modo","cmms_biomedico_role"].forEach(function(k){try{if(/desarrollador|developer/i.test(localStorage.getItem(k)||""))developer=true;}catch(e){}});document.getElementById("otDeveloperPanel").hidden=!developer;
    document.addEventListener("keydown",function(e){if(e.key==="Escape"){if(document.getElementById("otFormOverlay").classList.contains("open"))closeForm();else if(document.getElementById("otDetailOverlay").classList.contains("open"))closeDetail();}});
  });
})();
