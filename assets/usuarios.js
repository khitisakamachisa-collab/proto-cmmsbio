(function () {
  "use strict";
  var KEY = "cmms_biomedico_usuarios_v1";
  var ROLES = [
    "Administrador",
    "Ingeniero Clínico Jefe UGEM",
    "Ingeniero Clínico",
    "Técnico Mantenimiento",
    "Enfermería",
    "Consulta"
  ];
  var ROLE_PERMS = {
    "Administrador": "Acceso total: todo el sistema, configuración, usuarios, backups",
    "Ingeniero Clínico Jefe UGEM": "Gestión completa de equipos, OTs, reportes, configuración UGEM",
    "Ingeniero Clínico": "Gestión de equipos, OTs, reportes (sin acceso a configuración global)",
    "Técnico Mantenimiento": "Crear/editar OTs, registrar mantenimientos, consultar inventario",
    "Enfermería": "Registro de cuidado diario, notificación de fallas, consulta de equipos",
    "Consulta": "Solo lectura de dashboards y reportes"
  };
  var users = [];
  var editingId = null;

  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function uuid() { return window.crypto && crypto.randomUUID ? crypto.randomUUID() : "U-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10); }
  function now() { var d = new Date(); var p = function(n){ return String(n).padStart(2,"0"); }; return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+"T"+p(d.getHours())+":"+p(d.getMinutes())+":"+p(d.getSeconds()); }
  function seed() { return [{id_usuario:"00000000-0000-4000-8000-000000000001",nombre_completo:"Administrador",correo:"admin@cmmsbioai.local",rol:"Administrador",estado:"Activo",fecha_creacion:now().slice(0,10),ultima_conexion:"",password:"admin123"}]; }
  function load() { try { var x = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(x) && x.length) users=x; else users=seed(); } catch(e){ users=seed(); } save(); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(users)); } catch(e) {} }
  function fmt(v) { if (!v) return "—"; var m=String(v).match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/); return m ? m[3]+"/"+m[2]+"/"+m[1]+(m[4] ? " "+m[4]+":"+m[5] : "") : v; }
  function toast(v) { var el=document.getElementById("toast"); if(!el)return; el.innerHTML='<span class="ic material-symbols-rounded">check_circle</span><span>'+esc(v)+"</span>"; el.classList.add("show"); setTimeout(function(){el.classList.remove("show");},2800); }

  function render() {
    var q=(document.getElementById("userSearch").value||"").toLowerCase();
    var state=document.getElementById("userStateFilter").value;
    var rows=users.filter(function(u){ return (!state||u.estado===state) && (!q||[u.nombre_completo,u.correo,u.rol].join(" ").toLowerCase().indexOf(q)>=0); });
    document.getElementById("usersTableBody").innerHTML=rows.length ? rows.map(function(u){
      return "<tr><td><div class=\"eq-name\">"+esc(u.nombre_completo)+"</div><div class=\"eq-sub\">"+esc(u.id_usuario)+"</div></td>"+
        "<td>"+esc(u.correo)+"</td><td><span class=\"badge b-gray\">"+esc(u.rol)+"</span></td>"+
        "<td><span class=\"badge "+(u.estado==="Activo"?"b-ok":"b-danger")+"\">"+esc(u.estado)+"</span></td>"+
        "<td>"+esc(fmt(u.ultima_conexion))+"</td>"+
        '<td class="td-actions"><div class="row-actions"><button class="icon-btn" data-edit="'+esc(u.id_usuario)+'" title="Editar"><span class="ic material-symbols-rounded">edit</span></button>'+
        (u.estado==="Activo"?'<button class="icon-btn danger" data-disable="'+esc(u.id_usuario)+'" title="Desactivar"><span class="ic material-symbols-rounded">person_off</span></button>':"")+"</div></td></tr>";
    }).join("") : '<tr><td colspan="6"><div class="empty"><span class="ic material-symbols-rounded">group_off</span><h3>No hay usuarios</h3></div></td></tr>';
  }

  function openUser(id) {
    editingId=id||null;
    var u=id ? users.find(function(x){return x.id_usuario===id;}) : null;
    document.getElementById("userModalTitle").textContent=u?"Editar Usuario":"Nuevo Usuario";
    document.getElementById("passwordLabel").textContent=u?"Contraseña (dejar vacío para conservar)":"Contraseña";
    document.getElementById("userName").value=u?u.nombre_completo:"";
    document.getElementById("userEmail").value=u?u.correo:"";
    document.getElementById("userRole").value=u?u.rol:"Consulta";
    document.getElementById("userStatus").value=u?u.estado:"Activo";
    document.getElementById("userPassword").value="";
    document.getElementById("userPasswordConfirm").value="";
    var el=document.getElementById("userOverlay"); el.classList.add("open"); el.setAttribute("aria-hidden","false");
  }
  function closeUser(){ var el=document.getElementById("userOverlay"); el.classList.remove("open"); el.setAttribute("aria-hidden","true"); editingId=null; }
  function saveUser(){
    var name=document.getElementById("userName").value.trim();
    var email=document.getElementById("userEmail").value.trim().toLowerCase();
    var role=document.getElementById("userRole").value;
    var status=document.getElementById("userStatus").value;
    var password=document.getElementById("userPassword").value;
    var confirm=document.getElementById("userPasswordConfirm").value;
    if(!name||!email){toast("Complete nombre y correo");return;}
    if(users.some(function(u){return u.correo.toLowerCase()==email&&(u.id_usuario!==editingId);})) {toast("El correo ya está registrado");return;}
    if(!editingId && !password){toast("Ingrese una contraseña");return;}
    if(password && password!==confirm){toast("Las contraseñas no coinciden");return;}
    var wasEditing=!!editingId;
    if(wasEditing){var u=users.find(function(x){return x.id_usuario===editingId;}); if(!u)return; u.nombre_completo=name;u.correo=email;u.rol=role;u.estado=status;if(password)u.password=password;}
    else users.push({id_usuario:uuid(),nombre_completo:name,correo:email,rol:role,estado:status,fecha_creacion:now().slice(0,10),ultima_conexion:"",password:password});
    save(); closeUser(); render(); toast(wasEditing?"Usuario actualizado":"Usuario creado");
  }

  document.addEventListener("DOMContentLoaded", function(){
    load();
    document.getElementById("userRole").innerHTML=ROLES.map(function(r){return '<option>'+esc(r)+"</option>";}).join("");
    document.getElementById("rolesTableBody").innerHTML=ROLES.map(function(r){return "<tr><td><b>"+esc(r)+"</b></td><td>"+esc(ROLE_PERMS[r])+"</td></tr>";}).join("");
    var dict=[["id_usuario","UUID","Identificador único"],["nombre_completo","Texto","Nombre y apellidos"],["correo","Texto","Correo electrónico único"],["rol","Selector","Rol del usuario"],["estado","Selector","Activo / Inactivo"],["fecha_creacion","Fecha","Creación automática"],["ultima_conexion","Fecha/Hora","Último login"]];
    document.getElementById("usersDictBody").innerHTML=dict.map(function(r){return "<tr><td><span class=\"mono\">"+esc(r[0])+"</span></td><td>"+esc(r[1])+"</td><td>"+esc(r[2])+"</td></tr>";}).join("");
    document.getElementById("userSearch").addEventListener("input",render);
    document.getElementById("userStateFilter").addEventListener("change",render);
    document.getElementById("newUserBtn").addEventListener("click",function(){openUser();});
    document.getElementById("userClose").addEventListener("click",closeUser); document.getElementById("userCancel").addEventListener("click",closeUser);
    document.getElementById("userSave").addEventListener("click",saveUser);
    document.getElementById("usersTableBody").addEventListener("click",function(e){
      var edit=e.target.closest("[data-edit]"); if(edit){openUser(edit.getAttribute("data-edit"));return;}
      var dis=e.target.closest("[data-disable]"); if(dis){var u=users.find(function(x){return x.id_usuario===dis.getAttribute("data-disable");}); if(u){u.estado="Inactivo";save();render();toast("Usuario desactivado");}}
    });
    document.getElementById("userOverlay").addEventListener("click",function(e){if(e.target===this)closeUser();});
    render();
  });
  window.CMMS_USUARIOS={getUsers:function(){return users.slice();},reload:load};
})();
