(function () {
  "use strict";
  var SUP_KEY="cmms_biomedico_proveedores_v1";
  var EV_KEY="cmms_biomedico_evaluaciones_proveedores_v1";
  var CT_KEY="cmms_biomedico_contratos_v1";
  var CONTACT_KEY="cmms_biomedico_contactos_proveedores_v1";
  var DOC_KEY="cmms_biomedico_documentos_contratos_v1";
  var SUPPLIER_DOC_KEY="cmms_biomedico_documentos_proveedores_v1";
  var THRESHOLD_KEY="cmms_biomedico_umbral_evaluacion_v1";
  var suppliers=[], evaluations=[], contracts=[], contacts=[], contractDocs=[], supplierDocs=[], editingId=null, supplierDetailId=null;
  var activeSupplierId=null, editingContactId=null, activeContractId=null;
  var types=["Fabricante","Importador","Distribuidor","Servicio_tecnico","Laboratorio_calibracion","Proveedor_repuestos","Proveedor_herramientas","Multi_servicio"];
  var states=["Activo","Inactivo","En_evaluacion","Suspendido"];
  var thresholds={acceptable:2,optimal:3.5};
  var pagers={suppliers:null,evaluations:null,contracts:null};
  var quickFilter="all";
  var supplierViewMode="tabla";
  var supplierDictionaryFilter="todos";
  var supplierDictionaryRows=[
    ["id_proveedor","UUID","Sí","PK","Identificador único del proveedor","UUID generado","Operación"],
    ["codigo_interno","VARCHAR(20)","Sí","UNIQUE","Código comercial interno","PRO-NNN","Operación"],
    ["tipo_proveedor","ENUM","Sí","","Tipo de proveedor","Fabricante · Importador · Distribuidor · Servicio_técnico · Laboratorio_calibracion · Proveedor_repuestos · Proveedor_herramientas · Multi_servicio","Operación"],
    ["razon_social","VARCHAR","Sí","","Razón social legal","Texto","Operación"],
    ["nombre_comercial","VARCHAR","No","","Nombre comercial","Texto","Operación"],
    ["nit","VARCHAR","No","","Número de identificación tributaria","Texto","Operación"],
    ["pais_origen","VARCHAR","No","","País de origen","Texto","Operación"],
    ["ciudad","VARCHAR","No","","Ciudad de operación","Texto","Operación"],
    ["departamento","VARCHAR","No","","Departamento de operación","Texto","Operación"],
    ["direccion","VARCHAR","No","","Dirección física","Texto","Operación"],
    ["registro_agemed","VARCHAR","No","","Registro autorizado ante AGEMED","Texto · vigente recomendado","Operación"],
    ["actividad_autorizada_agemed","VARCHAR","No","","Alcance autorizado AGEMED","Texto","Operación"],
    ["certificacion_iso_13485","BOOLEAN","No","","Certificación ISO 13485","Sí / No","Operación"],
    ["certificacion_iso_9001","BOOLEAN","No","","Certificación ISO 9001","Sí / No","Operación"],
    ["acreditacion_lab_calibracion","VARCHAR","No","","Acreditación de laboratorio","Código IBMETRO u otro acreditado","Operación"],
    ["alcance_acreditacion","VARCHAR","No","","Equipos cubiertos por acreditación","Texto","Operación"],
    ["fecha_vencimiento_certificaciones","DATE","No","","Vencimiento de certificaciones","Alerta ≤ 60d","Operación"],
    ["ofrece_equipos_nuevos","BOOLEAN","No","","Oferta de equipos nuevos","Sí / No","Operación"],
    ["ofrece_repuestos","BOOLEAN","No","","Oferta de repuestos","Sí / No","Operación"],
    ["ofrece_herramientas","BOOLEAN","No","","Oferta de herramientas","Sí / No","Operación"],
    ["ofrece_mantenimiento","BOOLEAN","No","","Oferta de mantenimiento","Sí / No","Operación"],
    ["ofrece_calibracion","BOOLEAN","No","","Oferta de calibración","Sí / No","Operación"],
    ["tiempo_respuesta_horas","INTEGER","No","","Tiempo máximo de respuesta","Horas","Operación"],
    ["calificacion_proveedor","DECIMAL(3,2)","No","","Calificación consolidada","1.00–5.00","Operación"],
    ["estado_proveedor","ENUM","Sí","","Estado de la relación comercial","Activo · Inactivo · En_evaluacion · Suspendido","Operación"],
    ["creado_en","TIMESTAMP","No","Aud.","Fecha automática de creación","ISO local","Operación"],
    ["actualizado_en","TIMESTAMP","No","Aud.","Fecha automática de actualización","ISO local","Operación"],
    ["creado_por","UUID","No","Aud.","Usuario creador","UUID local","Operación"],
    ["id_evaluacion","UUID","Sí","PK","Identificador de evaluación","UUID generado","EvaluacionProveedor"],
    ["proveedor_id","UUID","Sí","FK","Proveedor evaluado","cmms_biomedico_proveedores_v1","EvaluacionProveedor"],
    ["fecha_evaluacion","DATE","Sí","","Fecha de evaluación","AAAA-MM-DD","EvaluacionProveedor"],
    ["calidad","INTEGER","Sí","","Calidad del servicio","1–5 · peso 40%","EvaluacionProveedor"],
    ["tiempo_respuesta","INTEGER","Sí","","Tiempo de respuesta","1–5 · peso 30%","EvaluacionProveedor"],
    ["precio","INTEGER","Sí","","Precio","1–5 · peso 20%","EvaluacionProveedor"],
    ["soporte_tecnico","INTEGER","Sí","","Soporte técnico","1–5 · peso 10%","EvaluacionProveedor"],
    ["calificacion_ponderada","DECIMAL(3,2)","Sí","","Promedio ponderado","< 2.5 dispara sugerencia En_evaluacion","EvaluacionProveedor"],
    ["evaluador","VARCHAR","Sí","","Responsable de evaluación","Texto / UUID","EvaluacionProveedor"],
    ["observaciones","TEXT","No","","Observaciones de desempeño","Texto","EvaluacionProveedor"]
  ];

  function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
  function uuid(){return window.crypto&&crypto.randomUUID?crypto.randomUUID(): "PRO-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,9);}
  function now(){var d=new Date(),p=function(n){return String(n).padStart(2,"0");};return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+"T"+p(d.getHours())+":"+p(d.getMinutes())+":"+p(d.getSeconds());}
  function fmtDate(v){var m=String(v||"").match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+"/"+m[2]+"/"+m[1]:"";}
  function scoreLevel(score){return score>=thresholds.optimal?"optimal":score>=thresholds.acceptable?"acceptable":"critical";}
  function loadThresholds(){try{var saved=localStorage.getItem(THRESHOLD_KEY);if(saved===null)return;var value=JSON.parse(saved);if(value&&Number.isFinite(Number(value.acceptable))&&Number.isFinite(Number(value.optimal))&&Number(value.acceptable)>=1&&Number(value.optimal)<=5&&Number(value.acceptable)<Number(value.optimal)){thresholds={acceptable:Number(value.acceptable),optimal:Number(value.optimal)};}else{toast("Los límites guardados no son válidos; se usarán los valores predeterminados");}}catch(e){toast("No se pudieron cargar los límites guardados; se usarán los valores predeterminados");}}
  function renderThresholdLegend(){document.getElementById("evaluationThresholdLegend").innerHTML='<div class="chip"><span class="status-dot b-ok"></span><b>≥ '+thresholds.optimal.toFixed(1)+'</b> Óptimo</div><div class="chip"><span class="status-dot b-warn"></span><b>'+thresholds.acceptable.toFixed(1)+' - &lt; '+thresholds.optimal.toFixed(1)+'</b> Aceptable</div><div class="chip"><span class="status-dot b-danger"></span><b>&lt; '+thresholds.acceptable.toFixed(1)+'</b> Crítico</div>';}
  function pageRows(rows,key){return pagers[key].slice(rows);}
  function toast(v){var el=document.getElementById("toast");if(!el)return;el.innerHTML='<span class="ic material-symbols-rounded">check_circle</span><span>'+esc(v)+"</span>";el.classList.add("show");setTimeout(function(){el.classList.remove("show");},2800);}
  function syncBodyScroll(){document.body.style.overflow=document.querySelector(".overlay.open")?"hidden":"";}
  function setDrawer(id,isOpen){var ov=document.getElementById(id);if(!ov)return;ov.classList.toggle("open",isOpen);ov.setAttribute("aria-hidden",isOpen?"false":"true");syncBodyScroll();}
  function seed(){
    var stamp=now();
    return [
      {id_proveedor:"a1b2c3d4-0000-4000-8000-abcdef123456",codigo_interno:"PRO-001",tipo_proveedor:"Importador",razon_social:"Biomédica Solutions SRL",nombre_comercial:"Biomédica Solutions",nit:"1029381025",pais_origen:"Bolivia",contacto_principal_nombre:"Andrea Rojas",contacto_principal_cargo:"Ejecutiva comercial",contacto_principal_telefono:"+591 700-12345",contacto_principal_email:"ventas@biomedica.bo",telefono_empresa:"+591 2 2441234",email_empresa:"info@biomedica.bo",pagina_web:"https://www.biomedica.bo",direccion:"Av. América N.º 123",ciudad:"La Paz",departamento:"La Paz",registro_agemed:"AGEMED-IMP-2026-001",actividad_autorizada_agemed:"Importación y comercialización de equipos médicos",certificacion_iso_13485:true,certificacion_iso_9001:true,acreditacion_lab_calibracion:"",alcance_acreditacion:"",representante_marca_certificado:true,fecha_vencimiento_certificaciones:"2027-12-31",ofrece_equipos_nuevos:true,ofrece_repuestos:true,ofrece_herramientas:true,ofrece_mantenimiento:true,ofrece_calibracion:false,marcas_representadas:"Mindray, Dräger",categorias_equipo_sirve:"Ventiladores, Monitores, Anestesia",tiempo_respuesta_horas:48,cobertura_territorial:"Nacional",experiencia_anos:12,calificacion_proveedor:4.2,fecha_ultima_evaluacion:"2026-12-10",estado_proveedor:"Activo",motivo_suspension:"",creado_en:stamp,actualizado_en:stamp,creado_por:"00000000-0000-4000-8000-000000000001"},
      {id_proveedor:"b2c3d4e5-0000-4000-8000-abcdef123456",codigo_interno:"PRO-002",tipo_proveedor:"Laboratorio_calibracion",razon_social:"LABMET Bolivia",nombre_comercial:"LABMET",nit:"305112027",pais_origen:"Bolivia",contacto_principal_nombre:"Carlos Mamani",contacto_principal_cargo:"Director técnico",contacto_principal_telefono:"+591 720-45678",contacto_principal_email:"labmet@labmet.bo",telefono_empresa:"+591 2 2567890",email_empresa:"contacto@labmet.bo",pagina_web:"",direccion:"Zona Sur, calle 10",ciudad:"La Paz",departamento:"La Paz",registro_agemed:"AGEMED-LAB-2026-002",actividad_autorizada_agemed:"Calibración metrológica de equipos médicos",certificacion_iso_13485:false,certificacion_iso_9001:true,acreditacion_lab_calibracion:"IBMETRO-AC-2024-015",alcance_acreditacion:"Desfibriladores, bombas de infusión, monitores y oxímetros",representante_marca_certificado:false,fecha_vencimiento_certificaciones:"2027-06-30",ofrece_equipos_nuevos:false,ofrece_repuestos:false,ofrece_herramientas:false,ofrece_mantenimiento:false,ofrece_calibracion:true,marcas_representadas:"",categorias_equipo_sirve:"Equipos de diagnóstico y soporte vital",tiempo_respuesta_horas:24,cobertura_territorial:"Departamental",experiencia_anos:9,calificacion_proveedor:4.6,fecha_ultima_evaluacion:"2026-12-08",estado_proveedor:"Activo",motivo_suspension:"",creado_en:stamp,actualizado_en:stamp,creado_por:"00000000-0000-4000-8000-000000000001"},
      {id_proveedor:"c3d4e5f6-0000-4000-8000-abcdef123457",codigo_interno:"PRO-003",tipo_proveedor:"Proveedor_repuestos",razon_social:"Repuestos Médicos SCZ",nombre_comercial:"RM SCZ",nit:"401223019",pais_origen:"Bolivia",contacto_principal_nombre:"María Vaca",contacto_principal_cargo:"Gerente comercial",contacto_principal_telefono:"+591 731-99887",contacto_principal_email:"ventas@rm-scz.bo",telefono_empresa:"+591 3 3344556",email_empresa:"informacion@rm-scz.bo",pagina_web:"",direccion:"Av. San Martín N.º 88",ciudad:"Santa Cruz",departamento:"Santa Cruz",registro_agemed:"AGEMED-REP-2026-003",actividad_autorizada_agemed:"Comercialización de repuestos médicos",certificacion_iso_13485:false,certificacion_iso_9001:false,acreditacion_lab_calibracion:"",alcance_acreditacion:"",representante_marca_certificado:false,fecha_vencimiento_certificaciones:"2027-03-31",ofrece_equipos_nuevos:false,ofrece_repuestos:true,ofrece_herramientas:false,ofrece_mantenimiento:false,ofrece_calibracion:false,marcas_representadas:"Mindray, Welch Allyn",categorias_equipo_sirve:"Monitores, bombas y consumibles",tiempo_respuesta_horas:72,cobertura_territorial:"Municipal",experiencia_anos:7,calificacion_proveedor:3.5,fecha_ultima_evaluacion:"2026-12-05",estado_proveedor:"Activo",motivo_suspension:"",creado_en:stamp,actualizado_en:stamp,creado_por:"00000000-0000-4000-8000-000000000001"}
    ];
  }
  function load(){
    try{var p=JSON.parse(localStorage.getItem(SUP_KEY));suppliers=Array.isArray(p)&&p.length?p:seed();}catch(e){suppliers=seed();}
    try{var e=JSON.parse(localStorage.getItem(EV_KEY));evaluations=Array.isArray(e)?e:[];}catch(e){evaluations=[];}
    try{var c=JSON.parse(localStorage.getItem(CT_KEY));contracts=Array.isArray(c)?c:seedContracts();}catch(e){contracts=seedContracts();}
    contracts.forEach(function(c){if(!c.id_contrato)c.id_contrato=c.numero_contrato;});
    try{var savedContacts=JSON.parse(localStorage.getItem(CONTACT_KEY));contacts=Array.isArray(savedContacts)?savedContacts:seedContacts();}catch(e){contacts=seedContacts();}
    try{var savedDocs=JSON.parse(localStorage.getItem(DOC_KEY));contractDocs=Array.isArray(savedDocs)?savedDocs:[];}catch(e){contractDocs=[];}
    try{var savedSupplierDocs=JSON.parse(localStorage.getItem(SUPPLIER_DOC_KEY));supplierDocs=Array.isArray(savedSupplierDocs)?savedSupplierDocs:[];}catch(e){supplierDocs=[];}
    suppliers.forEach(function(s){
      var docs=supplierDocuments(s.id_proveedor);
      if(docs.length&&window.CMMSRutas){
        var routeRecord=supplierPathRecord(s),used=docs.map(function(d){return d.ruta_relativa?d.ruta_relativa.split("/").slice(-2).join("/"):"";});
        docs.forEach(function(d){if(!d.ruta_relativa){var path=window.CMMSRutas.buildDocPath("proveedor",routeRecord,d.type||"Documento",d.file_name||d.name,used);d.ruta_relativa=path.relativePath;d.subcarpeta=path.subfolder;used.push(path.relativePath);}});
        window.CMMSRutas.syncEntityMeta("proveedor",routeRecord,docs);
      }
    });
    contracts.forEach(function(c){
      var id=c.id_contrato||c.numero_contrato,docs=contractDocuments(id);
      if(docs.length&&window.CMMSRutas){
        var routeRecord=contractPathRecord(c),used=docs.map(function(d){return d.ruta_relativa?d.ruta_relativa.split("/").slice(-2).join("/"):"";});
        docs.forEach(function(d){if(!d.ruta_relativa){var path=window.CMMSRutas.buildDocPath("contrato",routeRecord,"Documento",d.name,used);d.ruta_relativa=path.relativePath;d.subcarpeta=path.subfolder;used.push(path.relativePath);}});
        window.CMMSRutas.syncEntityMeta("contrato",routeRecord,docs);
      }
    });
    saveAll(false);
  }
  function saveAll(sync){try{localStorage.setItem(SUP_KEY,JSON.stringify(suppliers));localStorage.setItem(EV_KEY,JSON.stringify(evaluations));localStorage.setItem(CT_KEY,JSON.stringify(contracts));localStorage.setItem(CONTACT_KEY,JSON.stringify(contacts));localStorage.setItem(DOC_KEY,JSON.stringify(contractDocs));localStorage.setItem(SUPPLIER_DOC_KEY,JSON.stringify(supplierDocs));return true;}catch(e){return false;}}
  function seedContacts(){
    return suppliers.filter(function(s){return s.contacto_principal_nombre;}).map(function(s){
      var cargo=s.contacto_principal_cargo||"";
      var role=/tecnic|ingenier|director/i.test(cargo)?"Gerencia Técnica":/gerent|administr/i.test(cargo)?"Gerencia Administrativa":"Ventas";
      return {id_contacto:uuid(),proveedor_id:s.id_proveedor,nombre:s.contacto_principal_nombre,cargo:cargo,tipo_contacto:role,notas_especialidad:"",telefono:s.contacto_principal_telefono||"",email:s.contacto_principal_email||"",es_principal:true};
    });
  }
  function seedContracts(){
    return [
      {numero_contrato:"CON-2026-001",tipo:"Mantenimiento externo",proveedor_id:suppliers[0]&&suppliers[0].id_proveedor,fecha_inicio:"2026-01-01",fecha_fin:"2026-12-31",estado:"Vigente",monto:85000},
      {numero_contrato:"CON-2026-002",tipo:"Calibración metrológica",proveedor_id:suppliers[1]&&suppliers[1].id_proveedor,fecha_inicio:"2026-03-01",fecha_fin:"2027-02-28",estado:"Vigente",monto:42000}
    ];
  }

  function supplierName(id){var s=suppliers.find(function(x){return x.id_proveedor===id;});return s?s.nombre_comercial||s.razon_social:"—";}
  function supplierContacts(id){return contacts.filter(function(c){return c.proveedor_id===id;});}
  function supplierDocuments(id){return supplierDocs.filter(function(d){return d.proveedor_id===id;});}
  function supplierPathRecord(s){return{codigo_interno:s.codigo_interno,nombre:s.nombre_comercial||s.razon_social,creado_en:s.creado_en||now()};}
  function certificationDays(s){
    var match=String(s.fecha_vencimiento_certificaciones||"").match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!match)return null;
    var y=Number(match[1]),m=Number(match[2])-1,d=Number(match[3]),target=Date.UTC(y,m,d),targetDate=new Date(target);
    if(targetDate.getUTCFullYear()!==y||targetDate.getUTCMonth()!==m||targetDate.getUTCDate()!==d)return null;
    var today=new Date(),todayUtc=Date.UTC(today.getFullYear(),today.getMonth(),today.getDate());
    return Math.round((target-todayUtc)/86400000);
  }
  function certificationBadge(s){
    var days=certificationDays(s);
    if(days!==null&&days<0)return '<span class="badge b-danger"><i></i>Cert. vencida</span>';
    if(days!==null&&days<=60)return '<span class="badge b-warn"><i></i>'+esc(days===0?"Vence hoy":"Vence en "+days+"d")+'</span>';
    return "";
  }
  function isAccreditedCalibrationLab(s){return(s.ofrece_calibracion===true||s.ofrece_calibracion==="true")&&String(s.acreditacion_lab_calibracion||"").trim()!=="";}
  function renderSupplierStats(){
    var total=suppliers.length,active=suppliers.filter(function(s){return s.estado_proveedor==="Activo";}).length,expiring=suppliers.filter(function(s){var days=certificationDays(s);return days!==null&&days>=0&&days<=90;}).length,labs=suppliers.filter(isAccreditedCalibrationLab).length,pct=total?Math.round(active*100/total):0;
    var cards=[
      {key:"all",title:"Total de Proveedores",value:total,sub:"registros en el catálogo",icon:"business",tone:""},
      {key:"active",title:"Activos",value:active,sub:pct+"% del catálogo",icon:"check_circle",tone:"success"},
      {key:"expiring",title:"Certificaciones por Vencer",value:expiring,sub:"requieren renovación",icon:"warning",tone:"warning"},
      {key:"labs",title:"Laboratorios Acreditados",value:labs,sub:"pueden calibrar herramientas",icon:"science",tone:"blue"}
    ];
    document.getElementById("supplierStats").innerHTML=cards.map(function(card){return'<button class="stat supplier-stat'+(quickFilter===card.key?" active":"")+'" type="button" data-supplier-quick="'+card.key+'" aria-pressed="'+(quickFilter===card.key)+'"><span class="stat-top"><span>'+card.title+'</span><span class="stat-icon supplier-stat-icon '+card.tone+'"><span class="ic material-symbols-rounded" aria-hidden="true">'+card.icon+'</span></span></span><span class="stat-value">'+card.value+'</span><span class="stat-sub">'+card.sub+'</span></button>';}).join("");
  }
  function applySupplierQuickFilter(key){
    quickFilter=key;
    ["supplierSearch","supplierTypeFilter","supplierCityFilter","supplierStateFilter","supplierDateFrom","supplierDateTo"].forEach(function(id){var el=document.getElementById(id);el.value="";});
    pagers.suppliers.reset();renderSuppliers();
  }
  function contactRoleClass(role){if(role==="Gerencia Comercial"||role==="Ventas")return"contact-role-commercial";if(role==="Gerencia Técnica"||role==="Soporte Técnico")return"contact-role-technical";if(role==="Gerencia Administrativa")return"contact-role-admin";return"b-gray";}
  function syncPrimaryContact(providerId){
    var linked=supplierContacts(providerId),primary=linked.find(function(c){return c.es_principal;})||linked[0];
    linked.forEach(function(c){c.es_principal=c===primary;});
    var supplier=suppliers.find(function(s){return s.id_proveedor===providerId;});if(!supplier)return;
    supplier.contacto_principal_nombre=primary?primary.nombre:"";
    supplier.contacto_principal_cargo=primary?primary.cargo:"";
    supplier.contacto_principal_telefono=primary?primary.telefono:"";
    supplier.contacto_principal_email=primary?primary.email:"";
  }
  function fillFilters(){
    var tv=document.getElementById("supplierTypeFilter"), cv=document.getElementById("supplierCityFilter"), sv=document.getElementById("supplierStateFilter");
    tv.innerHTML='<option value="">Todos los tipos</option>'+types.map(function(v){return'<option>'+esc(v)+"</option>";}).join("");
    var cities=[];suppliers.forEach(function(s){if(s.ciudad&&cities.indexOf(s.ciudad)<0)cities.push(s.ciudad);});
    cv.innerHTML='<option value="">Todas las ciudades</option>'+cities.map(function(v){return'<option>'+esc(v)+"</option>";}).join("");
    sv.innerHTML='<option value="">Todos los estados</option>'+states.map(function(v){return'<option>'+esc(v)+"</option>";}).join("");
    var cf=document.getElementById("contractSupplierFilter");if(cf)cf.innerHTML='<option value="">Todos los proveedores</option>'+suppliers.map(function(s){return'<option value="'+esc(s.id_proveedor)+'">'+esc(s.razon_social)+"</option>";}).join("");
  }
  function supplierActionStack(s,docCount,extraClass){
    var id=esc(s.id_proveedor);
    return "<div class=\"row-actions-stack"+(extraClass?" "+extraClass:"")+"\">" +
      "<div class=\"action-line\"><button class=\"icon-btn doc-action\" type=\"button\" data-sdocs=\"" + id + "\" title=\"Documentos: " + docCount + "\" aria-label=\"Documentos: " + docCount + "\"><span class=\"ic material-symbols-rounded\" aria-hidden=\"true\">attach_file</span>" + (docCount?"<span class=\"doc-badge\">" + docCount + "</span>":"") + "</button>" +
      "<button class=\"icon-btn\" type=\"button\" data-scontracts=\"" + id + "\" title=\"Ver contratos\" aria-label=\"Ver contratos asociados\"><span class=\"ic material-symbols-rounded\" aria-hidden=\"true\">description</span></button></div>" +
      "<div class=\"action-line\"><button class=\"icon-btn\" type=\"button\" data-sdetail=\"" + id + "\" title=\"Ver detalle\" aria-label=\"Ver detalle del proveedor\"><span class=\"ic material-symbols-rounded\" aria-hidden=\"true\">visibility</span></button>" +
      "<button class=\"icon-btn\" type=\"button\" data-sedit=\"" + id + "\" title=\"Editar\" aria-label=\"Editar proveedor\"><span class=\"ic material-symbols-rounded\" aria-hidden=\"true\">edit</span></button>" +
      "<button class=\"icon-btn danger\" type=\"button\" data-sdisable=\"" + id + "\" title=\"Dar de baja\" aria-label=\"Dar de baja proveedor\"><span class=\"ic material-symbols-rounded\" aria-hidden=\"true\">delete</span></button></div>" +
    "</div>";
  }
  function renderSuppliers(){
    var q=(document.getElementById("supplierSearch").value||"").toLowerCase(),type=document.getElementById("supplierTypeFilter").value,city=document.getElementById("supplierCityFilter").value,state=document.getElementById("supplierStateFilter").value,from=document.getElementById("supplierDateFrom").value,to=document.getElementById("supplierDateTo").value;
    var rows=suppliers.filter(function(s){var date=String(s.creado_en||"").slice(0,10),due=certificationDays(s);return(!type||s.tipo_proveedor===type)&&(!city||s.ciudad===city)&&(!state||s.estado_proveedor===state)&&(!from||date>=from)&&(!to||date<=to)&&(quickFilter!=="active"||s.estado_proveedor==="Activo")&&(quickFilter!=="expiring"||(due!==null&&due>=0&&due<=90))&&(quickFilter!=="labs"||isAccreditedCalibrationLab(s))&&(!q||[s.codigo_interno,s.razon_social,s.nombre_comercial,s.tipo_proveedor,s.ciudad,s.email_empresa,s.contacto_principal_nombre].join(" ").toLowerCase().indexOf(q)>=0);});
    renderSupplierStats();
    var countEl=document.getElementById("supplierResultCount");
    if(countEl)countEl.textContent=rows.length+" de "+suppliers.length+" proveedores";
    var tableCard=document.getElementById("suppliersTableCard");
    var cardGrid=document.getElementById("suppliersCardGrid");
    if(tableCard)tableCard.hidden=supplierViewMode!=="tabla";
    if(cardGrid)cardGrid.hidden=supplierViewMode!=="tarjetas";
    var visible=pageRows(rows,"suppliers");
    document.getElementById("suppliersTableBody").innerHTML=visible.length?visible.map(function(s){
      var cls=s.estado_proveedor==="Activo"?"b-ok":s.estado_proveedor==="Suspendido"?"b-danger":"b-warn",docCount=supplierDocuments(s.id_proveedor).length;
      return "<tr><td><b>"+esc(s.codigo_interno)+"</b></td><td><div class='eq-name'>"+esc(s.razon_social)+"</div><div class='eq-sub'>"+esc(s.nombre_comercial||"")+"</div></td><td>"+esc(s.tipo_proveedor)+"</td><td>"+esc(s.ciudad||"—")+"</td><td>"+esc(s.contacto_principal_telefono||s.telefono_empresa||"—")+"</td><td>"+esc(s.email_empresa||s.contacto_principal_email||"—")+"</td><td><span class='badge "+cls+"'>"+esc(s.estado_proveedor)+"</span>"+(certificationBadge(s)?'<div class="supplier-cert-badge">'+certificationBadge(s)+"</div>":"")+"</td><td>"+esc(s.tiempo_respuesta_horas||"—")+(s.tiempo_respuesta_horas&&s.tiempo_respuesta_horas>72?" <span class='badge b-warn'>Norma</span>":"")+"</td>"+
      "<td><button class=\"supplier-contact-count\" type=\"button\" data-contacts=\"" + esc(s.id_proveedor) + "\" aria-label=\"Ver " + supplierContacts(s.id_proveedor).length + " contactos\"><span class=\"ic material-symbols-rounded\">group</span>" + supplierContacts(s.id_proveedor).length + "</button></td>" +
      "<td class=\"td-actions\">"+supplierActionStack(s,docCount,"")+"</td></tr>";
    }).join(""):'<tr><td colspan="10"><div class="empty"><span class="ic material-symbols-rounded">apartment</span><h3>No hay proveedores</h3></div></td></tr>';
    if(cardGrid){
      cardGrid.innerHTML=visible.length?visible.map(function(s){
        var cls=s.estado_proveedor==="Activo"?"b-ok":s.estado_proveedor==="Suspendido"?"b-danger":"b-warn",docCount=supplierDocuments(s.id_proveedor).length,contactCount=supplierContacts(s.id_proveedor).length;
        return "<article class='rep-card'>"+
          "<div class='rep-card-head'><div><span class='rep-card-pn'>"+esc(s.codigo_interno)+"</span><h3>"+esc(s.razon_social)+"</h3></div><div class='supplier-card-state'><span class='badge "+cls+"'>"+esc(s.estado_proveedor)+"</span>"+(certificationBadge(s)?'<div class="supplier-cert-badge">'+certificationBadge(s)+"</div>":"")+"</div></div>"+
          "<dl class='rep-card-meta'>"+
            "<div><dt>Tipo / ciudad</dt><dd>"+esc(s.tipo_proveedor||"—")+" · "+esc(s.ciudad||"—")+"</dd></div>"+
            "<div><dt>Contacto</dt><dd>"+esc(s.contacto_principal_telefono||s.telefono_empresa||"—")+" · "+esc(s.email_empresa||s.contacto_principal_email||"—")+"</dd></div>"+
            "<div><dt>Respuesta</dt><dd>"+esc(s.tiempo_respuesta_horas||"—")+" h"+(s.tiempo_respuesta_horas&&s.tiempo_respuesta_horas>72?" <span class='badge b-warn'>Norma</span>":"")+"</dd></div>"+
          "</dl>"+
          "<div class='rep-card-bottom'><button class=\"supplier-contact-count\" type=\"button\" data-contacts=\""+esc(s.id_proveedor)+"\" aria-label=\"Ver "+contactCount+" contactos\"><span class=\"ic material-symbols-rounded\">group</span>"+contactCount+" contacto(s)</button></div>"+
          supplierActionStack(s,docCount,"rep-card-actions")+
        "</article>";
      }).join(""):'<div class="empty" style="grid-column:1/-1"><span class="ic material-symbols-rounded">apartment</span><h3>No hay proveedores</h3></div>';
    }
  }

  function input(field,label,type,required){
    var v=editingId&&supplierRecord()?supplierRecord()[field]:((field==="codigo_interno")?"PRO-"+String(suppliers.length+1).padStart(3,"0"):((field==="estado_proveedor")?"Activo":""));
    if(field==="certificacion_iso_13485"||field==="certificacion_iso_9001"||field==="representante_marca_certificado"||field.indexOf("ofrece_")===0)return '<div class="field"><label><input type="checkbox" id="'+field+'"'+(v?" checked":"")+'"> '+esc(label)+"</label></div>";
    if(type==="select"){var opts=field==="tipo_proveedor"?types:states;return '<div class="field"><label>'+esc(label)+(required?' <span class="req">*</span>':"")+'</label><select class="select" id="'+field+'">'+opts.map(function(o){return'<option'+(v===o?" selected":"")+'> '+esc(o)+"</option>";}).join("")+"</select></div>";}
    if(type==="textarea")return '<div class="field full"><label>'+esc(label)+'</label><textarea class="input" id="'+field+'" rows="3">'+esc(v||"")+"</textarea></div>";
    var kind=type||"text";return '<div class="field"><label>'+esc(label)+(required?' <span class="req">*</span>':"")+'</label><input class="input" id="'+field+'" type="'+kind+'" value="'+esc(v==null?"":v)+'"></div>';
  }
  function supplierRecord(){return editingId?suppliers.find(function(s){return s.id_proveedor===editingId;}):null;}
  function fillForm(){
    var i=document.getElementById("supplierIdentification"),c=document.getElementById("supplierContact"),cert=document.getElementById("supplierCertifications"),ser=document.getElementById("supplierServices"),per=document.getElementById("supplierPerformance"),aud=document.getElementById("supplierAudit");
    i.innerHTML=input("codigo_interno","Código interno","text",true)+input("tipo_proveedor","Tipo de proveedor","select",true)+input("razon_social","Razón social","text",true)+input("nombre_comercial","Nombre comercial")+input("nit","NIT")+input("pais_origen","País de origen");
    c.innerHTML=input("contacto_principal_nombre","Nombre del contacto","text",true)+input("contacto_principal_cargo","Cargo")+input("contacto_principal_telefono","Teléfono del contacto","text",true)+input("contacto_principal_email","Email del contacto","email")+input("telefono_empresa","Teléfono empresa")+input("email_empresa","Email empresa","email")+input("pagina_web","Página web")+input("direccion","Dirección")+input("ciudad","Ciudad")+input("departamento","Departamento");
    cert.innerHTML=input("registro_agemed","Registro AGEMED")+input("actividad_autorizada_agemed","Actividad autorizada AGEMED")+input("certificacion_iso_13485","ISO 13485","checkbox")+input("certificacion_iso_9001","ISO 9001","checkbox")+input("acreditacion_lab_calibracion","Acreditación laboratorio")+input("alcance_acreditacion","Alcance de acreditación","textarea")+input("representante_marca_certificado","Representante de marca certificado","checkbox")+input("fecha_vencimiento_certificaciones","Fecha vencimiento","date");
    ser.innerHTML=input("ofrece_equipos_nuevos","Ofrece equipos nuevos","checkbox")+input("ofrece_repuestos","Ofrece repuestos","checkbox")+input("ofrece_herramientas","Ofrece herramientas","checkbox")+input("ofrece_mantenimiento","Ofrece mantenimiento","checkbox")+input("ofrece_calibracion","Ofrece calibración","checkbox")+input("marcas_representadas","Marcas representadas","textarea")+input("categorias_equipo_sirve","Categorías de equipos","textarea");
    per.innerHTML=input("tiempo_respuesta_horas","Tiempo de respuesta (horas)","number")+input("cobertura_territorial","Cobertura territorial")+input("experiencia_anos","Experiencia (años)","number")+input("calificacion_proveedor","Calificación (1-5)","number")+input("fecha_ultima_evaluacion","Última evaluación","date")+input("estado_proveedor","Estado","select",true)+input("motivo_suspension","Motivo de suspensión","textarea");
    aud.innerHTML=input("creado_en","Creado en","text")+input("actualizado_en","Actualizado en","text")+input("creado_por","Creado por","text");
  }
  function openSupplier(id){
    editingId=id||null;
    var s=supplierRecord();
    document.getElementById("supplierModalTitle").textContent=s?"Editar Proveedor":"Nuevo Proveedor";
    fillForm();
    if(!s){var stamp=now();document.getElementById("creado_en").value=stamp;document.getElementById("actualizado_en").value=stamp;document.getElementById("creado_por").value="00000000-0000-4000-8000-000000000001";}
    document.getElementById("supplierSave").hidden=false;
    var ov=document.getElementById("supplierOverlay");ov.classList.add("open");ov.setAttribute("aria-hidden","false");
    syncBodyScroll();
  }
  function closeSupplier(){document.getElementById("supplierOverlay").classList.remove("open");document.getElementById("supplierOverlay").setAttribute("aria-hidden","true");editingId=null;syncBodyScroll();}
  function supplierDetailGroups(s){
    var groups=[
      ["Identificación",[["Código interno","codigo_interno"],["Tipo de proveedor","tipo_proveedor"],["Razón social","razon_social"],["Nombre comercial","nombre_comercial"],["NIT","nit"],["País de origen","pais_origen"]]],
      ["Contacto",[["Contacto principal","contacto_principal_nombre"],["Cargo","contacto_principal_cargo"],["Teléfono principal","contacto_principal_telefono"],["Email principal","contacto_principal_email"],["Teléfono empresa","telefono_empresa"],["Email empresa","email_empresa"],["Página web","pagina_web"],["Dirección","direccion"],["Ciudad","ciudad"],["Departamento","departamento"]]],
      ["Certificaciones y acreditaciones",[["Registro AGEMED","registro_agemed"],["Actividad autorizada","actividad_autorizada_agemed"],["ISO 13485","certificacion_iso_13485"],["ISO 9001","certificacion_iso_9001"],["Acreditación de laboratorio","acreditacion_lab_calibracion"],["Alcance de acreditación","alcance_acreditacion"],["Representante certificado","representante_marca_certificado"],["Vencimiento de certificaciones","fecha_vencimiento_certificaciones"]]],
      ["Servicios y alcance",[["Equipos nuevos","ofrece_equipos_nuevos"],["Repuestos","ofrece_repuestos"],["Herramientas","ofrece_herramientas"],["Mantenimiento","ofrece_mantenimiento"],["Calibración","ofrece_calibracion"],["Marcas representadas","marcas_representadas"],["Categorías de equipos","categorias_equipo_sirve"]]],
      ["Desempeño y comercial",[["Tiempo de respuesta (h)","tiempo_respuesta_horas"],["Cobertura territorial","cobertura_territorial"],["Experiencia (años)","experiencia_anos"],["Calificación","calificacion_proveedor"],["Última evaluación","fecha_ultima_evaluacion"],["Estado","estado_proveedor"],["Motivo de suspensión","motivo_suspension"]]],
      ["Auditoría",[["Creado en","creado_en"],["Actualizado en","actualizado_en"],["Creado por","creado_por"]]]
    ];
    return groups.map(function(group){
      var rows=group[1].map(function(field){
        var value=s[field[1]];
        if(value===true)value="Sí";else if(value===false)value="No";
        if(value==null||value==="")value="—";
        return "<div class='detail-row'><dt>"+esc(field[0])+"</dt><dd>"+esc(value)+"</dd></div>";
      }).join("");
      return "<section class='detail-group'><h4>"+esc(group[0])+"</h4><dl>"+rows+"</dl></section>";
    }).join("");
  }
  function supplierActiveLinkCounts(s){
    function loadArray(key){
      try{var value=JSON.parse(localStorage.getItem(key)||"[]");return Array.isArray(value)?value:[];}catch(e){return[];}
    }
    var names=[s.razon_social,s.nombre_comercial].filter(Boolean).map(function(v){return String(v).trim().toLowerCase();});
    var equipos=loadArray("cmms_biomedico_equipos_v1").filter(function(e){
      var providerValues=[e.proveedor_id,e.proveedor,e.fabricante,e.nombre_fabricante,e.marca].map(function(v){return String(v==null?"":v).trim().toLowerCase();});
      return providerValues.indexOf(String(s.id_proveedor).toLowerCase())>=0||providerValues.some(function(v){return names.indexOf(v)>=0});
    }).length;
    var repuestos=loadArray("cmms_biomedico_repuestos_v1").filter(function(r){
      var providerValues=[r.proveedor_id,r.proveedor_id_alternativo,r.proveedor,r.fabricante].map(function(v){return String(v==null?"":v).trim().toLowerCase();});
      return providerValues.indexOf(String(s.id_proveedor).toLowerCase())>=0||providerValues.some(function(v){return names.indexOf(v)>=0});
    }).length;
    var herramientas=loadArray("cmms_biomedico_herramientas_v1");
    var calibraciones=loadArray("cmms_biomedico_calibraciones_v1");
    var toolCal=0;
    herramientas.forEach(function(t){
      var values=[t.laboratorio_calibracion_id,t.proveedor_id,t.laboratorio_calibracion,t.fabricante,t.marca].map(function(v){return String(v==null?"":v).trim().toLowerCase();});
      if(values.indexOf(String(s.id_proveedor).toLowerCase())>=0||values.some(function(v){return names.indexOf(v)>=0}))toolCal++;
    });
    calibraciones.forEach(function(c){
      var values=[c.id_laboratorio,c.id_proveedor,c.laboratorio,c.nombre_laboratorio,c.proveedor].map(function(v){return String(v==null?"":v).trim().toLowerCase();});
      if(values.indexOf(String(s.id_proveedor).toLowerCase())>=0||values.some(function(v){return names.indexOf(v)>=0}))toolCal++;
    });
    var contratos=contracts.filter(function(c){return c.proveedor_id===s.id_proveedor||String(c.proveedor_id||"")===String(s.id_proveedor);}).length;
    return {equipos:equipos,repuestos:repuestos,herramientasCalibraciones:toolCal,contratos:contratos};
  }

  function supplierActiveLinks(s){
    var counts=supplierActiveLinkCounts(s);
    var counters=[
      ["Equipos vinculados",counts.equipos,"handyman"],
      ["Repuestos en catálogo",counts.repuestos,"inventory_2"],
      ["Herramientas / Calibraciones",counts.herramientasCalibraciones,"verified"],
      ["Contratos asociados",counts.contratos,"description"]
    ];
    return '<section class="detail-group supplier-link-summary"><h4>Vinculación Activa en el Sistema</h4><div class="supplier-link-grid">'+counters.map(function(item){
      return '<article><span class="material-symbols-rounded" aria-hidden="true">'+item[2]+'</span><b>'+item[1]+'</b><small>'+esc(item[0])+'</small></article>';
    }).join("")+'</div></section>';
  }

  function openSupplierDetail(id){
    var supplier=suppliers.find(function(s){return s.id_proveedor===id;});if(!supplier)return;
    supplierDetailId=id;
    document.getElementById("supplierDetailTitle").textContent=supplier.nombre_comercial||supplier.razon_social||"Proveedor";
    document.getElementById("supplierDetailSub").textContent=(supplier.codigo_interno||"Sin código")+" · "+(supplier.estado_proveedor||"");
    document.getElementById("supplierDetailBody").innerHTML=supplierActiveLinks(supplier)+supplierDetailGroups(supplier);
    setDrawer("supplierDetailDrawerOverlay",true);
  }
  function closeSupplierDetail(){setDrawer("supplierDetailDrawerOverlay",false);supplierDetailId=null;}
  function collect(){
    var s=supplierRecord()||{};var ids=["codigo_interno","tipo_proveedor","razon_social","nombre_comercial","nit","pais_origen","contacto_principal_nombre","contacto_principal_cargo","contacto_principal_telefono","contacto_principal_email","telefono_empresa","email_empresa","pagina_web","direccion","ciudad","departamento","registro_agemed","actividad_autorizada_agemed","acreditacion_lab_calibracion","alcance_acreditacion","fecha_vencimiento_certificaciones","marcas_representadas","categorias_equipo_sirve","tiempo_respuesta_horas","cobertura_territorial","experiencia_anos","calificacion_proveedor","fecha_ultima_evaluacion","estado_proveedor","motivo_suspension","creado_en","actualizado_en","creado_por"];
    ids.forEach(function(id){var el=document.getElementById(id);if(el)s[id]=el.value.trim?el.value.trim():el.value;});
    ["certificacion_iso_13485","certificacion_iso_9001","representante_marca_certificado","ofrece_equipos_nuevos","ofrece_repuestos","ofrece_herramientas","ofrece_mantenimiento","ofrece_calibracion"].forEach(function(id){var el=document.getElementById(id);if(el)s[id]=el.checked;});
    s.tiempo_respuesta_horas=s.tiempo_respuesta_horas===""?null:Number(s.tiempo_respuesta_horas)||null;s.experiencia_anos=s.experiencia_anos===""?null:Number(s.experiencia_anos)||null;s.calificacion_proveedor=s.calificacion_proveedor===""?null:Number(s.calificacion_proveedor)||null;
    return s;
  }
  function saveSupplier(){
    var s=collect();var required=[["codigo_interno","Código interno"],["tipo_proveedor","Tipo"],["razon_social","Razón social"],["contacto_principal_nombre","Contacto principal"],["contacto_principal_telefono","Teléfono"]];
    for(var i=0;i<required.length;i++){if(!String(s[required[i][0]]||"").trim()){toast(required[i][1]+" es obligatorio");return;}}
    if(suppliers.some(function(x){return x.codigo_interno===s.codigo_interno&&x.id_proveedor!==editingId;})){toast("El código interno ya existe");return;}
    if(s.nit&&suppliers.some(function(x){return x.nit&&x.nit===s.nit&&x.id_proveedor!==editingId;})){toast("El NIT ya está registrado");return;}
    if(s.tipo_proveedor==="Laboratorio_calibracion"&&!s.acreditacion_lab_calibracion){toast("La acreditación de laboratorio es obligatoria");return;}
    if(s.estado_proveedor==="Suspendido"&&!s.motivo_suspension){toast("El motivo de suspensión es obligatorio");return;}
    if(s.tiempo_respuesta_horas!==null&&(s.tiempo_respuesta_horas<=0)){toast("El tiempo de respuesta debe ser positivo");return;}
    if(s.calificacion_proveedor!==null&&(s.calificacion_proveedor<1||s.calificacion_proveedor>5)){toast("La calificación debe estar entre 1 y 5");return;}
    var wasEditing=!!editingId;
    var stamp=now();if(!wasEditing){s.id_proveedor=uuid();s.creado_en=s.creado_en||stamp;s.creado_por=s.creado_por||"00000000-0000-4000-8000-000000000001";suppliers.push(s);}else{var old=supplierRecord();Object.keys(s).forEach(function(k){old[k]=s[k];});s=old;}s.actualizado_en=stamp;saveAll();closeSupplier();fillFilters();renderSuppliers();renderEvaluations();renderContracts();toast(wasEditing?"Proveedor actualizado":"Proveedor creado");
  }

  function renderEvaluations(){
    var q=(document.getElementById("evaluationSearch").value||"").toLowerCase(),status=document.getElementById("evaluationStateFilter").value,from=document.getElementById("evaluationDateFrom").value,to=document.getElementById("evaluationDateTo").value;
    var filtered=evaluations.filter(function(e){var date=String(e.fecha||"").slice(0,10),level=scoreLevel(Number(e.calificacion)||0);return(!status||level===status)&&(!from||date>=from)&&(!to||date<=to)&&(!q||[supplierName(e.proveedor_id),e.evaluador,e.observaciones].join(" ").toLowerCase().indexOf(q)>=0);}).slice().sort(function(a,b){return String(b.fecha).localeCompare(String(a.fecha));});
    var visible=pageRows(filtered,"evaluations");
    document.getElementById("evaluationsTableBody").innerHTML=visible.length?visible.map(function(e){var n=Number(e.calificacion)||0,level=scoreLevel(n),cls=level==="optimal"?"b-ok":level==="acceptable"?"b-warn":"b-danger",label=level==="optimal"?"Óptimo":level==="acceptable"?"Aceptable":"Crítico";return"<tr><td><span class='mono'>"+esc(fmtDate(e.fecha))+"</span></td><td>"+esc(supplierName(e.proveedor_id))+"</td><td><b class='mono'>"+n.toFixed(2)+"</b></td><td><span class='badge "+cls+"'>"+label+"</span></td><td>"+esc(e.evaluador||"Administrador")+"</td><td>"+esc(e.observaciones||"—")+"</td></tr>";}).join(""):'<tr><td colspan="6"><div class="empty"><span class="ic material-symbols-rounded">star</span><h3>Sin evaluaciones registradas</h3></div></td></tr>';
  }
  function openEvaluation(){document.getElementById("evalDate").value=new Date().toISOString().slice(0,10);document.getElementById("evalObservations").value="";document.getElementById("evaluationSupplier").innerHTML=suppliers.map(function(s){return'<option value="'+esc(s.id_proveedor)+'">'+esc(s.razon_social)+"</option>";}).join("");var ov=document.getElementById("evaluationOverlay");ov.classList.add("open");ov.setAttribute("aria-hidden","false");syncBodyScroll();}
  function closeEvaluation(){var ov=document.getElementById("evaluationOverlay");ov.classList.remove("open");ov.setAttribute("aria-hidden","true");syncBodyScroll();}
  function saveEvaluation(){var vals=["evalQuality","evalTime","evalPrice","evalSupport"].map(function(id){return Number(document.getElementById(id).value)||0;});if(vals.some(function(v){return v<1||v>5;})){toast("Todos los criterios deben estar entre 1 y 5");return;}var cal=(vals[0]*0.4)+(vals[1]*0.3)+(vals[2]*0.2)+(vals[3]*0.1);evaluations.push({id_evaluacion:uuid(),proveedor_id:document.getElementById("evaluationSupplier").value,fecha:document.getElementById("evalDate").value,calificacion:cal,evaluador:"Administrador",observaciones:document.getElementById("evalObservations").value.trim()});var s=suppliers.find(function(x){return x.id_proveedor===document.getElementById("evaluationSupplier").value;});var markedCritical=false;if(s){s.calificacion_proveedor=cal;s.fecha_ultima_evaluacion=document.getElementById("evalDate").value;if(cal<2.5&&window.confirm("La calificación promedio ("+cal.toFixed(2)+") está en nivel Crítico (< 2.5). ¿Deseas pasar al proveedor a estado 'En_evaluacion'?")){s.estado_proveedor="En_evaluacion";markedCritical=true;}}saveAll();closeEvaluation();renderSuppliers();renderEvaluations();toast(markedCritical?"Proveedor marcado En evaluación por desempeño crítico":"Evaluación registrada");}
  function openEvaluationSettings(){document.getElementById("acceptableThreshold").value=thresholds.acceptable;document.getElementById("optimalThreshold").value=thresholds.optimal;var ov=document.getElementById("evaluationSettingsOverlay");ov.classList.add("open");ov.setAttribute("aria-hidden","false");syncBodyScroll();}
  function closeEvaluationSettings(){var ov=document.getElementById("evaluationSettingsOverlay");ov.classList.remove("open");ov.setAttribute("aria-hidden","true");syncBodyScroll();}
  function saveEvaluationSettings(){var acceptable=Number(document.getElementById("acceptableThreshold").value),optimal=Number(document.getElementById("optimalThreshold").value);if(!Number.isFinite(acceptable)||!Number.isFinite(optimal)||acceptable<1||optimal>5||acceptable>=optimal){toast("El límite Aceptable debe ser menor que el límite Óptimo, entre 1 y 5");return;}var updated={acceptable:acceptable,optimal:optimal};try{localStorage.setItem(THRESHOLD_KEY,JSON.stringify(updated));}catch(e){toast("No se pudieron guardar los límites en este navegador");return;}thresholds=updated;closeEvaluationSettings();renderThresholdLegend();renderEvaluations();toast("Límites del semáforo actualizados");}

  function renderContactCards(){
    var supplier=suppliers.find(function(s){return s.id_proveedor===activeSupplierId;});
    var list=supplierContacts(activeSupplierId);
    document.getElementById("contactsDrawerTitle").textContent="Contactos de "+(supplier?supplier.nombre_comercial||supplier.razon_social:"Proveedor");
    document.getElementById("contactsDrawerSub").textContent=list.length+" contacto(s) asociado(s)";
    document.getElementById("supplierContactCards").innerHTML=list.length?list.map(function(c){
      return '<article class="contact-card'+(c.es_principal?" primary":"")+'">'+
        '<div class="contact-card-top"><div><div class="contact-card-name">'+esc(c.nombre)+(c.es_principal?' <span class="material-symbols-rounded" title="Contacto principal" style="color:var(--warning);font-size:17px;vertical-align:-3px">star</span>':"")+'</div>'+
        '<div class="contact-card-title">'+esc(c.cargo||"Cargo no especificado")+'</div></div>'+
        '<div class="contact-card-actions"><button class="icon-btn" type="button" data-edit-contact="'+esc(c.id_contacto)+'" title="Editar contacto"><span class="ic material-symbols-rounded">edit</span></button><button class="icon-btn danger" type="button" data-delete-contact="'+esc(c.id_contacto)+'" title="Eliminar contacto"><span class="ic material-symbols-rounded">delete</span></button></div></div>'+
        '<div style="margin-top:7px"><span class="badge '+contactRoleClass(c.tipo_contacto)+'">'+esc(c.tipo_contacto||"Otro")+'</span></div>'+
        (c.notas_especialidad?'<div class="contact-card-notes">'+esc(c.notas_especialidad)+'</div>':"")+
        '<div class="contact-card-details">'+(c.telefono?'<a href="tel:'+esc(c.telefono)+'"><span class="material-symbols-rounded" style="font-size:14px;vertical-align:-2px">call</span> '+esc(c.telefono)+'</a>':"")+
        (c.email?'<a href="mailto:'+esc(c.email)+'"><span class="material-symbols-rounded" style="font-size:14px;vertical-align:-2px">mail</span> '+esc(c.email)+'</a>':"")+"</div></article>";
    }).join(""):'<div class="empty"><span class="ic material-symbols-rounded">group</span><h3>Sin contactos asociados</h3><p>Agregue un contacto para este proveedor.</p></div>';
  }
  function openContacts(id){activeSupplierId=id;renderContactCards();setDrawer("contactsDrawerOverlay",true);}
  function closeContacts(){setDrawer("contactsDrawerOverlay",false);}
  function openContactForm(id){
    editingContactId=id||null;var c=id?contacts.find(function(x){return x.id_contacto===id;}):null;
    document.getElementById("contactFormTitle").textContent=c?"Editar Contacto":"Agregar Contacto";
    document.getElementById("contactSupplierLabel").textContent=supplierName(activeSupplierId);
    document.getElementById("contactName").value=c?c.nombre:"";
    document.getElementById("contactRole").value=c?c.cargo:"";
    document.getElementById("contactType").value=c?c.tipo_contacto:"Ventas";
    document.getElementById("contactNotes").value=c?c.notas_especialidad:"";
    document.getElementById("contactPhone").value=c?c.telefono:"";
    document.getElementById("contactEmail").value=c?c.email:"";
    document.getElementById("contactPrimary").checked=c?!!c.es_principal:supplierContacts(activeSupplierId).length===0;
    var ov=document.getElementById("contactFormOverlay");ov.classList.add("open");ov.setAttribute("aria-hidden","false");syncBodyScroll();
  }
  function closeContactForm(){var ov=document.getElementById("contactFormOverlay");ov.classList.remove("open");ov.setAttribute("aria-hidden","true");editingContactId=null;syncBodyScroll();}
  function saveContact(){
    var name=document.getElementById("contactName").value.trim();if(!name){toast("El nombre del contacto es obligatorio");return;}
    var isPrimary=document.getElementById("contactPrimary").checked;
    var c={id_contacto:editingContactId||uuid(),proveedor_id:activeSupplierId,nombre:name,cargo:document.getElementById("contactRole").value.trim(),tipo_contacto:document.getElementById("contactType").value,notas_especialidad:document.getElementById("contactNotes").value.trim(),telefono:document.getElementById("contactPhone").value.trim(),email:document.getElementById("contactEmail").value.trim(),es_principal:isPrimary};
    if(isPrimary)contacts.forEach(function(x){if(x.proveedor_id===activeSupplierId)x.es_principal=false;});
    var idx=contacts.findIndex(function(x){return x.id_contacto===editingContactId;});if(idx>=0)contacts[idx]=c;else contacts.push(c);
    syncPrimaryContact(activeSupplierId);saveAll();closeContactForm();renderContactCards();renderSuppliers();toast(idx>=0?"Contacto actualizado":"Contacto agregado");
  }
  function deleteContact(id){
    var c=contacts.find(function(x){return x.id_contacto===id;});if(!c)return;
    if(!window.confirm("¿Eliminar el contacto "+c.nombre+"?"))return;
    contacts=contacts.filter(function(x){return x.id_contacto!==id;});syncPrimaryContact(activeSupplierId);saveAll();renderContactCards();renderSuppliers();toast("Contacto eliminado");
  }

  function openSupplierDocuments(id){
    var s=suppliers.find(function(x){return x.id_proveedor===id;});if(!s)return;
    if(!window.GestorDocumentos){toast("El gestor de documentos no está disponible");return;}
    window.GestorDocumentos.open({
      eyebrow:"Documentos del proveedor",
      title:s.nombre_comercial||s.razon_social||"Proveedor",
      subtitle:function(count){return(s.codigo_interno||"Sin código")+" · "+count+" documento(s)";},
      folder:"uploads/PROVEEDORES/"+(s.codigo_interno||s.id_proveedor),
      documents:function(){return supplierDocuments(id);},
      id:"id_documento",name:"name",type:"type",mime:"mime",size:"size",
      date:function(doc){return fmtDate(doc.uploaded_at);},path:"ruta_relativa",
      accept:".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.png,.jpg,.jpeg,.webp",
      types:["Certificación","Registro AGEMED","Catálogo","Garantía","Otro"],
      customName:true,multiple:true,maxBytes:1.2*1024*1024,
      uploadHelp:"Certificaciones, registro AGEMED, catálogos y garantías. Hasta 1,2 MB por archivo.",
      onError:toast,
      onUpload:function(files,formData){uploadSupplierDocuments(files,formData,s);},
      onView:viewSupplierDocument,
      onDownload:downloadSupplierDocument,
      onPath:function(doc){var path=doc.ruta_relativa||"";if(path&&navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(path).then(function(){toast("Ruta copiada: "+path);}).catch(function(){toast("Ruta: "+path);});else toast(path||"El documento no tiene ruta registrada");},
      onDelete:deleteSupplierDocument
    });
  }
  function uploadSupplierDocuments(files,formData,s){
    if(!files||!files.length||!s)return;
    var customName=formData.type==="Otro"?String(formData.customName||"").trim():"";
    if(formData.type==="Otro"&&!customName){toast("Escribe un nombre personalizado para el documento");return;}
    Array.prototype.forEach.call(files,function(file){
      if(file.size>1.2*1024*1024){toast("El archivo "+file.name+" supera el límite de 1,2 MB");return;}
      var reader=new FileReader();
      reader.onload=function(event){
        var existing=supplierDocuments(s.id_proveedor),used=existing.map(function(doc){return doc.ruta_relativa?doc.ruta_relativa.split("/").slice(-2).join("/"):"";});
        var path=window.CMMSRutas?window.CMMSRutas.buildDocPath("proveedor",supplierPathRecord(s),formData.type,file.name,used):null;
        var doc={id_documento:uuid(),proveedor_id:s.id_proveedor,name:customName||file.name,file_name:file.name,type:formData.type,mime:file.type||"",size:file.size,uploaded_at:now(),url:event.target.result,ruta_relativa:path?path.relativePath:"",subcarpeta:path?path.subfolder:"DOC"};
        supplierDocs.unshift(doc);
        if(!saveAll()){supplierDocs.shift();toast("No hay espacio disponible para guardar el documento");return;}
        if(window.CMMSRutas)window.CMMSRutas.syncEntityMeta("proveedor",supplierPathRecord(s),supplierDocuments(s.id_proveedor));
        renderSuppliers();
        if(window.GestorDocumentos)window.GestorDocumentos.refresh();
        toast("Documento agregado al proveedor");
      };
      reader.onerror=function(){toast("No se pudo leer el archivo "+file.name);};
      reader.readAsDataURL(file);
    });
  }
  function viewSupplierDocument(doc){
    if(!doc||!doc.url){toast("No hay contenido disponible para este documento");return;}
    var win=window.open(doc.url,"_blank");if(win)win.opener=null;else toast("El navegador bloqueó la nueva pestaña");
  }
  function downloadSupplierDocument(doc){
    if(!doc||!doc.url){toast("No hay contenido descargable para este documento");return;}
    var link=document.createElement("a");link.href=doc.url;link.download=doc.file_name||doc.name||"documento";document.body.appendChild(link);link.click();link.remove();
  }
  function deleteSupplierDocument(doc){
    if(!doc||!window.confirm("¿Eliminar el documento "+doc.name+"?"))return;
    var index=supplierDocs.findIndex(function(item){return item.id_documento===doc.id_documento;});if(index<0)return;
    var previous=supplierDocs;supplierDocs=supplierDocs.filter(function(item){return item.id_documento!==doc.id_documento;});
    if(!saveAll()){supplierDocs=previous;toast("No hay espacio disponible para actualizar los documentos");return;}
    var owner=suppliers.find(function(item){return item.id_proveedor===doc.proveedor_id;});
    if(owner&&window.CMMSRutas)window.CMMSRutas.syncEntityMeta("proveedor",supplierPathRecord(owner),supplierDocuments(owner.id_proveedor));
    renderSuppliers();if(window.GestorDocumentos)window.GestorDocumentos.refresh();toast("Documento eliminado");
  }

  function contractDocuments(id){return contractDocs.filter(function(d){return d.contrato_id===id;});}
  function contractPathRecord(contract){
    return {codigo_interno:contract.id_contrato||contract.numero_contrato,nombre:contract.numero_contrato+"_"+(contract.tipo||"Contrato"),creado_en:contract.fecha_inicio||now()};
  }
  function renderContractDocuments(){
    var list=contractDocuments(activeContractId);
    var badge=document.getElementById("contractDrawerDocCount");
    badge.textContent=list.length?String(list.length):"";badge.classList.toggle("is-zero",list.length===0);badge.hidden=list.length===0;
    badge.parentElement.setAttribute("aria-label","Documentos del contrato: "+list.length);
    badge.parentElement.title="Documentos del contrato ("+list.length+")";
    document.getElementById("contractDocumentsList").innerHTML=list.length?'<div class="doc-list">'+list.map(function(d){
      var isPdf=/pdf/i.test(d.type)||/\.pdf$/i.test(d.name),isImage=/image/i.test(d.type)||/\.(png|jpe?g|gif|webp)$/i.test(d.name);
      var icon=isPdf?"picture_as_pdf":isImage?"image":"description";
      return '<div class="contract-document-row"><div class="contract-document-icon"><span class="material-symbols-rounded">'+icon+'</span></div><div class="contract-document-main"><div class="contract-document-name">'+esc(d.name)+'</div><div class="contract-document-meta">'+esc(d.size_label)+" · "+esc(fmtDate(d.uploaded_at))+'</div></div></div>';
    }).join("")+'</div>':'<div class="empty" style="padding:18px 12px"><span class="ic material-symbols-rounded">attach_file</span><h3>Sin documentos</h3></div>';
  }
  function openContract(id){
    activeContractId=id;var c=contracts.find(function(x){return x.id_contrato===id||x.numero_contrato===id;});if(!c)return;
    if(!c.id_contrato)c.id_contrato=c.numero_contrato;
    document.getElementById("contractDrawerTitle").textContent=c.numero_contrato||"Contrato";
    document.getElementById("contractDrawerSupplier").textContent=supplierName(c.proveedor_id);
    var values=[["Tipo",c.tipo],["Proveedor",supplierName(c.proveedor_id)],["Fecha inicio",fmtDate(c.fecha_inicio)],["Fecha fin",fmtDate(c.fecha_fin)],["Estado",c.estado],["Monto","Bs. "+Number(c.monto||0).toLocaleString("es-BO")]];
    document.getElementById("contractDetailContent").innerHTML='<div class="contract-detail-grid">'+values.map(function(v){return'<div class="contract-detail-item"><span>'+esc(v[0])+'</span><b>'+esc(v[1]||"—")+'</b></div>';}).join("")+"</div>";
    setDrawer("contractDrawerOverlay",true);
  }
  function closeContract(){setDrawer("contractDrawerOverlay",false);activeContractId=null;}
  function openContractDocuments(id){
    var c=contracts.find(function(x){return x.id_contrato===id||x.numero_contrato===id;});if(!c)return;
    var contractId=c.id_contrato||c.numero_contrato;
    window.GestorDocumentos.open({
      eyebrow:"Documentos del contrato",
      title:c.numero_contrato||"Contrato",
      subtitle:function(count){return supplierName(c.proveedor_id)+" · "+count+" documento(s)";},
      folder:"uploads/CONTRATOS/"+(c.numero_contrato||c.id_contrato),
      documents:function(){return contractDocuments(contractId);},
      id:"id_documento",name:"name",type:"type",mime:"type",size:"size",
      date:function(doc){return fmtDate(doc.uploaded_at);},path:"ruta_relativa",
      accept:".pdf,.doc,.docx,.png,.jpg,.jpeg,.gif,.webp",multiple:true,maxBytes:1.2*1024*1024,
      uploadHelp:"PDF, Word e imágenes. Hasta 1,2 MB por archivo. Los archivos se guardan en este navegador.",
      onError:toast,
      onUpload:function(files){uploadContractFiles(files,contractId);},
      onView:viewContractDocument,
      onDownload:downloadContractDocument,
      onPath:function(doc){var path=doc.ruta_relativa||"";if(path&&navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(path).then(function(){toast("Ruta copiada: "+path);}).catch(function(){toast("Ruta: "+path);});else toast(path||"El documento no tiene ruta registrada");},
      onDelete:function(doc){deleteContractDocument(doc.id_documento);}
    });
  }
  function openContractEdit(id){
    var c=contracts.find(function(x){return x.id_contrato===id||x.numero_contrato===id;});if(!c)return;activeContractId=c.id_contrato||c.numero_contrato;
    document.getElementById("editContractNumber").value=c.numero_contrato||"";document.getElementById("editContractType").value=c.tipo||"";
    document.getElementById("editContractStart").value=c.fecha_inicio||"";document.getElementById("editContractEnd").value=c.fecha_fin||"";
    document.getElementById("editContractStatus").value=c.estado||"Vigente";document.getElementById("editContractAmount").value=c.monto==null?"":c.monto;
    var ov=document.getElementById("contractEditOverlay");ov.classList.add("open");ov.setAttribute("aria-hidden","false");syncBodyScroll();
  }
  function closeContractEdit(){var ov=document.getElementById("contractEditOverlay");ov.classList.remove("open");ov.setAttribute("aria-hidden","true");syncBodyScroll();}
  function saveContractEdit(){
    var c=contracts.find(function(x){return x.id_contrato===activeContractId||x.numero_contrato===activeContractId;});if(!c)return;
    var number=document.getElementById("editContractNumber").value.trim(),type=document.getElementById("editContractType").value.trim();
    if(!number||!type){toast("Complete el número y tipo de contrato");return;}
    if(contracts.some(function(x){return x!==c&&x.numero_contrato===number;})){toast("El número de contrato ya existe");return;}
    c.numero_contrato=number;c.tipo=type;c.fecha_inicio=document.getElementById("editContractStart").value;c.fecha_fin=document.getElementById("editContractEnd").value;c.estado=document.getElementById("editContractStatus").value;c.monto=Math.max(0,Number(document.getElementById("editContractAmount").value)||0);
    c.id_contrato=c.id_contrato||number;activeContractId=c.id_contrato;saveAll();closeContractEdit();renderContracts();openContract(activeContractId);toast("Contrato actualizado");
  }
  function uploadContractFiles(files,contractId){
    if(!files||!files.length||!contractId)return;
    var contract=contracts.find(function(c){return(c.id_contrato||c.numero_contrato)===contractId;});if(!contract)return;
    Array.prototype.forEach.call(files,function(file){
      var reader=new FileReader();
      reader.onload=function(event){
        var existing=contractDocuments(contractId),used=existing.map(function(doc){return doc.ruta_relativa?doc.ruta_relativa.split("/").slice(-2).join("/"):"";});
        var path=window.CMMSRutas?window.CMMSRutas.buildDocPath("contrato",contractPathRecord(contract),"Documento",file.name,used):null;
        var doc={id_documento:uuid(),contrato_id:contractId,name:file.name,size:file.size,size_label:file.size<1024*1024?Math.max(1,Math.round(file.size/1024))+" KB":(file.size/(1024*1024)).toFixed(2)+" MB",type:file.type||"",uploaded_at:now(),url:event.target.result,ruta_relativa:path?path.relativePath:"",subcarpeta:path?path.subfolder:"DOC"};
        contractDocs.unshift(doc);
        if(!saveAll()){contractDocs.shift();toast("No hay espacio disponible para guardar el documento.");return;}
        if(window.CMMSRutas)window.CMMSRutas.syncEntityMeta("contrato",contractPathRecord(contract),contractDocuments(contractId));
        if(activeContractId===contractId)renderContractDocuments();
        renderContracts();
        if(window.GestorDocumentos)window.GestorDocumentos.refresh();
        toast("Documento agregado al contrato");
      };
      reader.onerror=function(){toast("No se pudo leer el archivo "+file.name);};
      reader.readAsDataURL(file);
    });
  }
  function viewContractDocument(doc){
    var url=doc.url;
    if(!url){
      var preview='<!doctype html><html lang="es"><meta charset="utf-8"><title>'+esc(doc.name)+'</title><body style="font:15px Arial,sans-serif;max-width:680px;margin:12vh auto;padding:24px"><h2>Vista previa simulada</h2><p><b>'+esc(doc.name)+'</b></p><p>Contrato '+esc(String(doc.contrato_id))+' · '+esc(doc.type||"Archivo")+' · '+esc(doc.size_label)+'</p><p>Este archivo fue registrado antes de habilitar el almacenamiento local de contenido.</p></body></html>';
      url="data:text/html;charset=utf-8,"+encodeURIComponent(preview);
    }
    var win=window.open(url,"_blank");if(win)win.opener=null;else toast("El navegador bloqueó la nueva pestaña.");
  }
  function downloadContractDocument(doc){
    if(!doc.url){toast("No hay contenido descargable para este archivo.");return;}
    var link=document.createElement("a");link.href=doc.url;link.download=doc.name||"documento";document.body.appendChild(link);link.click();link.remove();
  }
  function deleteContractDocument(id){
    var d=contractDocs.find(function(x){return x.id_documento===id;});if(!d)return;
    if(!window.confirm("¿Eliminar el documento "+d.name+"?"))return;
    var previous=contractDocs;contractDocs=contractDocs.filter(function(x){return x.id_documento!==id;});
    if(!saveAll()){contractDocs=previous;toast("No hay espacio disponible para actualizar los documentos.");return;}
    var c=contracts.find(function(x){return (x.id_contrato||x.numero_contrato)===d.contrato_id;});
    if(c&&window.CMMSRutas)window.CMMSRutas.syncEntityMeta("contrato",contractPathRecord(c),contractDocuments(d.contrato_id));
    renderContractDocuments();renderContracts();if(window.GestorDocumentos)window.GestorDocumentos.refresh();toast("Documento eliminado");
  }

  function renderContracts(){
    var id=document.getElementById("contractSupplierFilter").value,status=document.getElementById("contractStateFilter").value,from=document.getElementById("contractDateFrom").value,to=document.getElementById("contractDateTo").value;
    var rows=contracts.filter(function(c){var date=String(c.fecha_inicio||"").slice(0,10);return(!id||c.proveedor_id===id)&&(!status||(status==="vigente"?c.estado==="Vigente":c.estado!=="Vigente"))&&(!from||date>=from)&&(!to||date<=to);});
    var visible=pageRows(rows,"contracts");
    document.getElementById("contractsTableBody").innerHTML=visible.length?visible.map(function(c){
      var cls=c.estado==="Vigente"?"b-ok":c.estado==="Vencido"?"b-gray":"b-warn",idValue=c.id_contrato||c.numero_contrato,count=contractDocuments(idValue).length;
      return"<tr><td><b class='mono'>"+esc(c.numero_contrato)+"</b></td><td>"+esc(c.tipo)+"</td><td>"+esc(supplierName(c.proveedor_id))+"</td><td><span class='mono'>"+esc(fmtDate(c.fecha_inicio))+"</span></td><td><span class='mono'>"+esc(fmtDate(c.fecha_fin))+"</span></td><td><span class='badge "+cls+"'>"+esc(c.estado)+"</span></td><td><span class='mono'>"+(c.monto!=null?"Bs. "+Number(c.monto).toLocaleString("es-BO"):"—")+"</span></td><td class='td-actions'><div class='action-stack'>"+
        "<div class='action-line'><button class='icon-btn doc-action' type='button' data-contract-docs='"+esc(idValue)+"' title='Documentos: "+count+"' aria-label='Documentos: "+count+"'><span class='ic material-symbols-rounded'>attach_file</span>"+(count?"<span class='doc-badge'>"+count+"</span>":"")+"</button></div>"+
        "<div class='action-line'><button class='icon-btn' type='button' data-contract-view='"+esc(idValue)+"' title='Ver detalle' aria-label='Ver detalle'><span class='ic material-symbols-rounded'>visibility</span></button>"+
        "<button class='icon-btn' type='button' data-contract-edit='"+esc(idValue)+"' title='Editar' aria-label='Editar'><span class='ic material-symbols-rounded'>edit</span></button>"+
        "<button class='icon-btn danger' type='button' data-contract-delete='"+esc(idValue)+"' title='Eliminar' aria-label='Eliminar'><span class='ic material-symbols-rounded'>delete</span></button></div>"+
        "</div></td></tr>";
    }).join(""):'<tr><td colspan="8"><div class="empty"><span class="ic material-symbols-rounded">description</span><h3>No hay contratos asociados</h3></div></td></tr>';
  }

  function exportSuppliers(){
    if(typeof XLSX==="undefined"){toast("No se encontró el motor de Excel");return;}
    var fields=["id_proveedor","codigo_interno","tipo_proveedor","razon_social","nombre_comercial","nit","pais_origen","contacto_principal_nombre","contacto_principal_cargo","contacto_principal_telefono","contacto_principal_email","telefono_empresa","email_empresa","pagina_web","direccion","ciudad","departamento","registro_agemed","actividad_autorizada_agemed","certificacion_iso_13485","certificacion_iso_9001","acreditacion_lab_calibracion","alcance_acreditacion","representante_marca_certificado","fecha_vencimiento_certificaciones","ofrece_equipos_nuevos","ofrece_repuestos","ofrece_herramientas","ofrece_mantenimiento","ofrece_calibracion","marcas_representadas","categorias_equipo_sirve","tiempo_respuesta_horas","cobertura_territorial","experiencia_anos","calificacion_proveedor","fecha_ultima_evaluacion","estado_proveedor","motivo_suspension","creado_en","actualizado_en","creado_por"];
    var rows=[fields].concat(suppliers.map(function(s){return fields.map(function(f){return s[f]===true?"Sí":s[f]===false?"No":(s[f]??"");});}));
    var ws=XLSX.utils.aoa_to_sheet(rows);ws["!cols"]=fields.map(function(f){return{wch:Math.min(Math.max(f.length+2,14),36)};});var wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,"PROVEEDOR");var name="Proveedores_CMMS_BioAI_"+new Date().toISOString().slice(0,10)+".xlsx";XLSX.writeFile(wb,name);toast("Excel descargado: "+name);
  }
  function importSuppliers(file){
    if(!file||typeof XLSX==="undefined")return;var reader=new FileReader();reader.onload=function(e){try{var wb=XLSX.read(e.target.result,{type:"array"}),ws=wb.Sheets[wb.SheetNames[0]],rows=XLSX.utils.sheet_to_json(ws,{defval:""});var count=0;rows.forEach(function(r){var s={};Object.keys(r).forEach(function(k){var key=k.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"");s[key]=r[k];});if(!s.razon_social&&!s.nombre_comercial)return;s.id_proveedor=s.id_proveedor||uuid();s.codigo_interno=s.codigo_interno||("PRO-"+String(suppliers.length+1).padStart(3,"0"));s.estado_proveedor=s.estado_proveedor||"Activo";["certificacion_iso_13485","certificacion_iso_9001","representante_marca_certificado","ofrece_equipos_nuevos","ofrece_repuestos","ofrece_herramientas","ofrece_mantenimiento","ofrece_calibracion"].forEach(function(k){if(typeof s[k]==="string")s[k]=["sí","si","true","1"].indexOf(s[k].toLowerCase())>=0;});s.creado_en=s.creado_en||now();s.actualizado_en=now();s.creado_por=s.creado_por||"00000000-0000-4000-8000-000000000001";var idx=suppliers.findIndex(function(x){return x.codigo_interno===s.codigo_interno||x.nit&&s.nit&&x.nit===s.nit;});if(idx>=0)suppliers[idx]=Object.assign(suppliers[idx],s);else suppliers.push(s);count++;});saveAll();fillFilters();renderSuppliers();toast(count+" proveedores importados");}catch(e){toast("No se pudo importar el archivo");}};reader.readAsArrayBuffer(file);
  }

  function supplierDictionaryGroup(row){
    var phase=row[6];
    if(phase==="EvaluacionProveedor")return "EvaluacionProveedor";
    var field=row[0];
    if(field==="creado_en"||field==="actualizado_en"||field==="creado_por")return "Auditoría";
    if(["registro_agemed","actividad_autorizada_agemed","certificacion_iso_13485","certificacion_iso_9001","acreditacion_lab_calibracion","alcance_acreditacion","fecha_vencimiento_certificaciones"].indexOf(field)>=0)return "Certificaciones";
    if(["ofrece_equipos_nuevos","ofrece_repuestos","ofrece_herramientas","ofrece_mantenimiento","ofrece_calibracion","tiempo_respuesta_horas","calificacion_proveedor","estado_proveedor"].indexOf(field)>=0)return "Alcance";
    return "Identificación";
  }
  function renderSupplierDictionary(){
    var groups=[
      {key:"todos",label:"Todos",count:supplierDictionaryRows.length},
      {key:"Identificación",label:"Proveedor · Identificación",count:supplierDictionaryRows.filter(function(r){return supplierDictionaryGroup(r)==="Identificación";}).length},
      {key:"Certificaciones",label:"Proveedor · Certificaciones y AGEMED",count:supplierDictionaryRows.filter(function(r){return supplierDictionaryGroup(r)==="Certificaciones";}).length},
      {key:"Alcance",label:"Proveedor · Alcance y Desempeño",count:supplierDictionaryRows.filter(function(r){return supplierDictionaryGroup(r)==="Alcance";}).length},
      {key:"EvaluacionProveedor",label:"EvaluacionProveedor",count:supplierDictionaryRows.filter(function(r){return supplierDictionaryGroup(r)==="EvaluacionProveedor";}).length},
      {key:"Auditoría",label:"Auditoría",count:supplierDictionaryRows.filter(function(r){return supplierDictionaryGroup(r)==="Auditoría";}).length}
    ];
    document.getElementById("supplierDictGroups").innerHTML=groups.map(function(g){
      return '<button class="gchip '+(supplierDictionaryFilter===g.key?"active":"")+'" type="button" data-supplier-dict-group="'+g.key+'">'+g.label+" <span>"+g.count+"</span></button>";
    }).join("");
    var rows=supplierDictionaryFilter==="todos"?supplierDictionaryRows:supplierDictionaryRows.filter(function(r){return supplierDictionaryGroup(r)===""+supplierDictionaryFilter;});
    document.getElementById("supplierDictionaryBody").innerHTML=rows.map(function(r){
      return "<tr><td><b>"+esc(r[0])+"</b></td><td>"+esc(r[1])+"</td><td>"+esc(r[2])+"</td><td>"+esc(r[3])+"</td><td>"+esc(r[4])+"</td><td>"+esc(r[5])+"</td><td>"+esc(r[6])+"</td></tr>";
    }).join("");
  }

  document.addEventListener("DOMContentLoaded",function(){
    pagers.suppliers=window.CMMS_Pagination.create("suppliersPagination",renderSuppliers);
    pagers.evaluations=window.CMMS_Pagination.create("evaluationsPagination",renderEvaluations);
    pagers.contracts=window.CMMS_Pagination.create("contractsPagination",renderContracts);
    loadThresholds();load();fillFilters();renderThresholdLegend();renderSuppliers();renderEvaluations();renderContracts();
    renderSupplierDictionary();
    document.getElementById("supplierDictGroups").addEventListener("click",function(e){var b=e.target.closest("[data-supplier-dict-group]");if(!b)return;supplierDictionaryFilter=b.getAttribute("data-supplier-dict-group");renderSupplierDictionary();});
    var developer=false;["cmms_biomedico_cuenta","cmms_biomedico_rol","cmms_biomedico_modo","cmms_biomedico_role"].forEach(function(k){try{if(/desarrollador|developer/i.test(localStorage.getItem(k)||""))developer=true;}catch(e){}});document.getElementById("supplierDeveloperPanel").hidden=!developer;
    ["supplierSearch","supplierTypeFilter","supplierCityFilter","supplierStateFilter","supplierDateFrom","supplierDateTo"].forEach(function(id){var el=document.getElementById(id);el.addEventListener(el.tagName==="SELECT"||el.type==="date"?"change":"input",function(){quickFilter="all";pagers.suppliers.reset();renderSuppliers();});});
    document.getElementById("supplierStats").addEventListener("click",function(e){var button=e.target.closest("[data-supplier-quick]");if(button)applySupplierQuickFilter(button.getAttribute("data-supplier-quick"));});
    ["evaluationSearch","evaluationStateFilter","evaluationDateFrom","evaluationDateTo"].forEach(function(id){var el=document.getElementById(id);el.addEventListener(el.tagName==="SELECT"||el.type==="date"?"change":"input",function(){pagers.evaluations.reset();renderEvaluations();});});
    ["contractSupplierFilter","contractStateFilter","contractDateFrom","contractDateTo"].forEach(function(id){document.getElementById(id).addEventListener("change",function(){pagers.contracts.reset();renderContracts();});});
    document.getElementById("newSupplierBtn").addEventListener("click",function(){openSupplier();});
    document.getElementById("supplierClose").addEventListener("click",closeSupplier);document.getElementById("supplierCancel").addEventListener("click",closeSupplier);document.getElementById("supplierSave").addEventListener("click",saveSupplier);
    document.getElementById("supplierOverlay").addEventListener("click",function(e){if(e.target===this)closeSupplier();});
    document.getElementById("supplierDetailDrawerOverlay").addEventListener("click",function(e){if(e.target===this||e.target.closest("[data-close-supplier-detail]"))closeSupplierDetail();});
    document.getElementById("supplierGroups").addEventListener("click",function(e){var b=e.target.closest("[data-sgroup]");if(!b)return;document.querySelectorAll("[data-sgroup]").forEach(function(x){x.classList.toggle("active",x===b);});var s=document.querySelector('[data-ssection="'+b.getAttribute("data-sgroup")+'"]');if(s)s.scrollIntoView({block:"start",behavior:"smooth"});});
    function handleSupplierAction(e){
      var d=e.target.closest("[data-sdetail]"),ed=e.target.closest("[data-sedit]"),docs=e.target.closest("[data-sdocs]"),dis=e.target.closest("[data-sdisable]"),co=e.target.closest("[data-scontracts]"),contactsBtn=e.target.closest("[data-contacts]");
      if(contactsBtn)return openContacts(contactsBtn.getAttribute("data-contacts"));
      if(d)return openSupplierDetail(d.getAttribute("data-sdetail"));if(ed)return openSupplier(ed.getAttribute("data-sedit"));if(docs)return openSupplierDocuments(docs.getAttribute("data-sdocs"));if(dis){var s=suppliers.find(function(x){return x.id_proveedor===dis.getAttribute("data-sdisable");});if(s){var links=supplierActiveLinkCounts(s);var total=links.equipos+links.repuestos+links.herramientasCalibraciones+links.contratos;if(total>0&&!window.confirm("Este proveedor tiene vínculos activos ("+links.equipos+" equipos, "+links.repuestos+" repuestos, "+links.herramientasCalibraciones+" calibraciones, "+links.contratos+" contratos). ¿Confirmas desactivarlo?"))return;s.estado_proveedor="Inactivo";saveAll();renderSuppliers();toast("Proveedor desactivado");}}if(co){document.querySelector('[data-tab="contratos"]').click();document.getElementById("contractSupplierFilter").value=co.getAttribute("data-scontracts");renderContracts();}
    }
    document.getElementById("suppliersTableBody").addEventListener("click",handleSupplierAction);
    var suppliersCardGrid=document.getElementById("suppliersCardGrid");
    if(suppliersCardGrid)suppliersCardGrid.addEventListener("click",handleSupplierAction);
    var clearSupplierBtn=document.getElementById("supplierClearFilters");
    if(clearSupplierBtn)clearSupplierBtn.addEventListener("click",function(){applySupplierQuickFilter("all");});
    document.querySelectorAll("[data-supplier-view]").forEach(function(button){
      button.addEventListener("click",function(){
        supplierViewMode=button.getAttribute("data-supplier-view");
        document.querySelectorAll("[data-supplier-view]").forEach(function(b){
          var active=b===button;
          b.classList.toggle("active",active);
          b.setAttribute("aria-pressed",active?"true":"false");
        });
        renderSuppliers();
      });
    });
    document.getElementById("addContactBtn").addEventListener("click",function(){openContactForm();});
    document.getElementById("contactsDrawerOverlay").addEventListener("click",function(e){if(e.target===this||e.target.closest("[data-close-contacts]"))closeContacts();});
    document.getElementById("supplierContactCards").addEventListener("click",function(e){var edit=e.target.closest("[data-edit-contact]"),del=e.target.closest("[data-delete-contact]");if(edit)openContactForm(edit.getAttribute("data-edit-contact"));if(del)deleteContact(del.getAttribute("data-delete-contact"));});
    document.querySelectorAll("[data-close-contact-form]").forEach(function(b){b.addEventListener("click",closeContactForm);});
    document.getElementById("contactFormOverlay").addEventListener("click",function(e){if(e.target===this)closeContactForm();});
    document.getElementById("saveContactBtn").addEventListener("click",saveContact);
    document.getElementById("newEvaluationBtn").addEventListener("click",openEvaluation);document.getElementById("evaluationClose").addEventListener("click",closeEvaluation);document.getElementById("evaluationCancel").addEventListener("click",closeEvaluation);document.getElementById("evaluationSave").addEventListener("click",saveEvaluation);document.getElementById("evaluationOverlay").addEventListener("click",function(e){if(e.target===this)closeEvaluation();});
    document.getElementById("evaluationSettingsBtn").addEventListener("click",openEvaluationSettings);document.getElementById("saveEvaluationSettings").addEventListener("click",saveEvaluationSettings);document.querySelectorAll("[data-close-evaluation-settings]").forEach(function(b){b.addEventListener("click",closeEvaluationSettings);});document.getElementById("evaluationSettingsOverlay").addEventListener("click",function(e){if(e.target===this)closeEvaluationSettings();});
    document.getElementById("contractsTableBody").addEventListener("click",function(e){
      var view=e.target.closest("[data-contract-view]"),edit=e.target.closest("[data-contract-edit]"),docs=e.target.closest("[data-contract-docs]"),del=e.target.closest("[data-contract-delete]");
      if(view){openContract(view.getAttribute("data-contract-view"));return;}
      if(edit){openContractEdit(edit.getAttribute("data-contract-edit"));return;}
      if(docs){openContractDocuments(docs.getAttribute("data-contract-docs"));return;}
      if(del){var c=contracts.find(function(x){return(x.id_contrato||x.numero_contrato)===del.getAttribute("data-contract-delete");});if(c&&window.confirm("¿Eliminar el contrato "+c.numero_contrato+"?")){var contractId=c.id_contrato||c.numero_contrato;contracts=contracts.filter(function(x){return x!==c;});contractDocs=contractDocs.filter(function(d){return d.contrato_id!==contractId;});saveAll();if(window.CMMSRutas)window.CMMSRutas.syncEntityMeta("contrato",contractPathRecord(c),[]);renderContracts();toast("Contrato eliminado");}}
    });
    document.getElementById("contractDrawerOverlay").addEventListener("click",function(e){if(e.target===this||e.target.closest("[data-close-contract]"))closeContract();});
    document.querySelectorAll("[data-close-contract-edit]").forEach(function(b){b.addEventListener("click",closeContractEdit);});
    document.getElementById("contractEditOverlay").addEventListener("click",function(e){if(e.target===this)closeContractEdit();});
    document.getElementById("saveContractEditBtn").addEventListener("click",saveContractEdit);
    document.addEventListener("keydown",function(e){
      if(e.key!=="Escape")return;
      if(document.getElementById("contractEditOverlay").classList.contains("open"))closeContractEdit();
      else if(document.getElementById("contactFormOverlay").classList.contains("open"))closeContactForm();
      else if(document.getElementById("evaluationSettingsOverlay").classList.contains("open"))closeEvaluationSettings();
      else if(document.getElementById("supplierOverlay").classList.contains("open"))closeSupplier();
      else if(document.getElementById("evaluationOverlay").classList.contains("open"))closeEvaluation();
      else if(document.getElementById("supplierDetailDrawerOverlay").classList.contains("open"))closeSupplierDetail();
      else if(document.getElementById("contactsDrawerOverlay").classList.contains("open"))closeContacts();
      else if(document.getElementById("contractDrawerOverlay").classList.contains("open"))closeContract();
    });
    document.getElementById("exportSupplierBtn").addEventListener("click",exportSuppliers);document.getElementById("importSupplierBtn").addEventListener("click",function(){document.getElementById("supplierImportFile").click();});document.getElementById("supplierImportFile").addEventListener("change",function(e){importSuppliers(e.target.files[0]);e.target.value="";});
  });
})();
