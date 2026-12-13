(function () {
  "use strict";
  var KEY="cmms_biomedico_ugem_v1";
  var USER_KEY="cmms_biomedico_usuarios_v1";
  var data=null;
  var areas=[
    ["area_administrativa_m2","Área administrativa",6,"ingenieros"],
    ["area_taller_m2","Taller de mantenimiento",10,"tecnicos"],
    ["area_archivo_m2","Área de archivo y gestión documental",6,null],
    ["area_deposito_reparacion_m2","Depósito de equipos en reparación",8,null],
    ["area_lavado_m2","Área de lavado y desinfección",6,null],
    ["area_deposito_repuestos_m2","Depósito de materiales y repuestos",12,null],
    ["area_reuniones_m2","Sala de reuniones y capacitación",16,null],
    ["area_vestuarios_m2","Vestuarios y servicios sanitarios",6,null]
  ];
  function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
  function uuid(){return window.crypto&&crypto.randomUUID?crypto.randomUUID(): "UEM-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,8);}
  function now(){var d=new Date(),p=function(n){return String(n).padStart(2,"0");};return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+"T"+p(d.getHours())+":"+p(d.getMinutes())+":"+p(d.getSeconds());}
  function seed(){return {id_uem:uuid(),nombre_departamento:"",nombre_municipio:"",nombre_red:"",nombre_institucion:"",nivel_atencion:"Primer Nivel",responsable_uem_id:"",responsable_uem_nombre:"",cantidad_ingenieros_clinicos:1,cantidad_tecnicos_mantenimiento:1,area_administrativa_m2:6,area_taller_m2:10,area_archivo_m2:6,area_deposito_reparacion_m2:8,area_lavado_m2:6,area_deposito_repuestos_m2:12,area_reuniones_m2:16,area_vestuarios_m2:6,modo_calculo:"Automático (Normativo RM 0129/2026)",fecha_ultima_actualizacion:"",usuario_ultima_actualizacion:"Administrador",observaciones:""};}
  function load(){try{var x=JSON.parse(localStorage.getItem(KEY));data=x&&typeof x==="object"?x:seed();}catch(e){data=seed();} normalize();}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(data));}catch(e){}}
  function normalize(){ if(!data.id_uem)data.id_uem=uuid(); if(!data.modo_calculo)data.modo_calculo="Automático (Normativo RM 0129/2026)"; areas.forEach(function(a){if(data[a[0]]==null)data[a[0]]=a[2];});}
  function users(){try{var x=JSON.parse(localStorage.getItem(USER_KEY)||"[]");return Array.isArray(x)?x.filter(function(u){return u.estado==="Activo"&&(u.rol==="Ingeniero Clínico"||u.rol==="Ingeniero Clínico Jefe UGEM");}):[];}catch(e){return[];} }
  function recalc(){
    if(data.modo_calculo.indexOf("Automático")===0){data.area_administrativa_m2=Math.max(1,Number(data.cantidad_ingenieros_clinicos)||1)*6;data.area_taller_m2=Math.max(1,Number(data.cantidad_tecnicos_mantenimiento)||1)*10;}
  }
  function totalAreas(){return areas.reduce(function(n,a){return n+(Number(data[a[0]])||0);},0);}
  function toast(v){var el=document.getElementById("toast");if(!el)return;el.innerHTML='<span class="ic material-symbols-rounded">check_circle</span><span>'+esc(v)+"</span>";el.classList.add("show");setTimeout(function(){el.classList.remove("show");},2800);}

  function render(){
    recalc();
    var ulist=users();
    var opts='<option value="">Seleccione responsable</option>'+ulist.map(function(u){return '<option value="'+esc(u.id_usuario)+'">'+esc(u.nombre_completo)+"</option>";}).join("");
    var infra=areas.map(function(a){
      var origin=a[3]==="ingenieros"?"Calculado: 6 m² × "+(Number(data.cantidad_ingenieros_clinicos)||1)+" ingeniero(s)":a[3]==="tecnicos"?"Calculado: 10 m² × "+(Number(data.cantidad_tecnicos_mantenimiento)||1)+" técnico(s)":("Normativo: "+a[2]+" m² fijos");
      var readonly=data.modo_calculo.indexOf("Automático")===0&&(a[3]!=null)?' readonly':'';
      return '<div class="area-row"><div><label for="'+a[0]+'">'+esc(a[1])+'</label><span class="area-origin">'+esc(origin)+"</span></div><input class='input area-input' id='"+a[0]+"' data-area='"+a[0]+"' type='number' min='0' step='1' value='"+esc(data[a[0]])+"'"+readonly+"></div>";
    }).join("");
    document.getElementById("ugemView").innerHTML=
      '<div class="ugem-mode-bar"><div><b>Título: Unidad de Gestión de Equipos Médicos (UGEM)</b><div class="cell-muted">Configuración normativa según RM 0129/2026 - Ministerio de Salud y Deportes de Bolivia</div></div><div class="mode-toggle"><button type="button" data-mode="auto" class="'+(data.modo_calculo.indexOf("Automático")===0?"active":"")+'"><span class="ic material-symbols-rounded">lock</span>Modo Automático</button><button type="button" data-mode="manual" class="'+(data.modo_calculo==="Manual"?"active":"")+'"><span class="ic material-symbols-rounded">edit</span>Modo Manual</button></div></div>'+
      (data.modo_calculo==="Manual"?'<div class="manual-warning"><b>Advertencia:</b> Está modificando valores normativos. Asegúrese de justificar los cambios para auditorías.</div>':"")+
      '<div class="ugem-grid">'+
        '<div class="ugem-card"><h3>Datos Institucionales</h3><div class="form-grid">'+
          '<div class="field"><label for="nombre_departamento">Departamento</label><input class="input ugem-input" id="nombre_departamento" value="'+esc(data.nombre_departamento)+'"></div>'+
          '<div class="field"><label for="nombre_municipio">Municipio</label><input class="input ugem-input" id="nombre_municipio" value="'+esc(data.nombre_municipio)+'"></div>'+
          '<div class="field"><label for="nombre_red">Red</label><input class="input ugem-input" id="nombre_red" value="'+esc(data.nombre_red)+'"></div>'+
          '<div class="field"><label for="nombre_institucion">Institución <span class="req">*</span></label><input class="input ugem-input" id="nombre_institucion" value="'+esc(data.nombre_institucion)+'"></div>'+
          '<div class="field"><label for="nivel_atencion">Nivel de Atención</label><select class="select ugem-input" id="nivel_atencion">'+["Primer Nivel","Segundo Nivel","Tercer Nivel","Cuarto Nivel"].map(function(v){return '<option'+(data.nivel_atencion===v?" selected":"")+">"+v+"</option>";}).join("")+'</select></div>'+
          '<div class="field"><label for="responsable_uem_id">Responsable UGEM</label><select class="select ugem-input" id="responsable_uem_id">'+opts+"</select>"+(!ulist.length?' <div class="area-origin" style="color:var(--danger)">No hay usuarios con rol Ingeniero Clínico. Regístrelos en la página USUARIOS.</div>':"")+"</div>"+
        "</div></div>"+
        '<div class="ugem-card"><h3>Recursos Humanos</h3><div class="form-grid">'+
          '<div class="field"><label for="cantidad_ingenieros_clinicos">Ingenieros Clínicos</label><input class="input ugem-number" id="cantidad_ingenieros_clinicos" type="number" min="1" value="'+esc(data.cantidad_ingenieros_clinicos)+'"></div>'+
          '<div class="field"><label for="cantidad_tecnicos_mantenimiento">Técnicos en mantenimiento</label><input class="input ugem-number" id="cantidad_tecnicos_mantenimiento" type="number" min="1" value="'+esc(data.cantidad_tecnicos_mantenimiento)+'"></div>'+
          '<div class="field full"><div class="total-row"><span>Total Recursos Humanos</span><input class="input" id="total_recursos_humanos" readonly value="'+((Number(data.cantidad_ingenieros_clinicos)||0)+(Number(data.cantidad_tecnicos_mantenimiento)||0))+'"></div><div class="area-origin">Según la norma, se requiere mínimo 1 Ingeniero Clínico por cada 1 a 4 Técnicos.</div></div>'+
        "</div></div>"+
        '<div class="ugem-card full"><h3>Infraestructura</h3><div class="infra-grid">'+infra+'</div><div class="total-row"><span>Total m²</span><input class="input" id="total_m2" readonly value="'+totalAreas()+'"></div></div>'+
      "</div><div class='ugem-actions'><button class='btn' id='resetUgem' type='button'><span class='ic material-symbols-rounded'>restart_alt</span>Restablecer Valores Normativos</button><button class='btn' id='exportUgem' type='button'><span class='ic material-symbols-rounded'>description</span>Exportar Formulario Oficial (Anexo 1)</button><button class='btn primary' id='saveUgem' type='button'><span class='ic material-symbols-rounded'>save</span>Guardar Cambios</button></div>";
    if(data.responsable_uem_id){var sel=document.getElementById("responsable_uem_id");sel.value=data.responsable_uem_id;}
    bind();
  }
  function bind(){
    document.querySelectorAll("[data-mode]").forEach(function(b){b.addEventListener("click",function(){data.modo_calculo=b.getAttribute("data-mode")==="manual"?"Manual":"Automático (Normativo RM 0129/2026)";recalc();render();});});
    document.querySelectorAll(".ugem-input").forEach(function(el){el.addEventListener("change",function(){data[el.id]=el.value;if(el.id==="responsable_uem_id"){var u=users().find(function(x){return x.id_usuario===el.value;});data.responsable_uem_nombre=u?u.nombre_completo:"";}});});
    document.querySelectorAll(".ugem-number").forEach(function(el){el.addEventListener("change",function(){data[el.id]=Math.max(1,Number(el.value)||1);el.value=data[el.id];recalc();render();});});
    document.querySelectorAll(".area-input").forEach(function(el){el.addEventListener("change",function(){var v=Number(el.value)||0;if(v<0){el.value=0;v=0;}data[el.getAttribute("data-area")]=v;document.getElementById("total_m2").value=totalAreas();});});
    document.getElementById("resetUgem").addEventListener("click",function(){data=seed();save();render();toast("Valores normativos restablecidos");});
    document.getElementById("saveUgem").addEventListener("click",saveUgem);
    document.getElementById("exportUgem").addEventListener("click",exportAnexo);
  }
  function collect(){document.querySelectorAll(".ugem-input").forEach(function(el){data[el.id]=el.value;if(el.id==="responsable_uem_id"){var u=users().find(function(x){return x.id_usuario===el.value;});data.responsable_uem_nombre=u?u.nombre_completo:"";}});document.querySelectorAll(".area-input").forEach(function(el){data[el.getAttribute("data-area")]=Number(el.value)||0});}
  function saveUgem(){collect();if(!data.nombre_institucion.trim()){toast("La institución es obligatoria");return;}if(data.responsable_uem_id&&users().some(function(u){return u.id_usuario===data.responsable_uem_id})===false){toast("El responsable seleccionado no es válido");return;}if((Number(data.cantidad_ingenieros_clinicos)||0)<1||(Number(data.cantidad_tecnicos_mantenimiento)||0)<1){toast("Ingenieros y técnicos deben ser al menos 1");return;}if(areas.some(function(a){return Number(data[a[0]])<0;})){toast("Los valores de m² no pueden ser negativos");return;}data.fecha_ultima_actualizacion=now();data.usuario_ultima_actualizacion="Administrador";save();render();toast("Cambios de UGEM guardados");}
  function exportAnexo(){
    collect();
    if(!data.nombre_institucion.trim()){toast("Ingrese el nombre de la institución antes de exportar");return;}
    if(typeof XLSX==="undefined"){toast("No se encontró el motor de Excel");return;}
    var manual=data.modo_calculo==="Manual";
    var rows=[
      ["FORMULARIO DE REQUERIMIENTOS MÍNIMOS DE LA UNIDAD DE GESTIÓN DE EQUIPOS MÉDICOS"],
      ["El presente formulario orienta al personal gestor y tomador de decisión acerca de los requerimientos mínimos de infraestructura, recurso humano y equipamiento necesario para el funcionamiento de la Unidad de Gestión de Equipos Médicos."],
      [],["Datos institucionales","Valor"],
      ["Nombre del Departamento",data.nombre_departamento||""],["Nombre del Municipio",data.nombre_municipio||""],["Nombre de la Red",data.nombre_red||""],["Nombre de la institución",data.nombre_institucion||""],["Nivel de Atención",data.nivel_atencion||""],["Nombre del Responsable de Gestión de Equipos Médicos",data.responsable_uem_nombre||""],
      [],["Sección 1: INFRAESTRUCTURA","Superficie mínima recomendada (m²)"],
      ["Área administrativa",data.area_administrativa_m2+(manual?"*":"")],["Taller de mantenimiento",data.area_taller_m2+(manual?"*":"")],["Área de archivo y gestión documental",data.area_archivo_m2+(manual?"*":"")],["Depósito de equipos en reparación",data.area_deposito_reparacion_m2+(manual?"*":"")],["Área de lavado y desinfección de equipos médicos",data.area_lavado_m2+(manual?"*":"")],["Depósito de materiales y repuestos",data.area_deposito_repuestos_m2+(manual?"*":"")],["Sala de reuniones y capacitación",data.area_reuniones_m2+(manual?"*":"")],["Vestuarios y servicios sanitarios",data.area_vestuarios_m2+(manual?"*":"")],["Total metros cuadrados",totalAreas()],
      [],["Sección 2: RECURSOS HUMANOS","Cantidad"],["Cantidad de Ingenieros Clínicos",data.cantidad_ingenieros_clinicos],["Cantidad de Técnicos en mantenimiento de equipos médicos",data.cantidad_tecnicos_mantenimiento],["Total recursos humanos",(Number(data.cantidad_ingenieros_clinicos)||0)+(Number(data.cantidad_tecnicos_mantenimiento)||0)],
      [],["Fecha de evaluación",new Date().toLocaleDateString("es-BO")],["Firma de Responsable","Espacio para firma"],[],
      ["Este formulario fue generado automáticamente por el sistema CMMS-BioAI a partir de los datos configurados en la Unidad de Gestión de Equipos Médicos. Los valores normativos se basan en la RM 0129/2026 del Ministerio de Salud y Deportes de Bolivia. Si se utilizaron valores manuales, estos aparecen marcados con asterisco (*) y deben ser justificados ante auditorías."]
    ];
    var ws=XLSX.utils.aoa_to_sheet(rows);ws["!cols"]=[{wch:58},{wch:28}];var wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,"Formulario final");
    var date=new Date().toISOString().slice(0,10);var safe=(data.nombre_institucion||"Institucion").replace(/[\\\/:*?"<>|]/g," ").trim().replace(/\s+/g,"_");var name="Formulario_Requerimientos_UGEM_"+safe+"_"+date+".xlsx";XLSX.writeFile(wb,name);
    toast("Formulario descargado: "+name);
  }
  document.addEventListener("DOMContentLoaded",function(){load();render();});
})();
