(function () {
  "use strict";

  var CT_KEY = "cmms_biomedico_contratos_v1";
  var DOC_KEY = "cmms_biomedico_documentos_contratos_v1";
  var SUP_KEY = "cmms_biomedico_proveedores_v1";
  var EQ_KEY = "cmms_biomedico_equipos_v1";
  var THRESHOLD_KEY = "cmms_biomedico_contratos_umbrales_v1";
  var contracts = [], suppliers = [], equipments = [], documents = [];
  var thresholds = { critical: 30, alert: 60 };
  var viewMode = "tabla", quickChip = "todos", editingId = null;
  var draftSelectedEquipments = [];
  var pickerWorkingSet = [];
  var equipmentPickerChip = "todos";

  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function uuid() { return window.crypto && crypto.randomUUID ? crypto.randomUUID() : "CTR-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8); }
  function now() { var d = new Date(), p = function(n){return String(n).padStart(2,"0");}; return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+"T"+p(d.getHours())+":"+p(d.getMinutes())+":"+p(d.getSeconds()); }
  function fmtDate(v) { var m = String(v || "").match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[3]+"/"+m[2]+"/"+m[1] : "—"; }
  function parseDate(v) { var m = String(v || "").match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(Number(m[1]), Number(m[2])-1, Number(m[3])) : null; }
  function daysRemaining(c) { var end=parseDate(c.fecha_fin); if(!end)return null; var today=new Date(); today.setHours(0,0,0,0); return Math.ceil((end-today)/86400000); }
  function money(v) { return "Bs. " + Number(v || 0).toLocaleString("es-BO", {maximumFractionDigits: 2}); }
  function toast(v) { var el=document.getElementById("toast"); if(!el)return; el.innerHTML='<span class="material-symbols-rounded">check_circle</span><span>'+esc(v)+"</span>"; el.classList.add("show"); setTimeout(function(){el.classList.remove("show");},2800); }
  function loadArray(key) { try { var v=JSON.parse(localStorage.getItem(key)||"[]"); return Array.isArray(v)?v:[]; } catch(e) { return []; } }
  function save() { try { localStorage.setItem(CT_KEY,JSON.stringify(contracts)); localStorage.setItem(DOC_KEY,JSON.stringify(documents)); return true; } catch(e) { toast("No se pudo guardar la información"); return false; } }

  function seedContracts() {
    var stamp=now();
    return [
      {id_contrato:"CTR-2027-001",numero_contrato:"CTR-2027-001",tipo:"Mantenimiento externo",objeto:"Mantenimiento integral de soporte vital",modalidad:"Todo Riesgo",proveedor_id:suppliers[0]&&suppliers[0].id_proveedor,fecha_inicio:"2027-01-01",fecha_fin:"2027-12-31",estado:"Vigente",monto:85000,sla_respuesta_horas:24,sla_uptime_pct:99.5,equipos_ids:equipments.slice(0,2).map(function(e){return e.id_equipo||e.codigo_interno;}),creado_en:stamp,actualizado_en:stamp,creado_por:"00000000-0000-4000-8000-000000000001"},
      {id_contrato:"CTR-2027-002",numero_contrato:"CTR-2027-002",tipo:"Calibración metrológica",objeto:"Calibración preventiva y correctiva",modalidad:"Preventivo + Calibración",proveedor_id:suppliers[1]&&suppliers[1].id_proveedor,fecha_inicio:"2026-10-01",fecha_fin:"2027-03-31",estado:"Vigente",monto:42000,sla_respuesta_horas:48,sla_uptime_pct:98.0,equipos_ids:equipments.slice(2,5).map(function(e){return e.id_equipo||e.codigo_interno;}),creado_en:stamp,actualizado_en:stamp,creado_por:"00000000-0000-4000-8000-000000000001"},
      {id_contrato:"CTR-2026-009",numero_contrato:"CTR-2026-009",tipo:"Servicio técnico",objeto:"Soporte por demanda de imagenología",modalidad:"Por Demanda",proveedor_id:suppliers[2]&&suppliers[2].id_proveedor,fecha_inicio:"2026-01-01",fecha_fin:"2026-12-31",estado:"Finalizado",monto:28000,sla_respuesta_horas:72,sla_uptime_pct:97.5,equipos_ids:equipments.slice(0,1).map(function(e){return e.id_equipo||e.codigo_interno;}),creado_en:stamp,actualizado_en:stamp,creado_por:"00000000-0000-4000-8000-000000000001"}
    ];
  }

  function normalizeContract(c) {
    var stamp=now();
    c.id_contrato=c.id_contrato||c.numero_contrato||uuid();
    c.numero_contrato=c.numero_contrato||c.id_contrato;
    c.tipo=c.tipo||"Mantenimiento externo";
    c.objeto=c.objeto||"Cobertura de servicios biomédicos";
    c.modalidad=c.modalidad||"Preventivo + Calibración";
    c.proveedor_id=c.proveedor_id||"";
    c.fecha_inicio=c.fecha_inicio||"";
    c.fecha_fin=c.fecha_fin||"";
    c.estado=c.estado||"Vigente";
    c.monto=Number(c.monto||0);
    c.sla_respuesta_horas=Number(c.sla_respuesta_horas||24);
    c.sla_uptime_pct=Number(c.sla_uptime_pct||98);
    c.equipos_ids=Array.isArray(c.equipos_ids)?c.equipos_ids:(Array.isArray(c.equipos_cubiertos)?c.equipos_cubiertos:[]);
    c.creado_en=c.creado_en||stamp;
    c.actualizado_en=c.actualizado_en||stamp;
    c.creado_por=c.creado_por||"00000000-0000-4000-8000-000000000001";
    return c;
  }

  function load() {
    suppliers=loadArray(SUP_KEY);
    equipments=loadArray(EQ_KEY);
    var saved=loadArray(CT_KEY);
    contracts=(saved.length?saved:seedContracts()).map(normalizeContract);
    documents=loadArray(DOC_KEY);
    try { var t=JSON.parse(localStorage.getItem(THRESHOLD_KEY)||""); if(t&&Number(t.critical)>0&&Number(t.alert)>Number(t.critical)) thresholds={critical:Number(t.critical),alert:Number(t.alert)}; } catch(e) {}
    save();
  }

  function supplierName(id) { var s=suppliers.find(function(x){return x.id_proveedor===id;}); return s?(s.nombre_comercial||s.razon_social||"Proveedor"): "Proveedor no registrado"; }
  function equipmentName(id) { var e=equipments.find(function(x){return x.id_equipo===id||x.codigo_interno===id;}); return e?((e.codigo_interno||"Sin código")+" · "+(e.nombre_equipo||"Equipo")):String(id||"Equipo"); }
  function contractDocuments(id) { return documents.filter(function(d){return d.contrato_id===id;}); }
  function isVigente(c) { return c.estado==="Vigente"; }
  function isHistory(c) { return c.estado==="Finalizado"||c.estado==="Renovado"||c.estado==="Cancelado"; }

  function vigenciaBadge(c) {
    var d=daysRemaining(c);
    if(d!==null&&d<0)return '<span class="badge b-danger"><i></i>Vencido</span>';
    if(d!==null&&d<=thresholds.critical)return '<span class="badge b-danger"><i></i>Vence en '+d+'d</span>';
    if(d!==null&&d<=thresholds.alert)return '<span class="badge b-warn"><i></i>Vence en '+d+'d</span>';
    return '<span class="badge b-blue"><i></i>Vigente</span>';
  }

  function progress(c) {
    var start=parseDate(c.fecha_inicio),end=parseDate(c.fecha_fin);
    if(!start||!end||end<=start)return 0;
    var nowDate=new Date(); nowDate.setHours(0,0,0,0);
    return Math.max(0,Math.min(100,Math.round((nowDate-start)/(end-start)*100)));
  }

  function renderStats() {
    var vigentes=contracts.filter(isVigente), equipos=vigentes.reduce(function(n,c){return n+(Array.isArray(c.equipos_ids)?c.equipos_ids.length:0);},0);
    var inversion=vigentes.reduce(function(n,c){return n+Number(c.monto||0);},0);
    var upcoming=vigentes.map(function(c){return daysRemaining(c);}).filter(function(d){return d!==null&&d>=0&&d<=thresholds.alert;});
    var critical=upcoming.filter(function(d){return d<=thresholds.critical;}).length, alert=upcoming.length-critical;
    var uptime=vigentes.length?vigentes.reduce(function(n,c){return n+Number(c.sla_uptime_pct||0);},0)/vigentes.length:0;
    var response=vigentes.length?vigentes.reduce(function(n,c){return n+Number(c.sla_respuesta_horas||0);},0)/vigentes.length:0;
    var cards=[
      {title:"Contratos Activos",value:vigentes.length,sub:equipos+" equipos cubiertos",icon:"verified",tone:"success"},
      {title:"Inversión Anual Comprometida",value:money(inversion),sub:"montos de contratos vigentes",icon:"payments",tone:"blue"},
      {title:"Próximos a Vencer",value:upcoming.length,sub:critical+" críticos ≤ "+thresholds.critical+"d · "+alert+" en alerta",icon:"notification_important",tone:"warning"},
      {title:"Cumplimiento SLA Promedio",value:uptime.toFixed(1)+"%",sub:"Respuesta promedio "+Math.round(response)+" h",icon:"speed",tone:""}
    ];
    document.getElementById("contractStats").innerHTML=cards.map(function(c){return '<article class="stat"><span class="stat-top"><span>'+c.title+'</span><span class="stat-icon '+c.tone+'"><span class="ic material-symbols-rounded">'+c.icon+'</span></span></span><span class="stat-value">'+esc(c.value)+"</span><span class=\"stat-sub\">"+esc(c.sub)+"</span></article>";}).join("");
  }

  function renderRadar() {
    var vigentes=contracts.filter(isVigente).sort(function(a,b){var da=daysRemaining(a),db=daysRemaining(b);return (da==null?9999:da)-(db==null?9999:db);}).slice(0,5);
    document.getElementById("contractRadar").innerHTML=vigentes.length?vigentes.map(function(c){
      var d=daysRemaining(c), cls=d!==null&&d<=thresholds.critical?"b-danger":d!==null&&d<=thresholds.alert?"b-warn":"b-blue";
      return '<button class="contract-radar-card" type="button" data-radar-id="'+esc(c.id_contrato||c.numero_contrato)+'"><strong>'+esc(c.numero_contrato)+"</strong><span>"+esc(supplierName(c.proveedor_id))+"</span><span class=\"badge "+cls+"\"><i></i>"+(d===null?"Sin vigencia":d<0?"Vencido":d+" días")+" </span></button>";
    }).join(""):'<div class="empty" style="padding:12px"><span class="ic material-symbols-rounded">gavel</span><p>Sin contratos vigentes.</p></div>';
  }

  function filteredContracts() {
    var q=(document.getElementById("contractSearch").value||"").toLowerCase();
    return contracts.filter(function(c){
      if(!isVigente(c))return false;
      var ids=Array.isArray(c.equipos_ids)?c.equipos_ids.map(equipmentName).join(" "):"";
      var hay=[c.numero_contrato,c.objeto,c.modalidad,c.tipo,supplierName(c.proveedor_id),ids].join(" ").toLowerCase();
      if(q&&!hay.includes(q))return false;
      if(quickChip==="riesgo")return c.modalidad==="Todo Riesgo";
      if(quickChip==="preventivo")return c.modalidad==="Preventivo + Calibración";
      if(quickChip==="demanda")return c.modalidad==="Por Demanda";
      if(quickChip==="por-vencer"){var d=daysRemaining(c);return d!==null&&d>=0&&d<=thresholds.alert;}
      return true;
    });
  }

  function actionStack(c) {
    var id=esc(c.id_contrato||c.numero_contrato), count=contractDocuments(c.id_contrato||c.numero_contrato).length;
    return '<div class="row-actions-stack"><div class="action-line">'+
      '<button class="icon-btn doc-action" type="button" data-c-docs="'+id+'" title="Documentos: '+count+'" aria-label="Documentos: '+count+'"><span class="ic material-symbols-rounded">attach_file</span>'+ (count?'<span class="doc-badge">'+count+"</span>":"")+'</button>'+
      '<button class="icon-btn" type="button" data-c-renew="'+id+'" title="Renovar" aria-label="Renovar contrato"><span class="ic material-symbols-rounded">autorenew</span></button></div>'+
      '<div class="action-line"><button class="icon-btn" type="button" data-c-view="'+id+'" title="Ver detalle" aria-label="Ver detalle"><span class="ic material-symbols-rounded">visibility</span></button>'+
      '<button class="icon-btn" type="button" data-c-edit="'+id+'" title="Editar" aria-label="Editar"><span class="ic material-symbols-rounded">edit</span></button>'+
      '<button class="icon-btn danger" type="button" data-c-delete="'+id+'" title="Dar de baja" aria-label="Dar de baja"><span class="ic material-symbols-rounded">delete</span></button></div></div>';
  }

  function render() {
    renderStats(); renderRadar();
    var rows=filteredContracts();
    document.getElementById("contractResultCount").textContent=rows.length+" contratos";
    document.getElementById("contractsTableCard").hidden=viewMode==="tarjetas";
    document.getElementById("contractsCardGrid").hidden=viewMode==="tabla";
    document.getElementById("contractsTableBody").innerHTML=rows.length?rows.map(function(c){
      var count=Array.isArray(c.equipos_ids)?c.equipos_ids.length:0, id=c.id_contrato||c.numero_contrato;
      return '<tr><td><b class="mono">'+esc(c.numero_contrato)+"</b><div>"+vigenciaBadge(c)+"</div></td>"+
        '<td><div class="eq-name">'+esc(c.objeto||"—")+'</div><div class="eq-sub">'+esc(supplierName(c.proveedor_id))+"</div></td>"+
        '<td><span class="badge b-gray">'+esc(c.modalidad)+"</span></td><td>"+count+" equipos</td>"+
        '<td><span class="mono">'+fmtDate(c.fecha_inicio)+" · "+fmtDate(c.fecha_fin)+"</span></td>"+
        '<td><span class="mono">'+esc(money(c.monto))+"</span></td><td class=\"td-actions\">"+actionStack(c)+"</td></tr>";
    }).join(""):'<tr><td colspan="7"><div class="empty"><span class="ic material-symbols-rounded">gavel</span><h3>No hay contratos vigentes</h3></div></td></tr>';
    document.getElementById("contractsCardGrid").innerHTML=rows.length?rows.map(function(c){
      var pct=progress(c), count=Array.isArray(c.equipos_ids)?c.equipos_ids.length:0, id=c.id_contrato||c.numero_contrato;
      return '<article class="rep-card"><div class="rep-card-head"><div><span class="rep-card-pn">'+esc(c.numero_contrato)+"</span><h3>"+esc(c.objeto||"Contrato")+"</h3></div>"+vigenciaBadge(c)+"</div>"+
        '<div class="eq-sub">'+esc(supplierName(c.proveedor_id))+'</div><div class="contract-card-metrics"><div><span>Cobertura</span><b>'+count+" equipos</b></div><div><span>SLA Respuesta</span><b>≤ "+esc(c.sla_respuesta_horas)+" h · "+esc(c.sla_uptime_pct)+"%</b></div><div><span>Vigencia</span><b>"+fmtDate(c.fecha_fin)+"</b></div></div>"+
        '<div class="contract-progress"><i style="width:'+pct+'%"></i></div><div class="contract-progress-label"><span>'+pct+"% consumido</span><span>"+fmtDate(c.fecha_inicio)+"</span></div>"+
        '<div class="rep-card-bottom"><b>Monto anual</b><span class="mono">'+esc(money(c.monto))+'</span></div><div class="rep-card-actions">'+actionStack(c)+"</div></article>";
    }).join(""):'<div class="empty"><span class="ic material-symbols-rounded">gavel</span><h3>No hay contratos vigentes</h3></div>';
    renderHistory(); renderDictionary();
  }

  function renderHistory() {
    var rows=contracts.filter(isHistory);
    document.getElementById("contractHistoryBody").innerHTML=rows.length?rows.map(function(c){
      var renewed=c.renovado_a?'<span class="badge b-blue">Renovado: '+esc(c.renovado_a)+"</span>":'<span class="badge b-gray">'+esc(c.estado)+"</span>";
      return '<tr><td><b class="mono">'+esc(c.numero_contrato)+"</b></td><td><div class=\"eq-name\">"+esc(supplierName(c.proveedor_id))+"</div><div class=\"eq-sub\">"+esc(c.objeto||"—")+"</div></td>"+
        '<td><span class="mono">'+fmtDate(c.fecha_inicio)+" · "+fmtDate(c.fecha_fin)+"</span></td><td>"+renewed+"</td><td>"+esc(c.sla_uptime_pct||0)+"%</td>"+
        '<td class="td-actions"><button class="icon-btn" type="button" data-c-view="'+esc(c.id_contrato||c.numero_contrato)+'" title="Ver detalle" aria-label="Ver detalle"><span class="ic material-symbols-rounded">visibility</span></button></td></tr>';
    }).join(""):'<tr><td colspan="6"><div class="empty"><span class="ic material-symbols-rounded">history</span><h3>Sin contratos históricos</h3></div></td></tr>';
  }

  function renderDictionary() {
    var rows=[
      ["codigo_contrato","Texto","Sí","PK","Código único del contrato","CTR-AAAA-NNN","Migración"],
      ["proveedor_id","UUID","Sí","FK","Proveedor externo asociado","cmms_biomedico_proveedores_v1","Migración"],
      ["modalidad","ENUM","Sí","","Cobertura contratada","Todo Riesgo · Preventivo + Calibración · Por Demanda","Migración"],
      ["objeto","Texto","Sí","","Descripción del acuerdo","Texto clínico-administrativo","Migración"],
      ["fecha_inicio","Fecha","Sí","","Inicio de vigencia","AAAA-MM-DD","Migración"],
      ["fecha_fin","Fecha","Sí","","Fin de vigencia","AAAA-MM-DD","Migración"],
      ["monto_anual","Decimal","Sí","","Monto anual comprometido","Bolivianos","Migración"],
      ["sla_respuesta_horas","Entero","Sí","","Horas máximas de respuesta","≥ 0","Migración"],
      ["sla_uptime_pct","Decimal","Sí","","Disponibilidad comprometida","0–100","Migración"],
      ["equipos_cubiertos","Tabla pivote","Sí","M:N","Equipos asociados al contrato","contrato_equipos","Migración"],
      ["creado_en","Timestamp","No","Aud.","Fecha automática de creación","ISO local","Operación"],
      ["actualizado_en","Timestamp","No","Aud.","Última actualización automática","ISO local","Operación"],
      ["creado_por","UUID","No","Aud.","Actor que creó el registro","Usuario local","Operación"]
    ];
    var categories={Identificacion:["codigo_contrato","proveedor_id","modalidad","objeto"],Vigencia:["fecha_inicio","fecha_fin","monto_anual","estado"],SLA:["sla_respuesta_horas","sla_uptime_pct","equipos_cubiertos"],Auditoria:["creado_en","actualizado_en","creado_por"]};
    document.getElementById("contractDictGroups").innerHTML='<button class="gchip active" type="button" data-dict-group="todos">Todos <span>'+rows.length+"</span></button>"+Object.keys(categories).map(function(k){return '<button class="gchip" type="button" data-dict-group="'+k+'">'+k+" <span>"+categories[k].length+"</span></button>";}).join("");
    document.getElementById("contractDictionaryBody").innerHTML=rows.map(function(r){return "<tr><td><b>"+esc(r[0])+"</b></td><td>"+esc(r[1])+"</td><td>"+esc(r[2])+"</td><td>"+esc(r[3])+"</td><td>"+esc(r[4])+"</td><td>"+esc(r[5])+"</td><td>"+esc(r[6])+"</td></tr>";}).join("");
  }

  function openThreshold() {
    document.getElementById("contractCriticalDays").value=thresholds.critical;
    document.getElementById("contractAlertDays").value=thresholds.alert;
    document.getElementById("contractThresholdOverlay").classList.add("open"); document.getElementById("contractThresholdOverlay").setAttribute("aria-hidden","false");
  }
  function closeThreshold(){document.getElementById("contractThresholdOverlay").classList.remove("open");document.getElementById("contractThresholdOverlay").setAttribute("aria-hidden","true");}
  function saveThreshold() {
    var c=Number(document.getElementById("contractCriticalDays").value),a=Number(document.getElementById("contractAlertDays").value);
    if(c<1||a<=c||a>365){toast("Configure crítico menor que alerta y ambos dentro de 1–365 días");return;}
    thresholds={critical:c,alert:a};localStorage.setItem(THRESHOLD_KEY,JSON.stringify(thresholds));closeThreshold();renderThresholdLabels();render();toast("Umbrales guardados");
  }
  function renderThresholdLabels() { document.getElementById("criticalLegend").textContent=thresholds.critical+"d"; document.getElementById("alertLegend").textContent=thresholds.alert+"d"; document.getElementById("stableLegend").textContent=thresholds.alert+"d"; }

  function fillSuppliers() { document.getElementById("contractSupplier").innerHTML='<option value="">Seleccionar proveedor</option>'+suppliers.map(function(s){return '<option value="'+esc(s.id_proveedor)+'">'+esc(s.razon_social||s.nombre_comercial||"Proveedor")+"</option>";}).join(""); }
  function fillEquipment(selected) {
    draftSelectedEquipments=Array.isArray(selected)?selected.slice():[];
    renderEquipmentSummary();
  }
  function renderEquipmentSummary(){
    var ids=draftSelectedEquipments;
    var summary=document.getElementById("contractEquipmentSummary");
    if(!ids.length){summary.textContent="Ningún equipo seleccionado";return;}
    var chips=ids.slice(0,3).map(function(id){
      var e=equipments.find(function(x){return x.id_equipo===id||x.codigo_interno===id;});
      return '<span class="chip">'+esc(e&&e.codigo_interno?e.codigo_interno:String(id))+"</span>";
    }).join("");
    summary.innerHTML='<b>'+ids.length+' equipo'+(ids.length===1?"":"s")+' seleccionado'+(ids.length===1?"":"s")+"</b> "+chips+(ids.length>3?' <span class="chip">+'+(ids.length-3)+" más</span>":"");
  }
  function openEquipmentPicker(){
    pickerWorkingSet=draftSelectedEquipments.slice();
    equipmentPickerChip="todos";
    document.getElementById("contractEquipmentSearch").value="";
    document.querySelectorAll("[data-equipment-picker-chip]").forEach(function(b){b.classList.toggle("active",b.getAttribute("data-equipment-picker-chip")==="todos");});
    renderEquipmentPicker();
    document.getElementById("contractEquipmentPickerOverlay").classList.add("open");
    document.getElementById("contractEquipmentPickerOverlay").setAttribute("aria-hidden","false");
  }
  function closeEquipmentPicker(){
    document.getElementById("contractEquipmentPickerOverlay").classList.remove("open");
    document.getElementById("contractEquipmentPickerOverlay").setAttribute("aria-hidden","true");
  }
  function equipmentId(e){return e.id_equipo||e.codigo_interno||"";}
  function renderEquipmentPicker(){
    var q=(document.getElementById("contractEquipmentSearch").value||"").trim().toLowerCase();
    var rows=equipments.filter(function(e){
      var hay=[e.codigo_interno,e.nombre_equipo,e.marca,e.modelo,e.area_servicio,e.servicio].join(" ").toLowerCase();
      if(q&&!hay.includes(q))return false;
      if(equipmentPickerChip==="seleccionados")return pickerWorkingSet.indexOf(equipmentId(e))>=0;
      return true;
    });
    document.getElementById("pickerSelectedCountChip").textContent=pickerWorkingSet.length;
    document.getElementById("contractEquipmentPickerCounter").textContent=pickerWorkingSet.length+" equipo"+(pickerWorkingSet.length===1?"":"s")+" seleccionado"+(pickerWorkingSet.length===1?"":"s");
    document.getElementById("contractEquipmentPickerList").innerHTML=rows.length?rows.map(function(e){
      var id=equipmentId(e),checked=pickerWorkingSet.indexOf(id)>=0;
      return '<label class="contract-equipment-picker-item"><input type="checkbox" value="'+esc(id)+'" '+(checked?"checked":"")+'> <b class="mono">'+esc(e.codigo_interno||"Sin código")+'</b><span><b>'+esc(e.nombre_equipo||"Equipo")+'</b><br><small class="cell-muted">'+esc((e.marca||"")+((e.marca&&e.modelo)?" / ":"")+(e.modelo||""))+'</small></span><span class="cell-muted">'+esc(e.area_servicio||e.servicio||"—")+"</span></label>";
    }).join(""):'<div class="empty"><span class="ic material-symbols-rounded">search_off</span><h3>No se encontraron equipos</h3></div>';
  }
  function openForm(id) {
    var c=id?contracts.find(function(x){return (x.id_contrato||x.numero_contrato)===id;}):null;
    editingId=c?(c.id_contrato||c.numero_contrato):null;
    fillSuppliers();
    document.getElementById("contractFormTitle").textContent=c?"Editar Contrato":"Nuevo Contrato";
    var stamp=now();
    document.getElementById("contractNumber").value=c?c.numero_contrato:nextNumber();
    document.getElementById("contractObject").value=c?c.objeto:"";
    document.getElementById("contractSupplier").value=c?c.proveedor_id:"";
    document.getElementById("contractMode").value=c?c.modalidad:"Preventivo + Calibración";
    document.getElementById("contractType").value=c?c.tipo:"Mantenimiento externo";
    document.getElementById("contractStart").value=c?c.fecha_inicio:"";
    document.getElementById("contractEnd").value=c?c.fecha_fin:"";
    document.getElementById("contractAmount").value=c?c.monto:"";
    document.getElementById("contractState").value=c?c.estado:"Vigente";
    document.getElementById("contractResponse").value=c?c.sla_respuesta_horas:24;
    document.getElementById("contractUptime").value=c?c.sla_uptime_pct:98;
    document.getElementById("contractCreatedAt").value=c?c.creado_en:stamp;
    document.getElementById("contractUpdatedAt").value=c?c.actualizado_en:stamp;
    document.getElementById("contractCreatedBy").value=c?c.creado_por:"00000000-0000-4000-8000-000000000001";
    fillEquipment(c&&Array.isArray(c.equipos_ids)?c.equipos_ids:[]);
    document.getElementById("contractFormOverlay").classList.add("open");document.getElementById("contractFormOverlay").setAttribute("aria-hidden","false");
  }
  function nextNumber(){var year=new Date().getFullYear(),n=1;contracts.forEach(function(c){var m=String(c.numero_contrato||"").match(/-(\d{3,})$/);if(m)n=Math.max(n,Number(m[1])+1);});return "CTR-"+year+"-"+String(n).padStart(3,"0");}
  function closeForm(){document.getElementById("contractFormOverlay").classList.remove("open");document.getElementById("contractFormOverlay").setAttribute("aria-hidden","true");editingId=null;}
  function saveForm(){
    var number=document.getElementById("contractNumber").value.trim(),obj=document.getElementById("contractObject").value.trim(),start=document.getElementById("contractStart").value,end=document.getElementById("contractEnd").value;
    if(!number||!obj||!start||!end){toast("Complete número, objeto y vigencia");return;}
    if(end<start){toast("La fecha final debe ser posterior al inicio");return;}
    if(contracts.some(function(c){return(c.id_contrato||c.numero_contrato)!==editingId&&c.numero_contrato===number;})){toast("El número de contrato ya existe");return;}
    var selected=draftSelectedEquipments.slice();
    var stamp=now(), c=editingId?contracts.find(function(x){return(x.id_contrato||x.numero_contrato)===editingId;}):null;
    if(!c){c={id_contrato:uuid(),creado_en:stamp,creado_por:"00000000-0000-4000-8000-000000000001"};contracts.push(c);}
    c.numero_contrato=number;c.id_contrato=c.id_contrato||number;c.tipo=document.getElementById("contractType").value;c.objeto=obj;c.modalidad=document.getElementById("contractMode").value;c.proveedor_id=document.getElementById("contractSupplier").value;c.fecha_inicio=start;c.fecha_fin=end;c.monto=Math.max(0,Number(document.getElementById("contractAmount").value)||0);c.estado=document.getElementById("contractState").value;c.sla_respuesta_horas=Math.max(0,Number(document.getElementById("contractResponse").value)||0);c.sla_uptime_pct=Math.max(0,Math.min(100,Number(document.getElementById("contractUptime").value)||0));c.equipos_ids=selected;c.actualizado_en=stamp;
    save();closeForm();render();toast(c.estado==="Vigente"? "Contrato guardado":"Contrato movido al historial");
  }

  function openDetail(id) {
    var c=contracts.find(function(x){return(x.id_contrato||x.numero_contrato)===id;});if(!c)return;
    document.getElementById("contractDetailTitle").textContent=c.numero_contrato||"Contrato";
    document.getElementById("contractDetailSub").textContent=supplierName(c.proveedor_id);
    var list=(c.equipos_ids||[]).map(function(id){return equipmentName(id);});
    var data=[["Objeto",c.objeto],["Tipo",c.tipo],["Modalidad",c.modalidad],["Proveedor",supplierName(c.proveedor_id)],["Monto anual",money(c.monto)],["Vigencia",fmtDate(c.fecha_inicio)+" – "+fmtDate(c.fecha_fin)],["Estado",c.estado],["SLA respuesta",c.sla_respuesta_horas+" horas"],["SLA uptime",c.sla_uptime_pct+"%"]];
    var html='<div class="detail-group"><h4>Datos principales</h4>'+data.map(function(v){return'<dl class="detail-row"><dt>'+esc(v[0])+"</dt><dd>"+esc(v[1])+"</dd></dl>";}).join("")+"</div>";
    html+='<div class="detail-group"><h4>Equipos biomédicos cubiertos</h4>'+ (list.length?'<dl class="detail-row"><dt>Cobertura</dt><dd>'+list.map(esc).join("<br>")+"</dd></dl>":"<p class=\"cell-muted\">Sin equipos asociados.</p>")+"</div>";
    html+='<div class="detail-group"><h4>Auditoría</h4><dl class="detail-row"><dt>Creado en</dt><dd>'+esc(c.creado_en||"—")+'</dd></dl><dl class="detail-row"><dt>Actualizado en</dt><dd>'+esc(c.actualizado_en||"—")+'</dd></dl><dl class="detail-row"><dt>Creado por</dt><dd>'+esc(c.creado_por||"—")+"</dd></dl></div>";
    document.getElementById("contractDetailBody").innerHTML=html;
    document.getElementById("contractDetailOverlay").classList.add("open");document.getElementById("contractDetailOverlay").setAttribute("aria-hidden","false");
  }
  function closeDetail(){document.getElementById("contractDetailOverlay").classList.remove("open");document.getElementById("contractDetailOverlay").setAttribute("aria-hidden","true");}

  function openDocuments(id) {
    var c=contracts.find(function(x){return(x.id_contrato||x.numero_contrato)===id;});if(!c||!window.GestorDocumentos)return;
    var contractId=c.id_contrato||c.numero_contrato;
    var folder="uploads/CONTRATOS/"+contractId;
    window.GestorDocumentos.open({
      eyebrow:"Documentos del contrato",title:c.numero_contrato,subtitle:supplierName(c.proveedor_id),folder:folder,
      documents:function(){return contractDocuments(contractId);},id:"id_documento",name:"name",type:"type",size:"size",date:function(d){return fmtDate(d.uploaded_at);},path:"ruta_relativa",
      accept:".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg",multiple:true,maxBytes:1.2*1024*1024,
      types:["Contrato firmado","Adenda","Póliza / Garantía","Acta de inicio","Otro"],customName:true,
      onError:toast,
      onUpload:function(files,meta){Array.prototype.forEach.call(files,function(file){var reader=new FileReader();reader.onload=function(ev){
        var route=window.CMMSRutas?window.CMMSRutas.buildDocPath("contrato",{codigo_interno:contractId,nombre:c.numero_contrato,creado_en:c.creado_en},meta.type||"Documento",file.name,contractDocuments(contractId).map(function(d){return d.ruta_relativa||"";})):null;
        documents.unshift({id_documento:uuid(),contrato_id:contractId,name:meta.customName&&meta.type==="Otro"?meta.customName:file.name,file_name:file.name,type:meta.type||file.type,size:file.size,uploaded_at:now(),url:ev.target.result,ruta_relativa:route?route.relativePath:"",subcarpeta:route?route.subfolder:"DOC"});
        save();render();if(window.GestorDocumentos)window.GestorDocumentos.refresh();toast("Documento adjuntado");
      };reader.readAsDataURL(file);});},
      onView:function(d){if(d.url){var w=window.open(d.url,"_blank");if(w)w.opener=null;}else toast("Sin contenido local disponible");},
      onDownload:function(d){if(!d.url)return toast("Sin contenido descargable");var a=document.createElement("a");a.href=d.url;a.download=d.file_name||d.name;document.body.appendChild(a);a.click();a.remove();},
      onDelete:function(d){if(!window.confirm("¿Eliminar "+d.name+"?"))return;documents=documents.filter(function(x){return x.id_documento!==d.id_documento;});save();render();toast("Documento eliminado");}
    });
  }

  function renewContract(id) {
    var c=contracts.find(function(x){return(x.id_contrato||x.numero_contrato)===id;});if(!c)return;
    if(!window.confirm("¿Renovar el contrato "+c.numero_contrato+"?"))return;
    var stamp=now(), oldId=c.id_contrato||c.numero_contrato;
    c.estado="Renovado";c.actualizado_en=stamp;
    var clone=JSON.parse(JSON.stringify(c));clone.id_contrato=uuid();clone.numero_contrato=nextNumber();clone.fecha_inicio=c.fecha_fin;clone.fecha_fin="";clone.estado="Vigente";clone.renovado_desde=oldId;clone.creado_en=stamp;clone.actualizado_en=stamp;
    c.renovado_a=clone.numero_contrato;contracts.push(clone);
    save();render();openForm(clone.id_contrato);toast("Contrato marcado como renovado");
  }

  function deleteContract(id) {
    var c=contracts.find(function(x){return(x.id_contrato||x.numero_contrato)===id;});if(!c)return;
    if(!window.confirm("¿Dar de baja el contrato "+c.numero_contrato+" y moverlo al historial como Cancelado?"))return;
    c.estado="Cancelado";c.actualizado_en=now();save();render();toast("Contrato cancelado y movido al historial");
  }

  function exportCSV() {
    var fields=["id_contrato","numero_contrato","tipo","objeto","proveedor_id","modalidad","fecha_inicio","fecha_fin","estado","monto","sla_respuesta_horas","sla_uptime_pct","equipos_ids","creado_en","actualizado_en","creado_por"];
    var csv=[fields.join(",")].concat(contracts.map(function(c){return fields.map(function(f){var v=Array.isArray(c[f])?c[f].join(";"):c[f]==null?"":c[f];var s=String(v);return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;}).join(",");})).join("\n");
    var blob=new Blob([csv],{type:"text/csv;charset=utf-8"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="Contratos_CMMS_BioAI_"+new Date().toISOString().slice(0,10)+".csv";document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(a.href);toast("CSV exportado");
  }
  function importFile(file) {
    if(!file)return;
    var reader=new FileReader();reader.onload=function(e){
      try{
        var rows=[];
        if(/\.json$/i.test(file.name)){var parsed=JSON.parse(String(e.target.result));rows=Array.isArray(parsed)?parsed:[];}
        else{var text=String(e.target.result),lines=text.split(/\r?\n/).filter(Boolean),headers=lines.shift().split(",").map(function(v){return v.trim();});rows=lines.map(function(line){var vals=line.split(",");var r={};headers.forEach(function(h,i){r[h]=vals[i]?vals[i].replace(/^"|"$/g,"").replace(/""/g,'"'): "";});return r;});}
        var count=0;rows.forEach(function(r){if(!r.numero_contrato&&!r.codigo_contrato)return;r.numero_contrato=r.numero_contrato||r.codigo_contrato;r.equipos_ids=typeof r.equipos_ids==="string"&&r.equipos_ids?r.equipos_ids.split(";"):[];var c=normalizeContract(r);var idx=contracts.findIndex(function(x){return x.numero_contrato===c.numero_contrato;});if(idx>=0)contracts[idx]=Object.assign(contracts[idx],c);else contracts.push(c);count++;});save();render();toast(count+" contratos importados");
      }catch(err){toast("No se pudo importar el archivo");}
    };reader.readAsText(file);
  }

  document.addEventListener("DOMContentLoaded",function(){
    load();renderThresholdLabels();render();
    document.getElementById("contractThresholdBtn").addEventListener("click",openThreshold);
    document.querySelectorAll("[data-close-contract-threshold]").forEach(function(b){b.addEventListener("click",closeThreshold);});
    document.getElementById("saveContractThreshold").addEventListener("click",saveThreshold);
    document.querySelectorAll("[data-contract-view-mode]").forEach(function(b){b.addEventListener("click",function(){viewMode=b.getAttribute("data-contract-view-mode");document.querySelectorAll("[data-contract-view-mode]").forEach(function(x){var active=x===b;x.classList.toggle("active",active);x.setAttribute("aria-pressed",active?"true":"false");});render();});});
    document.getElementById("contractSearch").addEventListener("input",render);
    document.getElementById("contractChips").addEventListener("click",function(e){var b=e.target.closest("[data-contract-chip]");if(!b)return;quickChip=b.getAttribute("data-contract-chip");document.querySelectorAll("[data-contract-chip]").forEach(function(x){x.classList.toggle("active",x===b);});render();});
    document.getElementById("newContractBtn").addEventListener("click",function(){openForm();});
    document.getElementById("contractFormClose").addEventListener("click",closeForm);document.getElementById("contractFormCancel").addEventListener("click",closeForm);
    document.getElementById("contractFormOverlay").addEventListener("click",function(e){if(e.target===this)closeForm();});
    document.getElementById("contractFormSave").addEventListener("click",saveForm);
    document.getElementById("openContractEquipmentPickerBtn").addEventListener("click",openEquipmentPicker);
    document.querySelectorAll("[data-close-contract-equipment-picker]").forEach(function(b){b.addEventListener("click",closeEquipmentPicker);});
    document.getElementById("contractEquipmentPickerOverlay").addEventListener("click",function(e){if(e.target===this)closeEquipmentPicker();});
    document.getElementById("contractEquipmentSearch").addEventListener("input",renderEquipmentPicker);
    document.querySelectorAll("[data-equipment-picker-chip]").forEach(function(b){b.addEventListener("click",function(){
      equipmentPickerChip=b.getAttribute("data-equipment-picker-chip");
      document.querySelectorAll("[data-equipment-picker-chip]").forEach(function(x){x.classList.toggle("active",x===b);});
      renderEquipmentPicker();
    });});
    document.getElementById("contractEquipmentPickerList").addEventListener("change",function(e){
      var input=e.target.closest('input[type="checkbox"][value]');if(!input)return;
      var id=input.value,index=pickerWorkingSet.indexOf(id);
      if(input.checked&&index<0)pickerWorkingSet.push(id);
      if(!input.checked&&index>=0)pickerWorkingSet.splice(index,1);
      renderEquipmentPicker();
    });
    document.getElementById("selectVisibleEquipmentsBtn").addEventListener("click",function(){
      var q=(document.getElementById("contractEquipmentSearch").value||"").trim().toLower(),visible=equipments.filter(function(e){
        var hay=[e.codigo_interno,e.nombre_equipo,e.marca,e.modelo,e.area_servicio,e.servicio].join(" ").toLowerCase();
        return(!q||hay.includes(q))&&(equipmentPickerChip==="todos"||pickerWorkingSet.indexOf(equipmentId(e))>=0);
      });
      visible.forEach(function(e){var id=equipmentId(e);if(pickerWorkingSet.indexOf(id)<0)pickerWorkingSet.push(id);});
      renderEquipmentPicker();
    });
    document.getElementById("clearEquipmentSelectionBtn").addEventListener("click",function(){pickerWorkingSet=[];renderEquipmentPicker();});
    document.getElementById("applyContractEquipmentSelection").addEventListener("click",function(){
      draftSelectedEquipments=pickerWorkingSet.slice();renderEquipmentSummary();closeEquipmentPicker();
    });
    document.getElementById("contractFormGroups").addEventListener("click",function(e){var b=e.target.closest("[data-contract-section]");if(!b)return;document.querySelectorAll("[data-contract-section]").forEach(function(x){x.classList.toggle("active",x===b);});var panel=document.querySelector('[data-contract-section-panel="'+b.getAttribute("data-contract-section")+'"]');if(panel)panel.scrollIntoView({block:"start",behavior:"smooth"});});
    document.querySelectorAll("[data-close-contract-detail]").forEach(function(b){b.addEventListener("click",closeDetail);});
    document.getElementById("contractDetailOverlay").addEventListener("click",function(e){if(e.target===this||e.target.closest("[data-close-contract-detail]"))closeDetail();});
    document.getElementById("contractRadar").addEventListener("click",function(e){var b=e.target.closest("[data-radar-id]");if(b)openDetail(b.getAttribute("data-radar-id"));});
    function handle(e){
      var view=e.target.closest("[data-c-view]"),edit=e.target.closest("[data-c-edit]"),docs=e.target.closest("[data-c-docs]"),renew=e.target.closest("[data-c-renew]"),del=e.target.closest("[data-c-delete]");
      if(view){openDetail(view.getAttribute("data-c-view"));return;}
      if(edit){openForm(edit.getAttribute("data-c-edit"));return;}
      if(docs){openDocuments(docs.getAttribute("data-c-docs"));return;}
      if(renew){renewContract(renew.getAttribute("data-c-renew"));return;}
      if(del){deleteContract(del.getAttribute("data-c-delete"));return;}
    }
    document.getElementById("contractsTableBody").addEventListener("click",handle);
    document.getElementById("contractsCardGrid").addEventListener("click",handle);
    document.getElementById("contractHistoryBody").addEventListener("click",handle);
    document.getElementById("exportContractBtn").addEventListener("click",exportCSV);
    document.getElementById("importContractBtn").addEventListener("click",function(){document.getElementById("contractImportFile").click();});
    document.getElementById("contractImportFile").addEventListener("change",function(e){importFile(e.target.files[0]);e.target.value="";});
    var roleKeys=["cmms_biomedico_cuenta","cmms_biomedico_rol","cmms_biomedico_modo","cmms_biomedico_role"],developer=false;
    roleKeys.forEach(function(k){try{if(/desarrollador|developer/i.test(localStorage.getItem(k)||""))developer=true;}catch(e){}});document.getElementById("contractDeveloperPanel").hidden=!developer;
    document.addEventListener("keydown",function(e){if(e.key==="Escape"){if(document.getElementById("contractEquipmentPickerOverlay").classList.contains("open"))closeEquipmentPicker();else if(document.getElementById("contractFormOverlay").classList.contains("open"))closeForm();else if(document.getElementById("contractDetailOverlay").classList.contains("open"))closeDetail();else if(document.getElementById("contractThresholdOverlay").classList.contains("open"))closeThreshold();}});
  });
})();
