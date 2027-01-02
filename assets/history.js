/* =========================================================
   CMMS Biomédico · historial, notas, versiones y guía visual
   ========================================================= */

const HISTORY_KEY = "cmms_biomedico_historial_v1";
const NOTES_KEY = "cmms_biomedico_notas_v1";

const ACTION_META = {
  create: { label: "Creación", icon: "create", cls: "create" },
  update: { label: "Edición", icon: "update", cls: "update" },
  delete: { label: "Eliminación", icon: "delete", cls: "delete" },
  import: { label: "Importación", icon: "import", cls: "import" },
  export: { label: "Exportación", icon: "export", cls: "export" },
  reset: { label: "Restablecimiento", icon: "reset", cls: "system" },
  note: { label: "Nota", icon: "note", cls: "note" },
  document: { label: "Documento", icon: "description", cls: "note" },
  system: { label: "Hito", icon: "system", cls: "system" }
};

function historyUuid() {
  if (typeof uuid === "function") return uuid();
  return window.crypto && crypto.randomUUID
    ? crypto.randomUUID()
    : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (char) {
      const random = Math.random() * 16 | 0;
      return (char === "x" ? random : (random & 3 | 8)).toString(16);
    });
}
function historyNowStamp() {
  if (typeof nowStamp === "function") return nowStamp();
  const date = new Date();
  const pad = function (value) { return String(value).padStart(2, "0"); };
  return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate()) +
    "T" + pad(date.getHours()) + ":" + pad(date.getMinutes()) + ":" + pad(date.getSeconds());
}

const CHANGELOG = [
  {
    version: "0.7.2",
    date: "2027-01-01",
    title: "Órdenes de Trabajo: Módulo completo (Tabla, Kanban, Cierre, Kárdex de Repuestos, Calibración de Herramientas e Historial)",
    changes: [
      "Tipo: Funcionalidad operativa y trazabilidad.",
      "Órdenes incorpora 4 pestañas, 4 KPIs, vista Tabla/Tarjetas, Tablero Kanban, cierre técnico y drawer de lectura pura.",
      "El consumo valida stock, registra movimientos reales, actualiza el kárdex y alerta sobre stock mínimo.",
      "Se valida calibración de herramientas, se recomienda prioridad de apoyo vital y las OTs cerradas aparecen en Historial Anexo 7."
    ]
  },
  {
    version: "0.7.1",
    date: "2027-01-01",
    title: "Proveedores y Contratos: Diccionario de Datos en Proveedores y Selector Modal de Equipos en Contratos",
    changes: [
      "Tipo: Micro-ajuste de consistencia y usabilidad.",
      "Proveedores incorpora la cuarta pestaña Diccionario de Datos con catálogo de Proveedor y EvaluacionProveedor, chips filtrables y panel técnico.",
      "Contratos reemplaza los checkboxes inline por un resumen compacto y selector modal múltiple con buscador, filtro seleccionados, selección visible y limpieza.",
      "Se mantiene equipos_ids y compatibilidad con equipos_cubiertos al guardar contratos."
    ]
  },
  {
    version: "0.7.0",
    date: "2027-01-01",
    title: "Contratos: Módulo completo con Radar de Vigencias, vista dual y enlace Proveedores-Equipos",
    changes: [
      "Tipo: Funcionalidad operativa y trazabilidad.",
      "Contratos incorpora 3 pestañas, 4 KPIs, Radar de Vigencias configurable, filtros, vista dual Tabla/Tarjetas y drawer de lectura pura.",
      "Se sincronizan cmms_biomedico_contratos_v1, cmms_biomedico_documentos_contratos_v1, cmms_biomedico_proveedores_v1 y cmms_biomedico_equipos_v1.",
      "Altas y ediciones usan modal completo de 1024 px, enlaces M:N con equipos, gestión documental dedicada, renovación e historial por baja lógica."
    ]
  },
  {
    version: "0.6.9",
    date: "2027-01-01",
    title: "Proveedores: Vencimiento, evaluación crítica y Vinculación Activa",
    changes: [
      "Tipo: Micro-ajustes operativos.",
      "Listado de proveedores muestra badge rojo por certificación vencida y badge ámbar dentro de los próximos 60 días.",
      "La evaluación crítica con promedio menor a 2.5 permite marcar automáticamente al proveedor En_evaluacion tras confirmación.",
      "El detalle incluye Vinculación Activa con equipos, repuestos, herramientas/calibraciones y contratos asociados.",
      "La desactivación advierte sobre vínculos activos y exige confirmación del usuario."
    ]
  },
  {
    version: "0.6.8",
    date: "2026-12-31",
    title: "Herramientas: Disponibles ahora y alertas de préstamo vencido",
    changes: [
      "Tipo: Micro-ajustes operativos.",
      "Inventario y Calibración incorpora el filtro rápido Disponibles ahora con conteo dinámico.",
      "Disponibles ahora excluye herramientas dadas de baja, calibraciones vencidas o por vencer y préstamos activos.",
      "Historial de Préstamos muestra préstamos vencidos con badge rojo y retraso en días, devoluciones con retraso en ámbar y resumen de incidencias.",
      "Las fechas de devolución se normalizan a medianoche local para evitar desfases de zona horaria."
    ]
  },
  {
    version: "0.6.7",
    date: "2026-12-31",
    title: "Repuestos: Stock Mínimo y Solicitudes + Consumo por OS/Equipo",
    changes: [
      "Tipo: Funcionalidad operativa y trazabilidad.",
      "Repuestos incorpora alertas dinámicas de stock mínimo, solicitudes UGEM → Administración y Finanzas y flujo Pendiente → En compra / OC → Recibido.",
      "Se agrega la vista Consumo por OS / Equipo con KPIs, filtros, exportación CSV, registro de salidas y 9 consumos seed vinculados a los equipos biomédicos.",
      "Las solicitudes y los consumos asociados a OT generan eventos en la bitácora local con trazabilidad y iconografía Material Symbols Rounded.",
      "Se mantienen el cálculo de cantidad sugerida hasta el doble del mínimo, el fallback demostrativo y la sincronización en tiempo real con stock y movimientos."
    ]
  },
  {
    version: "0.6.6",
    date: "2026-12-31",
    title: "Estándar global de acciones y separación de calibraciones de equipos",
    changes: [
      "Tipo: Corrección visual y técnica.",
      "Equipos consolida Historial (`history`) al final de la fila superior de acciones específicas, junto a Documentos, Fotos y Etiqueta QR.",
      "La fila inferior de Acciones conserva únicamente los 3 botones CRUD universales: Ver detalle (`visibility`), Editar (`edit`) y Eliminar (`delete`).",
      "Historial.html filtra calibraciones de herramientas y acepta solo registros explícitamente vinculados a equipos por ambito, id_equipo o código existente en el catálogo de Equipos.",
      "AGENTS.md documenta la estructura obligatoria de `.row-actions-stack` con dos `.action-line`.",
      "Se eliminó el archivo temporal `.github.txt.kate-swp` y se ignorarán archivos temporales `*.kate-swp`."
    ]
  },
  {
    version: "0.6.5",
    date: "2026-12-30",
    title: "Equipos: Criticidad (Anexo 12) e Historial (Hoja de Vida Anexo 7)",
    changes: [
      "Tipo: Funcionalidad normativa y trazabilidad transversal.",
      "Equipos conserva 74 campos y fuente_clasificacion; agrega pestaña Criticidad (Anexo 12) con GE=Función+Riesgo+Mantenimiento, escala 1–10, criticidad dinámica y enlace Ver Historial.",
      "Historial.html consolida localStorage de OTs, Preventivos y Calibraciones con 16 eventos seed, filtros por equipo/tipo/búsqueda y checkbox de eventos de ejemplo.",
      "Se agregaron assets/data/historial-ejemplo.js y assets/historial.js, navegación Historial inmediatamente después de Reportes, diccionario HistorialEvento, drawer de lectura pura y exportación Excel/CSV.",
      "Actualizados CHANGELOG, histSeed(), Reglas de Uso y bitácora normativa."
    ]
  },
  {
    version: "0.6.4",
    date: "2026-12-29",
    title: "Reglas Universales UI/UX, Uniformidad Documentos/Fotos y Normalización Comercial",
    changes: [
      "Tipo: Estandarización transversal de UI/UX, normalización de datos maestros y limpieza de formularios.",
      "AGENTS.md incorpora las 5 Reglas Universales obligatorias (Uniformidad Documentos/Fotos, Normalización de Proveedor con excepción manual, Herencia Normativa con Override Técnico y ENUMs estrictos, Limpieza de Formularios y Trazabilidad Transversal de Auditoría).",
      "assets/gestor-documentos.js y assets/styles.css eliminan la zona .doc-dropzone y textos redundantes de arrastrar/soltar; cada ítem en Documentos y Fotos muestra exactamente 3 acciones (visibility, download, delete) bajo la barra folder_open Carpeta contenedora y un único botón principal Adjuntar (upload).",
      "Equipos, Repuestos y Herramientas unifican sus modales de Fotos reutilizando GestorDocumentos con confirmación y registro en Bitácora.",
      "Equipos normaliza proveedor_id como selector maestro leyendo cmms_biomedico_proveedores_v1 y cmms_biomedico_contactos_proveedores_v1, autocompletando nombre_empresa, contacto_principal y contacto_servicio_tecnico en readonly (con opción Otro / No registrado para carga manual).",
      "assets/data.js mueve registro_sanitario de Documentos a Identificacion y agrega estado_registro a READONLY (74 campos totales, preservando fuente_clasificacion y v0.6.3). assets/form.js oculta la sección Documentos y los campos de auditoría automática en Nuevo / Editar, mostrándolos en Diccionario y al final del drawer Ver Detalle.",
      "frecuencia_preventivo_dias se integra a los campos heredables con mapeo clínico exacto desde mpa_oficial (1→365, 2→180, 3→120 días), badge Heredado del catálogo / Personalizado y protección de override humano."
    ]
  },
  {
    version: "0.6.3",
    date: "2026-12-28",
    title: "Clasificación, herencia inteligente y hook clasificador_medico",
    changes: [
      "Tipo: Mejora de clasificación, herencia normativa y preparación de integración futura.",
      "Se agregó el campo fuente_clasificacion (Manual / Clasificador_IA / Mixto; fallback Manual en registros previos) en assets/data.js como gancho para POST /api/v1/clasificar junto con codigo_emd, clase_riesgo, puntaje_criticidad y criticidad (74 campos totales preservando v0.6.2).",
      "Regla A: puntaje_criticidad corregido a Math.min(10, Math.max(1, Math.round(GE / 2))) con GE = F + R + M (rango 4–20).",
      "Regla B: mapeo inteligente de grupo_numero (01–09) a categoria (forzando Soporte vital cuando es_apoyo_vital = true) y autocompletado de subcategoria con nombre_equipo_oficial.",
      "Regla C: badges de origen Heredado del catálogo / Personalizado en categoria, subcategoria, soporte_vital, puntaje_criticidad y criticidad; override humano inmutable durante la edición y transición automática de fuente_clasificacion a Mixto.",
      "Regla D: pre-sugerencia de criticidad (Alta/Media/Baja) solo cuando está vacía; clase_riesgo permanece 100 % manual.",
      "Regla E: orden visual reestructurado en la sección Clasificación (selector en cascada → banner resumen → categoria y subcategoria → resto de campos)."
    ]
  },
  {
    version: "0.6.2",
    date: "2026-12-28",
    title: "Catálogo Oficial Anexo 1, Calibraciones y Movimientos de Stock",
    changes: [
      "Tipo: Nueva funcionalidad normativa y trazabilidad inmutable.",
      "Se creó assets/data/catalogo_equipos_oficial.js con los 239 registros oficiales de los 9 grupos de Normas/ANEXOS/ANEXO 1.xlsx (compatible con file:// y http://, sin fetch).",
      "Equipos.html agrega la pestaña Catálogo Oficial (Anexo 1) con filtros por grupo/nombre, paginación 10/20/50, exportación Excel y administración restringida a UGEM/Admin/Desarrollador.",
      "EQUIPO incorpora vínculo opcional por id_catalogo (FK simple) más grupo_numero, subgrupo_numero, mpa_oficial y tiempo_mp_minutos (73 campos en Diccionario de Datos), selector en cascada con confirmación de cambios y badge amarillo clicable Sin homologar en la columna Clasificación.",
      "assets/ugem-equipamiento.js calcula carga anual preventiva Σ(cantidad × MPA × tiempo MP), técnicos requeridos (1.687 h/año, 35% MP), ingenieros clínicos y m² de taller desde el catálogo oficial.",
      "Herramientas.html integra la tabla inmutable calibracion (17 campos), pestaña Historial de Calibraciones ordenada por vencimiento próximo, botón add_circle en la fila superior de Acciones y actualización automática de fechas/estado/certificado de la herramienta.",
      "Repuestos.html integra la tabla inmutable movimiento_repuesto (14 campos), pestaña Movimientos de Stock con filtros por tipo/repuesto/equipo/OT, validaciones de stock posterior >= 0, alerta roja Stock bajo, toast y registro automático en Bitácora."
    ]
  },
  {
    version: "0.6.1",
    date: "2026-12-27",
    title: "Limpieza, roles de trabajo, unificación de rutas y gestión documental",
    changes: [
      "Tipo: Mejora de gobernanza, arquitectura y documentación.",
      "Se eliminó la carpeta heredada documentos/; todos los archivos de prueba viven en DEMOS/.",
      "AGENTS.md incorpora Roles y Flujo de Trabajo (Autor · Stitch · IA de Programación) y corrige el icono del botón Documentos en Acciones a attach_file (folder_open exclusivo para rutas en modales; description para cada archivo).",
      "Se actualizó README.md al estado real (~50%–55%, v0.6.1), eliminando referencias obsoletas a 6 temas, documentos/*.html y listado de documentos en el detalle del equipo.",
      "Se unificó assets/rutas.js con tope de 1,2 MB, subcarpetas DOC/FOTOS/CALIBRACION para equipo, repuesto, herramienta, proveedor, contrato y orden (OT, 6 dígitos), sufijo _v2 ante colisiones y separación de fotos/placas/QR en FOTOS/.",
      "Se creó docs/GESTION_DOCUMENTAL.md y se enlazó desde Normas/README_NORMAS.md."
    ]
  },
  {
    version: "0.5.18",
    date: "2026-12-26",
    title: "Modales 720 px e iconos separados",
    changes: [
      "Tipo: Corrección visual y funcional global.",
      "Documentos e Imágenes/Fotos usan el ancho estándar de 720 px y muestran la carpeta contenedora con folder_open.",
      "Los botones de adjuntos en todas las acciones usan attach_file con contador; los archivos documentales listados usan description.",
      "Los modales incluyen subida, Ver, Descargar y Eliminar; renombrar se conserva donde aplique.",
      "Se actualizó AGENTS.md y la Guía de estilo visual de Reglas de Uso."
    ]
  },
  {
    version: "0.5.17",
    date: "2026-12-26",
    title: "Cierre global sin Identificación Visual ni adjuntos en formularios",
    changes: [
      "Tipo: Corrección visual y funcional global.",
      "Repuestos eliminó por completo el bloque Identificación Visual y sus campos de código QR, foto y etiqueta del drawer y de Nuevo/Editar; Equipos, Repuestos y Herramientas conservan su gestión exclusiva en Acciones.",
      "Herramientas retiró la sección Identificación Visual de Nuevo/Editar y Ver; el Número de Serie permanece en Identificación.",
      "Equipos, Repuestos y Herramientas muestran badge numérico en Fotos y lo actualizan inmediatamente al agregar o eliminar fotografías.",
      "AGENTS.md y Reglas de Uso dejan explícita la prohibición global de medios y archivos adjuntos en Ver Detalle, Nuevo y Editar."
    ]
  },
  {
    version: "0.5.16",
    date: "2026-12-26",
    title: "Fotos contables, formularios sin adjuntos y DEMOS reales",
    changes: [
      "Tipo: Corrección funcional y actualización de datos demo.",
      "Equipos muestra en tabla y tarjetas un contador numérico de fotografías que incluye imagen principal, etiqueta/placa y galería; agregar o eliminar actualiza la vista inmediatamente.",
      "Nuevo y Editar ya no incluyen campos o controles de fotografía, etiqueta/placa, QR imagen, manual o documentos adjuntos; estos se gestionan desde Acciones.",
      "Los datos demo de Equipos apuntan a los archivos reales de DEMOS/: imágenes JPEG, Ficha Técnica, Certificado de Calibración y Registro Sanitario.",
      "Se actualizó AGENTS.md, el diccionario de ejemplos y Reglas de Uso."
    ]
  },
  {
    version: "0.5.15",
    date: "2026-12-25",
    title: "Retiro de medios redundantes y uniformidad de títulos",
    changes: [
      "Tipo: Corrección visual y funcional.",
      "Equipos deja de mostrar Código QR, fotografía, etiqueta/placa e Archivos adjuntos dentro de Ver Detalle; esas consultas y gestiones permanecen exclusivamente en sus acciones dedicadas.",
      "Los títulos de sección de Nuevo y Editar (.form-section h3) usan el mismo adorno vertical ::before que los títulos de Ver Detalle (.detail-group h4::before), en todos los módulos con modal lateral.",
      "Se fijó la regla global en AGENTS.md y se actualizaron histSeed() y Reglas de Uso en el historial."
    ]
  },
  {
    version: "0.5.14",
    date: "2026-12-21",
    title: "Normalización de detalle: drawers en lectura pura",
    changes: [
      "Tipo: Mejora funcional y de consistencia.",
      "Equipos, Repuestos, Herramientas, Proveedores y Usuarios normalizaron el drawer Ver Detalle: título e identificador a la izquierda, botón close a la derecha, secciones verticales de solo lectura y pie exclusivo con Cerrar.",
      "Se retiraron Editar, Eliminar, Documentos y acciones de gestión del cuerpo y pie de los drawers de visualización; estas operaciones permanecen en la columna Acciones.",
      "Se documentó en AGENTS.md la regla de Lectura Pura y se actualizó Reglas de Uso en el historial."
    ]
  },
  {
    version: "0.5.13",
    date: "2026-12-20",
    title: "Corrección: orden vertical de Repuestos y compatibilidad visual en Edge",
    changes: [
      "Tipo: Corrección visual y de compatibilidad.",
      "Repuestos.html se alineó al orden vertical único: Pestañas → 4 KPI → Fila 3 (Tabla | Tarjetas izquierda + Importar / Exportar / Nuevo repuesto derecha) → Fila 4 (buscador izquierda + selectores, filtros rápidos, Limpiar y contador derecha) → Tabla o Tarjetas.",
      "Se eliminaron reglas duplicadas de .rep-view-row, .rep-view-toggle, .segment, .rep-card-grid, .rep-card* y media queries en assets/repuestos.css, conservando solo estilos propios de Repuestos.",
      "Se normalizó en assets/styles.css el renderizado en Microsoft Edge (appearance: none, cursor: pointer, box-sizing: border-box en .btn y .segment; width: 100% en .rep-card-grid y .rep-card).",
      "Se añadió ?v=0.5.13 a styles.css y repuestos.css en Repuestos.html para evitar caché obsoleta en Edge."
    ]
  },
  {
    version: "0.5.12",
    date: "2026-12-20",
    title: "Corrección: CSS compartido global, orden vertical y Desarrollo visible por defecto",
    changes: [
      "Tipo: Corrección visual y funcional.",
      "Desarrollo.html queda visible por defecto durante el prototipado (rol inicial Desarrollador cuando no hay rol guardado en localStorage); solo se oculta al elegir Hospital, UGEM o Auditoría en Configuración.",
      "Se trasladaron a assets/styles.css los estilos compartidos de Fila 3 (.rep-view-row), selector Tabla | Tarjetas (36 px, 12.5 px, peso 500, icono 16 px), botones de acción (.rep-action-buttons), tarjetas (.rep-card-grid / .rep-card / .rep-card-actions), acciones en 2 filas (.row-actions-stack), modales de fotos/QR y panel colapsable Modo Desarrollador (.dev-panel).",
      "Equipos incorpora alternancia Tabla/Tarjetas, modales independientes de Documentos, Fotos y Etiqueta QR imprimible, y bloque colapsable Modo Desarrollador en Diccionario de Datos.",
      "Herramientas, Proveedores y Usuarios se alinearon al orden vertical único: Pestañas → 4 KPI → Fila 3 (Tabla | Tarjetas izquierda + Importar / Exportar / + Nuevo derecha) → Fila 4 (buscador izquierda + filtros/Limpiar/contador derecha) → Tabla o Tarjetas.",
      "Se agregó la regla en AGENTS.md exigiendo que todo componente visual compartido viva en assets/styles.css."
    ]
  },
  {
    version: "0.5.11",
    date: "2026-12-20",
    title: "Uniformización global, Desarrollo y Bitácora normativa",
    changes: [
      "Tipo: Mejora arquitectónica y normativa.",
      "Se estableció el orden vertical único: pestañas, KPI, vista/acciones, búsqueda/filtros y datos.",
      "Equipos incorpora fila estándar de vista y acciones; Repuestos y Herramientas conservan el patrón compartido.",
      "La bitácora interna de desarrollo se movió a Desarrollo.html y queda visible solo para Desarrollador.",
      "Bitacora.html ahora contiene Auditoría del Sistema, Cuidado Diario Anexo 11 y Uso/Tecnovigilancia Anexo 15.",
      "Configuración permite seleccionar Hospital, UGEM, Auditoría o Desarrollador para controlar el acceso de Desarrollo."
    ]
  },
  {
    version: "0.5.10",
    date: "2026-12-20",
    title: "Estándar visual global: cabeceras y acciones",
    changes: [
      "Tipo: Mejora de consistencia visual.",
      "Las cabeceras conservan únicamente Ayuda a la derecha; los botones operativos se trasladaron debajo de las tarjetas KPI.",
      "Repuestos y Herramientas muestran exactamente Importar, Exportar y Nuevo en ese orden.",
      "Se retiraron plantillas Demo/CSV de las barras operativas; esos datos se centralizan en Configuración.",
      "Tabla/Tarjetas comparte la altura y tipografía de los controles estándar y las tarjetas alinean acciones a la derecha.",
      "Cumplimiento Normativo del Anexo 1 usa el componente uniforme de cuatro tarjetas KPI."
    ]
  },
  {
    version: "0.5.9",
    date: "2026-12-20",
    title: "Gestión de Repuestos: UI operativa completa",
    changes: [
      "Tipo: Mejora funcional y de consistencia.",
      "Repuestos incorpora vista Tabla/Tarjetas, filtros rápidos y acciones estándar: compra, consumo, resguardo, documentos, fotos, QR, Ver, Editar y Eliminar.",
      "Documentos, fotografías y etiqueta QR usan diálogos independientes; el drawer Ver elimina el menú lateral.",
      "Crear y Editar comparten el modal completo de 1024 px con siete categorías del diccionario.",
      "Se añadió la pestaña Resguardo y Préstamos con etapas, modalidades, responsables, evidencia y estados físico-operativos.",
      "El Diccionario conserva tabla de 7 columnas y muestra el Panel Técnico únicamente a cuenta Desarrollador.",
      "Las plantillas Excel/CSV mantienen paridad con el diccionario y el dataset demo reimportable."
    ]
  },
  {
    version: "0.5.8",
    date: "2026-12-18",
    title: "Herramientas: inventario individual, vigencias y trazabilidad",
    changes: [
      "Tipo: Mejora funcional y corrección normativa.",
      "Herramientas incorpora Diccionario agrupado de 24 campos con tabla de 7 columnas, chips por categorías y Panel Técnico exclusivo de modo Desarrollador.",
      "Crear y Editar usan navegación lateral por Identificación, Identificación Visual, Clasificación, Metrología, Inventario y Resguardo.",
      "Se ajustó la consistencia visual v0.5.8: Crear y Editar usan el mismo modal de 1024 px y Ver presenta el detalle en un flujo vertical sin menú lateral.",
      "Inventario y Calibración reemplaza Norma por Precio (Bs), integra estado dentro de Próx. Calibración con vigencia visual y muestra ubicación física y desgaste por unidad.",
      "Cada unidad conserva su propio N° de Serie, código/QR y resguardo; los datasets demo incluyen numeroSerie, ubicacion, costo, vidaUtil y desgaste.",
      "KPI Cumplimiento Anexo 1 y pestaña normativa usan exactamente los mismos ítems y conteos evaluados.",
      "Editar abre el mismo modal completo que Crear, con campos editables para identificar y actualizar la unidad; el resguardo incorpora etapa, estado físico, nota, fotos, acta e Historial de Préstamos con alertas de deterioro.",
      "La importación CSV usa UTF-8 para conservar tildes; la carga de Excel/CSV valida la hoja y muestra errores sin confirmar registros no guardados."
    ]
  },
  {
    version: "0.5.7",
    date: "2026-12-17",
    title: "Herramientas: vistas normativas, modales y acciones estandarizadas",
    changes: [
      "Tipo: Mejora funcional y de consistencia.",
      "Las descargas demo Excel y CSV comparten las columnas y el formato del inventario exportado e incluyen el dataset completo para reimportación; Herramientas separa inventario, requerimientos y cumplimiento en tres pestañas.",
      "Documentos, fotografías y etiqueta UGEM se gestionan en modales independientes; el resguardo y el editor usan diseños más amplios con navegación maestro-detalle.",
      "Se estandarizó la columna Acciones en dos filas: acciones específicas del módulo arriba y Ver, Editar, Eliminar abajo."
    ]
  },
  {
    version: "0.5.6",
    date: "2026-12-17",
    title: "Tema clínico único y refinamiento visual",
    changes: [
      "Tipo: Mejora visual.",
      "Se unificó toda la aplicación en el tema clínico Claro de alto contraste y se retiró el selector de temas.",
      "Se ajustaron fondos, tarjetas, tablas, bordes y espaciado para una interfaz más limpia; códigos, fechas y métricas usan tipografía tabular."
    ]
  },
  {
    version: "0.5.5",
    date: "2026-12-17",
    title: "Cumplimiento UGEM, expediente compacto y resguardos",
    changes: [
      "Tipo: Mejora.",
      "Usuarios elimina referencias a la cuenta Administrador preexistente y Herramientas obtiene los Técnicos activos dinámicamente del padrón MOF.",
      "Herramientas fusiona los requerimientos y el indicador en Cumplimiento Normativo (Anexo 1), con resumen, brecha global y comparación 1×1 de Tabla 8 y Tabla 9.",
      "Inventarios compactos incorporan expediente de documentos, fotografías y QR, además de resguardo y las modalidades interna, externa e entrante.",
      "Herramientas y Repuestos registran responsables como Persona UGEM o Institución por convenio, sin edificios."
    ]
  },
  {
    version: "0.5.4",
    date: "2026-12-17",
    title: "Ficha técnica de Usuarios y centralización de plantillas Excel",
    changes: [
      "Tipo: Mejora.",
      "Se añadió en el Diccionario de Datos la Ficha Técnica del módulo con descripción, propósito normativo y limitaciones técnicas.",
      "Las páginas de Ayuda dedicadas eliminan el botón help propio y conservan solo Volver con arrow_back.",
      "Los enlaces de botones e iconos no muestran subrayado en estado normal, hover ni focus.",
      "Se centralizaron los Excel de datos muestra en plantillas/, incluido Usuarios.xlsx con 12 campos y el padrón UGEM de 6 referencias."
    ]
  },
  {
    version: "0.5.3",
    date: "2026-12-16",
    title: "Módulo de Usuarios, Roles y MOF UGEM (RM 0129/2026 Anexo 2)",
    changes: [
      "Tipo: Nuevo.",
      "Se incorporaron 4 pestañas: Personal UGEM; Organigrama (Tabla 2); Requisitos y Perfiles CMMS; y Diccionario de Datos con 12 campos.",
      "Se conserva la cuenta demo Administrador separada del padrón MOF, con una dotación de referencia de 6/6.",
      "La ficha lateral presenta correo y última conexión; la baja lógica se audita y conserva la trazabilidad.",
      "Se añadió la página de ayuda contextual AyudaUsuarios.html."
    ]
  },
  {
    version: "0.5.2",
    date: "2026-12-15",
    title: "Completar módulo de Gestión de Herramientas",
    changes: [
      "Tipo: Mejora.",
      "Se agregaron las 4 tarjetas KPI (Total, Calibraciones Vigentes, Requieren Atención y Cumplimiento UGEM), la funcionalidad completa de Importar/Exportar Excel con plantilla.",
      "Se cargó una base inicial con marcas y modelos realistas de equipamiento básico, especializado y herramientas manuales según RM 0129/2026."
    ]
  },
  {
    version: "0.5.1",
    date: "2026-12-15",
    title: "Reestructuración de Gestión de Herramientas con integración de Equipamiento UGEM",
    changes: [
      "Tipo: Mejora de arquitectura.",
      "Se eliminó la pestaña EQUIPAMIENTO UGEM de Configuración para integrarla en Gestión de Herramientas.",
      "Se reorganizó el módulo en Inventario de Herramientas, Requerimientos Normativos e Indicador de Cumplimiento; se agregaron campos de calibración, vida útil y documentación."
    ]
  },
  {
    version: "0.5.0",
    date: "2026-12-14",
    title: "Implementación de formularios de Equipamiento UGEM (Anexo 1)",
    changes: [
      "Tipo: Nuevo.",
      "Se creó la pestaña EQUIPAMIENTO UGEM con los formularios de Equipamiento Básico (27 ítems) y Especializado (19 ítems).",
      "Incluye cálculo automático según el Método de Requerimientos, modo manual, exportación al formato del Anexo 1 e indicador de cumplimiento del Anexo 8."
    ]
  },
  {
    version: "0.4.4",
    date: "2026-12-13",
    title: "Uniformidad entre módulos CRUD",
    changes: [
      "Tipo: Mejora de consistencia.",
      "Se unificaron los patrones visuales entre Equipos, Repuestos y Proveedores: paginación, acción de documentos, identificación visual (QR, fotografía y placa) y tarjetas KPI.",
      "Se actualizó la pestaña Reglas de Uso con los patrones estándar de módulos CRUD."
    ]
  },
  {
    version: "0.4.3",
    date: "2026-12-13",
    title: "Refinamientos finales de UX/UI",
    changes: [
      "Evaluaciones históricas en modo de solo lectura y semáforo configurable con umbrales iniciales de 2.0 y 3.5.",
      "Contadores de documentos: se muestra solo el clip cuando no hay archivos y el número cuando hay documentos.",
      "Proveedores, evaluaciones y contratos incluyen filtros de estado y fechas, además de paginación de 10 o 20 filas."
    ]
  },
  {
    version: "0.4.2",
    date: "2026-12-13",
    title: "Mejora · Corrección de consistencia visual y funcional",
    changes: [
      "Tipo: Mejora / Corrección de consistencia.",
      "Proveedores: la acción Ver abre un drawer derecho; se unificaron los cierres, medidas y comportamiento responsive.",
      "Equipos y contratos asociados a Proveedores: acciones de documentos con clip y contador visible, incluido el valor 0.",
      "Equipos y Proveedores/Contratos usan el componente reutilizable GestorDocumentos para carga, listado, vista, descarga y eliminación; las rutas de contratos siguen uploads/CONTRATOS/.",
      "Se creó la pestaña Reglas de Uso como estándar maestro para patrones, iconografía, acciones, rutas y responsive.",
      "Auditoría: Repuestos ya abría Ver en drawer y se normalizó el orden de sus acciones. Usuarios no tiene acción Ver ni documentos; Herramientas, Órdenes, Preventivo, Contratos, Planificación, Predictivo, Reportes y Configuración no presentan tablas CRUD con acciones Ver que migrar."
    ]
  },
  {
    version: "0.4.1",
    date: "2026-12-12",
    title: "Mejora · Refinamientos UI/UX y documentos de Proveedores",
    changes: [
      "Tipo: Mejora. Se refinó el módulo de Proveedores con roles corporativos, notas de especialidad y badge de contactos en drawer lateral.",
      "Se actualizó la columna a «Respuesta (h)».",
      "Se agregaron acciones de contratos y gestión simulada de documentos adjuntos."
    ]
  },
  {
    version: "0.4.0",
    date: "2026-12-12",
    title: "Implementación del Módulo de Proveedores",
    changes: [
      "Se creó la tabla y la interfaz completa de Gestión de Proveedores, incluyendo registro AGEMED y acreditación IBMETRO.",
      "Se añadieron evaluaciones de desempeño con semáforo y contratos asociados para trazabilidad integral.",
      "Se incorporaron importación/exportación Excel, filtros y validaciones de NIT, laboratorio y suspensión."
    ]
  },
  {
    version: "0.7",
    date: "2026-12-12",
    title: "UGEM, usuarios y exportación del Anexo 1",
    changes: [
      "Nueva tabla UGEM y pestaña Unidad de Gestión con cálculo automático según RM 0129/2026.",
      "Página Usuarios implementada con CRUD local, roles, permisos y usuario administrador inicial.",
      "Exportación del formulario oficial de requerimientos UGEM a Excel.",
      "Validaciones de responsables, recursos humanos, institución y valores negativos."
    ]
  },
  {
    version: "0.6",
    date: "2026-12-06",
    title: "Rutas de almacenamiento y campos de imagen protegidos",
    changes: [
      "Configuración → Rutas de Almacenamiento muestra la convención uploads/ por entidad y sus reglas.",
      "Los documentos guardan su ruta relativa y actualizan un .meta.json simulado en localStorage.",
      "El tipo «Otro» permite nombre personalizado y cada documento tiene una acción de carpeta para ver o copiar su ruta.",
      "Se añadió assets/img/faltante.svg y el detalle indica ruta, tamaño y formatos esperados cuando falta QR, fotografía o etiqueta.",
      "QR, fotografía y etiqueta/placa se cargan solo con «Subir imagen»; la ruta es de solo lectura y se asigna automáticamente.",
      "Se mantiene la compatibilidad con las imágenes de demostración assets/img/*-demo.svg.",
      "La portada se renombró de Inicio.html a index.html y el menú lateral apunta a la nueva ruta."
    ]
  },
  {
    version: "0.5.1",
    date: "2026-12-06",
    title: "Coherencia de nombres entre páginas y Excel",
    changes: [
      "Renombrado index.html a Equipos.html para que coincida con Repuestos.html.",
      "Renombrado Equipos_CMMS_Biomedico.xlsx a Equipos.xlsx y actualizadas las referencias del proyecto.",
      "Verificados los 14 enlaces del menú, el CRUD de equipos y la navegación desde cualquier página."
    ]
  },
  {
    version: "0.5",
    date: "2026-12-06",
    title: "Navegación completa, ayuda contextual y temas",
    changes: [
      "Menú lateral plano con 14 módulos y Bitácora separada al final.",
      "Encabezado uniforme con icono de ayuda contextual: descripción, propósito y limitaciones.",
      "Pestañas internas en todas las páginas y módulos marcados como «en construcción».",
      "Sistema de 6 temas visuales (Claro, Off White, Midgray, Nordic, Oscuro y Ubuntu) persistente.",
      "Menú hamburguesa y barra móvil; la barra lateral se convierte en panel deslizante.",
      "Convención de carpetas uploads/, plantillas de importación y metadatos .meta.json."
    ]
  },
  {
    version: "0.4",
    date: "2026-12-05",
    title: "Shell retráctil, medios y documentos",
    changes: [
      "Menú lateral retráctil con modo de solo iconos, tooltips y estado persistente.",
      "Icono de la vista actual antes del título de cada página.",
      "Documentos por equipo con carga, apertura en pestaña nueva, descarga y eliminación.",
      "Miniaturas de QR, fotografía y etiqueta/matrícula con marcadores cuando no hay imagen.",
      "Campos nuevos: EMDN, fecha y límites EOS, empresa proveedora, contacto principal, técnico responsable y datos DICOM.",
      "Encabezados de grupo en negrita y mejoras de detalle. Diccionario ampliado a 68 campos."
    ]
  },
  {
    version: "0.3",
    date: "2026-12-05",
    title: "Guía visual, historial y datos externos",
    changes: [
      "Tipografía Inter y set de iconos Material Symbols Rounded de Google Fonts.",
      "Vista «Historial y guía» con actividad automática, notas y versiones.",
      "Guía de tipografía, tamaños, colores, iconos, espaciados y componentes.",
      "Exportación a Excel, importación desde Excel/CSV y archivo de datos externo.",
      "Formulario con navegación lateral por categorías y scroll interno corregido."
    ]
  },
  {
    version: "0.2",
    date: "2026-12-04",
    title: "Catálogo y diccionario",
    changes: [
      "CRUD completo con validación de obligatorios y código interno único.",
      "Panel de detalle agrupado por las 10 categorías del esquema.",
      "Diccionario de datos con los 58 campos y búsqueda por texto.",
      "Filtros por estado, criticidad y categoría; persistencia en localStorage."
    ]
  },
  {
    version: "0.1",
    date: "2026-12-04",
    title: "Primer bosquejo",
    changes: [
      "Lectura de la pestaña Equipo de CMMS_Biomedico.xlsx.",
      "9 equipos de ejemplo derivados del esquema y del dashboard.",
      "Identidad visual sobria con acento teal y tarjetas blancas."
    ]
  }
];

let histItems = [];
let notes = [];
let historyTab = "actividad";
let historyFilter = "todos";

/* ---------- Persistencia ---------- */
function histSeed() {
  return [
    {
      id: historyUuid(), type: "system", at: "2027-01-01T23:50:34",
      title: "Órdenes de Trabajo: módulo completo y Kanban v0.7.2",
      detail: "Versión 0.7.2 · Órdenes incorpora flujo activo, Kanban, cierre, kárdex de repuestos, validación de herramientas, apoyo vital y enlace con Historial.",
      icon: "assignment"
    },
    {
      id: historyUuid(), type: "system", at: "2027-01-01T21:19:53",
      title: "Proveedores y Contratos: Diccionario y selector modal v0.7.1",
      detail: "Versión 0.7.1 · Proveedores agrega Diccionario de Datos y Contratos reemplaza equipos inline por un selector modal múltiple con buscador y resumen compacto.",
      icon: "menu_book"
    },
    {
      id: historyUuid(), type: "system", at: "2027-01-01T20:01:24",
      title: "Contratos: Módulo completo y Radar de Vigencias v0.7.0",
      detail: "Versión 0.7.0 · Contratos incorpora 3 pestañas, 4 KPIs, Radar configurable, vista Tabla/Tarjetas, drawer de lectura pura, gestión documental y enlace con Proveedores/Equipos.",
      icon: "gavel"
    },
    {
      id: historyUuid(), type: "system", at: "2027-01-01T04:18:24",
      title: "Proveedores: Badges de vencimiento y Vinculación Activa v0.6.9",
      detail: "Versión 0.6.9 · Proveedores incorpora alertas de certificación, confirmación de estado En_evaluacion ante desempeño crítico menor a 2.5 y resumen de vinculación activa en detalle.",
      icon: "apartment"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-31T23:47:44",
      title: "Herramientas: Disponibles ahora y préstamos vencidos v0.6.8",
      detail: "Versión 0.6.8 · Herramientas incorpora el filtro rápido Disponibles ahora con conteo dinámico y alerta de devolución vencida o devuelta con retraso en el Historial de Préstamos.",
      icon: "handyman"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-31T22:47:11",
      title: "Repuestos: Stock Mínimo y Solicitudes + Consumo por OS/Equipo v0.6.7",
      detail: "Versión 0.6.7 · Nuevas pestañas para alertas de stock mínimo, flujo de solicitudes UGEM→Administración y trazabilidad de consumo por OT/Equipo. Persistencia local de solicitudes, estado operativo, exportación CSV y datos de ejemplo de consumo.",
      icon: "inventory"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-31T21:17:37",
      title: "Acciones globales v0.6.6 e historial de equipos filtrado",
      detail: "Versión 0.6.6 · Equipos mueve Historial (`history`) a la fila superior de acciones específicas y deja la fila inferior con solo Ver, Editar y Eliminar. Historial normaliza calibraciones únicamente cuando están vinculadas a equipos mediante ambito equipo, id_equipo o código registrado; las calibraciones exclusivas de herramientas quedan excluidas.",
      icon: "history"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-30T22:48:30",
      title: "Criticidad Anexo 12 e Historial Hoja de Vida v0.6.5",
      detail: "Versión 0.6.5 · Equipos incorpora la pestaña Criticidad (Anexo 12) con calculadora GE Fennigkoh-Smith, aplicación al equipo seleccionado y trazabilidad de recálculo. Se crea Historial.html con agregador de OTs, Preventivos y Calibraciones reales, 16 eventos de ejemplo, filtros, resumen por equipo, drawer de lectura pura y exportación Excel/CSV. Se añade Historial después de Reportes en el menú global.",
      icon: "history"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-29T21:51:00",
      title: "Reglas Universales UI/UX y Normalización de Equipos v0.6.4",
      detail: "Versión 0.6.4 · AGENTS.md incorpora las 5 Reglas Universales. Eliminada .doc-dropzone de GestorDocumentos y styles.css; Documentos y Fotos unificados en Equipos, Repuestos y Herramientas con 3 acciones (visibility, download, delete) y botón Adjuntar. proveedor_id normalizado desde maestro Proveedores con excepción manual. registro_sanitario movido a Identificación, estado_registro readonly, campos de auditoría ocultos en Nuevo/Editar y visibles en Ver Detalle. Preservado fuente_clasificacion y herencia v0.6.3.",
      icon: "rule"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-28T23:42:00",
      title: "Clasificación, herencia inteligente y hook clasificador_medico v0.6.3",
      detail: "Versión 0.6.3 · Incorporado fuente_clasificacion (Manual / Clasificador_IA / Mixto) en Equipos (74 campos preservando v0.6.2). Mapeo automático grupo→categoria (Soporte vital si apoyo vital), subcategoria=nombre_equipo_oficial, escala GE/2 en puntaje_criticidad, badges Heredado del catálogo / Personalizado con override humano y pre-sugerencia segura de criticidad manteniendo clase_riesgo 100 % manual.",
      icon: "auto_awesome"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-28T00:05:00",
      title: "Catálogo Oficial Anexo 1, Calibraciones y Movimientos v0.6.2",
      detail: "Versión 0.6.2 · Catálogo oficial de 239 ítems (9 grupos de ANEXO 1.xlsx) en assets/data/catalogo_equipos_oficial.js compatible con file://. Equipos añade pestaña Catálogo Oficial, selector en cascada y vínculo opcional id_catalogo (73 campos). ugem-equipamiento.js calcula carga preventiva, técnicos y m² de taller. Herramientas suma calibracion (17 campos inmutables) e Historial de Calibraciones. Repuestos suma movimiento_repuesto (14 campos inmutables), filtros por equipo/OT y alerta roja Stock bajo.",
      icon: "menu_book"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-27T21:20:00",
      title: "Limpieza, roles y gestión documental v0.6.1",
      detail: "Versión 0.6.1 · Eliminada la carpeta obsoleta documentos/ (pruebas centralizadas en DEMOS/). AGENTS.md incorpora roles (Autor · Stitch · IA) y corrige Documentos a attach_file. README.md actualizado a v0.6.1 (~50%–55%). assets/rutas.js unifica DOC/FOTOS/CALIBRACION (OT 6 dígitos, tope 1,2 MB, sufijo _v2). Creado docs/GESTION_DOCUMENTAL.md y enlazado en Normas/README_NORMAS.md.",
      icon: "description"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-26T01:24:30",
      title: "Modales 720 px e iconos adjuntos normalizados v0.5.18",
      detail: "Versión 0.5.18 · Documentos e Imágenes/Fotos usan 720 px, muestran carpeta contenedora y acciones Ver/Descargar/Eliminar. Los adjuntos usan attach_file, los archivos description y folder_open solo representa la ruta.",
      icon: "folder_open"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-26T00:31:52",
      title: "Cierre global de Identificación Visual y adjuntos v0.5.17",
      detail: "Versión 0.5.17 · Repuestos eliminó Identificación Visual del drawer y formularios. Herramientas trasladó el Número de Serie a Identificación. Equipos, Repuestos y Herramientas actualizan el badge de Fotos al agregar o eliminar imágenes.",
      icon: "visibility"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-26T00:03:37",
      title: "Contador de fotos, adjuntos fuera de formularios y DEMOS reales v0.5.16",
      detail: "Versión 0.5.16 · Equipos calcula y actualiza inmediatamente el badge de fotografías en tabla/tarjetas. Nuevo y Editar excluyen controles de fotografía, QR, etiqueta y manual/documentos. Los datos demo usan los archivos reales de DEMOS/.",
      icon: "photo_camera"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-25T23:49:23",
      title: "Medios redundantes retirados y títulos uniformados v0.5.15",
      detail: "Versión 0.5.15 · Equipos elimina Código QR, fotografía, etiqueta/placa y Archivos adjuntos del drawer Ver Detalle; quedan gestionados desde sus acciones dedicadas. Nuevo y Editar usan el mismo adorno vertical ::before que los títulos de detalle.",
      icon: "visibility"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-21T00:36:30",
      title: "Drawers normalizados en lectura pura v0.5.14",
      detail: "Versión 0.5.14 · Equipos, Repuestos, Herramientas, Proveedores y Usuarios usan drawers de detalle de solo lectura: X close arriba a la derecha y único pie Cerrar. Se retiraron acciones de edición, eliminación, documentos y reposición del contenido/pie de visualización.",
      icon: "visibility"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-20T23:48:00",
      title: "Repuestos alineado y normalización visual en Edge v0.5.13",
      detail: "Versión 0.5.13 · Repuestos.html sigue el orden vertical único con Fila 3 sobre Fila 4. Se limpiaron estilos duplicados de assets/repuestos.css y se añadieron reglas de compatibilidad Edge en assets/styles.css con cache-busting ?v=0.5.13.",
      icon: "build"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-20T23:25:00",
      title: "Uniformización visual global y Desarrollo visible por defecto v0.5.12",
      detail: "Versión 0.5.12 · Desarrollo visible por defecto si no existe rol guardado. CSS compartido globalizado en assets/styles.css (.rep-view-row, Tabla/Tarjetas, .rep-card-grid, .row-actions-stack, .dev-panel). Equipos, Herramientas, Proveedores y Usuarios alineados al orden vertical único con vista Tabla/Tarjetas y acciones en 2 filas.",
      icon: "dashboard_customize"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-20T22:54:40",
      title: "Desarrollo y Bitácora normativa v0.5.11",
      detail: "Versión 0.5.11 · Desarrollo.html reemplaza la bitácora interna, con acceso exclusivo a Desarrollador. Bitacora.html se convirtió en registro clínico-normativo con Auditoría, Cuidado Diario Anexo 11 y Uso/Tecnovigilancia Anexo 15.",
      icon: "history_edu"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-20T20:40:11",
      title: "Estándar visual global v0.5.10",
      detail: "Versión v0.5.10 · Se normalizaron cabeceras, barras de tres acciones, selector Tabla/Tarjetas y KPI de cumplimiento. Repuestos y Herramientas conservan Ayuda en la cabecera y los controles operativos bajo las tarjetas KPI.",
      icon: "palette"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-20T19:09:50",
      title: "Gestión de Repuestos v0.5.9",
      detail: "Versión v0.5.9 · Repuestos incorpora vistas Tabla/Tarjetas, filtros rápidos y acciones estandarizadas en dos filas. Documentos, fotos y QR son modales independientes; Ver usa drawer sin menú lateral y Crear/Editar comparte el modal de 1024 px. Se agregó Resguardo y Préstamos y el Panel Técnico exclusivo de Desarrollador.",
      icon: "inventory_2"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-18T22:08:00",
      title: "Herramientas: individualización y trazabilidad v0.5.8",
      detail: "Versión v0.5.8 · Inventario individual por N° de Serie con Precio (Bs), ubicación, desgaste y barra de vigencia; Cumplimiento Anexo 1 comparte el mismo cálculo con la tabla normativa; Crear y Editar usan el mismo modal de 1024 px con navegación por categorías y Ver muestra el detalle verticalmente sin menú lateral. La cadena de custodia conserva el historial de préstamos y la importación CSV valida UTF-8, éxito y persistencia.",
      icon: "handyman"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-17T22:25:00",
      title: "Herramientas: vistas normativas, modales y acciones estandarizadas",
      detail: "Versión v0.5.7 · Las descargas demo Excel y CSV comparten las columnas y el formato del inventario exportado e incluyen el dataset completo para reimportación; Herramientas separa inventario, requerimientos y cumplimiento en tres pestañas. Documentos, fotografías y etiqueta UGEM se gestionan en modales independientes; el resguardo y el editor usan diseños más amplios con navegación maestro-detalle. Se estandarizó la columna Acciones en dos filas.",
      icon: "handyman"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-17T20:00:00",
      title: "Tema clínico único y refinamiento visual",
      detail: "Versión v0.5.6 · Se unificó toda la aplicación en el tema clínico Claro de alto contraste y se retiró el selector de temas. Se ajustaron fondos, tarjetas, tablas, bordes y espaciado; códigos, fechas y métricas usan tipografía tabular.",
      icon: "palette"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-17T16:18:32",
      title: "Cumplimiento UGEM, expediente compacto y resguardos",
      detail: "Versión v0.5.5 · Se fusionó el cumplimiento normativo en Herramientas; los Técnicos se leen del padrón activo de Usuarios; se muestran técnicos, inventario, barra global y brecha; se comparan los ítems 1×1 de Tabla 8 y Tabla 9. Se añadieron acciones compactas y expediente, y control de Personas/Instituciones en Herramientas y Repuestos.",
      icon: "rule"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-17T00:00:00",
      title: "Ficha técnica de Usuarios y centralización de plantillas",
      detail: "Versión v0.5.4 · Se añadió la Ficha Técnica al Diccionario de Datos, se corrigió la ayuda dedicada a solo arrow_back/Volver, se eliminaron subrayados en enlaces tipo botón y se centralizaron los Excel de referencia en plantillas/, con Usuarios.xlsx y 6 registros UGEM.",
      icon: "rule"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-16T00:00:00",
      title: "Módulo de Usuarios, Roles y MOF UGEM (RM 0129/2026 Anexo 2)",
      detail: "Versión v0.5.3 · 4 pestañas: Personal UGEM, Organigrama (Tabla 2), Requisitos y Perfiles CMMS y Diccionario de Datos (12 campos). Se conserva la cuenta demo Administrador separada del padrón MOF (6/6); ficha lateral con correo y última conexión; baja lógica auditada y ayuda contextual AyudaUsuarios.html.",
      icon: "group"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-15T23:18:44",
      title: "Completar módulo de Gestión de Herramientas",
      detail: "Versión v0.5.2 · Tipo: Mejora. Se agregaron 4 KPI funcionales, Importar/Exportar Excel con plantilla y seed data RM 0129/2026.",
      icon: "handyman"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-13T00:00:00",
      title: "Uniformidad entre módulos CRUD",
      detail: "Versión v0.4.4 · Tipo: Mejora de consistencia. Se unificaron los patrones de Equipos, Repuestos y Proveedores: paginación, documentos, identificación visual y tarjetas KPI. Se actualizó la pestaña Reglas de Uso.",
      icon: "rule"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-13T00:00:00",
      title: "Unificación de patrones y Reglas de Uso",
      detail: "Versión v0.4.2 · Tipo: Mejora / Corrección de consistencia. Se corrigió el detalle de Proveedores a drawer, se unificó GestorDocumentos para Equipos y contratos, se estandarizaron los contadores de documentos y se documentó la auditoría de módulos.",
      icon: "rule"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-12T23:40:41",
      title: "Refinamientos UI/UX y documentos de Proveedores",
      detail: "Versión v0.4.1 · Tipo: Mejora. Roles corporativos de contacto, notas de especialidad, drawer de contactos, columna Respuesta (h), acciones de contrato y documentos simulados.",
      icon: "contact_page"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-12T22:18:55",
      title: "Implementación del Módulo de Proveedores",
      detail: "Versión v0.4.0 · Se creó la tabla y la interfaz completa de proveedores con registro AGEMED, acreditación IBMETRO, tiempo de respuesta ≤ 72 h, evaluaciones y contratos asociados.",
      icon: "apartment"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-12T20:50:32",
      title: "Nueva tabla UGEM",
      detail: "Versión v0.3.0 · Se creó la tabla UGEM en el Excel para almacenar datos institucionales, infraestructura y recursos humanos según RM 0129/2026.",
      icon: "local_hospital"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-12T20:49:32",
      title: "Pestaña Unidad de Gestión",
      detail: "Versión v0.3.0 · Se agregó la pestaña UNIDAD DE GESTIÓN con cálculo automático y modo manual.",
      icon: "settings"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-12T20:48:32",
      title: "Página Usuarios",
      detail: "Versión v0.3.0 · Se implementó la gestión de roles, permisos y seed inicial de administrador.",
      icon: "group"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-12T20:47:32",
      title: "Exportación Formulario Anexo 1",
      detail: "Versión v0.3.0 · Se implementó la exportación al Formulario Oficial del Anexo 1 de RM 0129/2026.",
      icon: "download"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-05T11:20:00",
      title: "Menú retráctil y documentos por equipo",
      detail: "Se añadió navegación de solo iconos, medios de identificación, EMDN, EOS y gestión de documentos adjuntos.",
      icon: "attach_file"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-05T10:40:00",
      title: "Guía visual e historial incorporados",
      detail: "Se añadió tipografía Inter, iconos Material Symbols Rounded, bitácora de acciones y guía de estilo.",
      icon: "palette"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-05T10:25:00",
      title: "Exportación e importación de datos",
      detail: "El catálogo puede descargarse a Excel y volver a cargarse desde Excel o CSV.",
      icon: "download"
    },
    {
      id: historyUuid(), type: "system", at: "2026-12-05T10:10:00",
      title: "Formulario corregido",
      detail: "Scroll interno y navegación por categorías habilitados en el alta y la edición.",
      icon: "edit_note"
    },
    {
      id: historyUuid(), type: "create", at: "2026-12-04T09:00:00",
      title: "Prototipo creado con 9 equipos de ejemplo",
      detail: "Catálogo inicial, diccionario de 58 campos y navegación general.",
      icon: "add_circle"
    }
  ];
}

function noteSeed() {
  return [
    {
      id: historyUuid(), tag: "Cambio mayor", at: "2026-12-05T10:30:00",
      title: "Conectar el prototipo con el backend real",
      text: "Definir API, autenticación y roles. El formulario ya refleja el esquema; falta persistencia compartida y control de permisos por sede."
    },
    {
      id: historyUuid(), tag: "Pendiente", at: "2026-12-05T10:05:00",
      title: "Validar el diccionario con el área biomédica",
      text: "Revisar obligatoriedad, reglas y fases MVP/Extendido con los responsables de equipo médico antes de implementar."
    },
    {
      id: historyUuid(), tag: "Idea", at: "2026-12-04T16:20:00",
      title: "Órdenes de trabajo desde la ficha del equipo",
      text: "Agregar una pestaña de historial de mantenimiento, calibraciones y eventos por equipo, enlazada al módulo de OT."
    }
  ];
}

function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) { histItems = parsed; return; }
    }
  } catch (e) { /* sin almacenamiento */ }
  histItems = histSeed();
  saveHistory();
}
function saveHistory() {
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(histItems)); } catch (e) { /* solo lectura */ }
}
function loadNotes() {
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) { notes = parsed; return; }
    }
  } catch (e) { /* sin almacenamiento */ }
  notes = noteSeed();
  saveNotes();
}
function saveNotes() {
  try { localStorage.setItem(NOTES_KEY, JSON.stringify(notes)); } catch (e) { /* solo lectura */ }
}

/* ---------- Registro ---------- */
function logAction(type, title, detail, icon) {
  const meta = ACTION_META[type] || ACTION_META.system;
  histItems.unshift({
    id: historyUuid(),
    type: type,
    at: historyNowStamp(),
    title: title,
    detail: detail || "",
    icon: icon || meta.icon
  });
  if (histItems.length > 400) histItems.length = 400;
  saveHistory();
  if (document.getElementById("activityList")) {
    fillHistoryFilter();
    renderHistorySummary();
    renderActivity();
  }
}

/* ---------- Actividad ---------- */
function renderHistorySummary() {
  const el = document.getElementById("historySummary");
  if (!el) return;
  const created = histItems.filter(function (h) { return h.type === "create"; }).length;
  const edited = histItems.filter(function (h) { return h.type === "update"; }).length;
  const last = histItems[0];
  el.innerHTML =
    '<span class="chip"><b>' + histItems.length + '</b> acciones registradas</span>' +
    '<span class="chip"><b>' + created + '</b> creaciones</span>' +
    '<span class="chip"><b>' + edited + '</b> ediciones</span>' +
    '<span class="chip"><b>' + notes.length + '</b> notas</span>' +
    '<span class="chip">Última: <b>' + (last ? esc(fmtDateTime(last.at)) : "—") + '</b></span>';
}

function renderActivity() {
  const list = document.getElementById("activityList");
  if (!list) return;
  const filtered = historyFilter === "todos"
    ? histItems
    : histItems.filter(function (h) { return h.type === historyFilter; });

  document.getElementById("historyCount").textContent = filtered.length + " de " + histItems.length + " acciones";

  list.innerHTML = filtered.length ? filtered.map(function (h) {
    const meta = ACTION_META[h.type] || ACTION_META.system;
    return '<div class="act">' +
      '<div class="act-icon ' + meta.cls + '"><span class="ic material-symbols-rounded">' + esc(h.icon || meta.icon) + '</span></div>' +
      '<div class="act-main">' +
        '<div class="act-title">' + esc(h.title) + '</div>' +
        (h.detail ? '<div class="act-detail">' + esc(h.detail) + '</div>' : "") +
      '</div>' +
      '<div class="act-meta"><b>' + esc(meta.label) + '</b>' + esc(fmtDateTime(h.at)) + '</div>' +
    '</div>';
  }).join("") :
    '<div class="empty"><span class="ic material-symbols-rounded">history</span><h3>Sin actividad para este filtro</h3><p>Las acciones sobre equipos, notas y archivos se registran aquí automáticamente.</p></div>';
}

function fillHistoryFilter() {
  const sel = document.getElementById("historyFilter");
  if (!sel) return;
  const present = {};
  histItems.forEach(function (h) { present[h.type] = true; });
  const opts = [{ id: "todos", label: "Toda la actividad" }].concat(
    Object.keys(ACTION_META).filter(function (k) { return present[k]; }).map(function (k) {
      return { id: k, label: ACTION_META[k].label };
    })
  );
  sel.innerHTML = opts.map(function (o) {
    return '<option value="' + o.id + '"' + (historyFilter === o.id ? " selected" : "") + ">" + esc(o.label) + "</option>";
  }).join("");
}

/* ---------- Notas ---------- */
function tagClass(tag) {
  const map = { "Pendiente": "pendiente", "Idea": "idea", "Decisión": "decision", "Cambio mayor": "cambio", "Guía": "guia" };
  return map[tag] || "guia";
}
function renderNotes() {
  const el = document.getElementById("notesList");
  if (!el) return;
  el.innerHTML = notes.length ? notes.map(function (n) {
    return '<div class="note-item">' +
      '<div class="note-head"><div class="note-title">' + esc(n.title) + '</div>' +
        '<span class="mini-badge ' + tagClass(n.tag) + '">' + esc(n.tag) + '</span></div>' +
      '<div class="note-text">' + esc(n.text) + '</div>' +
      '<div class="note-foot"><span>' + esc(fmtDateTime(n.at)) + '</span>' +
        '<button class="note-del" data-note-del="' + esc(n.id) + '">Eliminar</button></div>' +
    '</div>';
  }).join("") :
    '<div class="card"><div class="empty"><span class="ic material-symbols-rounded">note</span><h3>Sin notas todavía</h3><p>Agrega pendientes, ideas o decisiones para la siguiente iteración.</p></div></div>';
}

function addNote(e) {
  e.preventDefault();
  const title = document.getElementById("noteTitle").value.trim();
  const text = document.getElementById("noteText").value.trim();
  const tag = document.getElementById("noteTag").value;
  if (!title || !text) { toast("Completa el título y el detalle de la nota"); return; }
  notes.unshift({ id: historyUuid(), tag: tag, at: historyNowStamp(), title: title, text: text });
  saveNotes();
  renderNotes();
  renderHistorySummary();
  logAction("note", "Nota agregada: " + title, "Tipo: " + tag + ".", "note_add");
  e.target.reset();
  toast("Nota guardada");
}

function deleteNote(id) {
  const note = notes.find(function (n) { return n.id === id; });
  if (!note) return;
  askConfirm({
    title: "Eliminar nota",
    message: "Se eliminará la nota <strong>" + esc(note.title) + "</strong>.",
    confirmLabel: "Eliminar nota",
    onConfirm: function () {
      notes = notes.filter(function (n) { return n.id !== id; });
      saveNotes();
      renderNotes();
      renderHistorySummary();
      logAction("note", "Nota eliminada: " + note.title, "La nota se quitó de la lista.", "delete");
      toast("Nota eliminada");
    }
  });
}

/* ---------- Versiones ---------- */
function renderChangelog() {
  const version = document.getElementById("currentVersion");
  const list = document.getElementById("changelogList");
  if (!version || !list) return;
  version.textContent = "v" + CHANGELOG[0].version;
  list.innerHTML = CHANGELOG.map(function (v) {
    return '<div class="change-item">' +
      '<div class="change-head"><span>v' + esc(v.version) + " · " + esc(v.title) + '</span><span class="change-date">' + esc(fmtDate(v.date)) + '</span></div>' +
      '<ul class="change-list">' + v.changes.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul>" +
    '</div>';
  }).join("");
}

/* ---------- Guía de estilo ---------- */
function typeRow(label, sample, size, weight, line) {
  return '<div class="type-row">' +
    '<span class="type-sample" style="font-size:' + size + 'px;font-weight:' + weight + (line ? ";line-height:" + line : "") + '">' + sample + '</span>' +
    '<span class="type-meta">' + label + " · " + size + "px / " + weight + '</span></div>';
}
function swatch(name, varName) {
  return '<div class="swatch"><div class="swatch-color" style="background:var(' + varName + ')"></div>' +
    '<div class="swatch-label"><b>' + name + '</b><code>' + varName + '</code></div></div>';
}
function statusSwatch(name, foreground, background) {
  return '<div class="swatch"><div class="swatch-color" style="display:grid;place-items:center;background:var(' + background + ');color:var(' + foreground + ');font-weight:650">Aa</div>' +
    '<div class="swatch-label"><b>' + name + '</b><code>' + foreground + ' / ' + background + '</code></div></div>';
}
function iconCell(name) {
  return '<div class="icon-cell"><span class="material-symbols-rounded">' + name + '</span><span class="lbl">' + name.replace(/_/g, " ") + '</span></div>';
}
function renderGuide() {
  const el = document.getElementById("guideContent");
  if (!el) return;

  const typeRows =
    typeRow("H1 · título de página", "Catálogo de equipos", 24, 650, 1.2) +
    typeRow("H2 · detalle", "Ventilador mecánico", 19, 650, 1.25) +
    typeRow("H3 · sección", "Identificación", 13.3, 650) +
    typeRow("Cuerpo base", "Administra el parque tecnológico de la institución.", 14, 400, 1.5) +
    typeRow("Tabla", "Ventilador mecánico · BIO-UCI-0001", 12.6, 400) +
    typeRow("Etiqueta de campo", "Código interno", 11.8, 600) +
    typeRow("Microtexto / ayuda", "Único y no reutilizable ni tras la baja", 10.4, 400) +
    typeRow("Eyebrow / tabla", "INVENTARIO BIOMÉDICO", 10, 650);

  const colors =
    swatch("Fondo principal", "--bg-surface") +
    swatch("Tarjeta", "--bg-card") +
    swatch("Superficie baja", "--bg-surface-low") +
    swatch("Texto principal", "--text-primary") +
    swatch("Texto secundario", "--text-secondary") +
    swatch("Borde hairline", "--border-hairline") +
    swatch("Borde de componente AA", "--border-contrast") +
    swatch("Primario", "--color-primary") +
    swatch("Texto sobre primario", "--on-primary") +
    swatch("Tint activo", "--primary-tint") +
    swatch("Texto sobre tint", "--on-primary-tint") +
    statusSwatch("Éxito", "--success", "--success-bg") +
    statusSwatch("Alerta", "--warning", "--warning-bg") +
    statusSwatch("Error", "--error", "--error-bg") +
    statusSwatch("Información", "--info", "--info-bg");
  el.innerHTML =
    '<div class="guide-grid">' +

      '<div class="guide-card span-2">' +
        '<h3>Tipografía</h3>' +
        '<p><b>Inter</b> se usa en interfaz, jerarquía y etiquetas. <b>JetBrains Mono</b> con cifras tabulares se reserva para códigos institucionales, PN, registros SIB, fechas DD/MM/YYYY y montos Bs.</p>' +
        '<div class="specimen">' + typeRows + '</div>' +
        '<p style="margin-bottom:0">Pesos usados: <b>400</b> lectura, <b>550</b> botones, <b>600</b> etiquetas y nombres, <b>650</b> títulos y cifras. Interlineado 1.5 en texto corrido y 1.2–1.3 en títulos.</p>' +
      '</div>' +

      '<div class="guide-card">' +
        '<h3>Iconografía</h3>' +
        '<p><b>Material Symbols Rounded</b> (Google Fonts), eje óptico 24, peso 400; en el ítem activo se usa peso 500 y relleno 1.</p>' +
        '<div class="icon-grid">' +
          iconCell("monitor_heart") + iconCell("grid_view") + iconCell("menu_book") + iconCell("history") + iconCell("add") +
          iconCell("search") + iconCell("upload") + iconCell("download") + iconCell("visibility") + iconCell("edit") +
          iconCell("delete") + iconCell("filter_alt") + iconCell("inventory_2") + iconCell("monitoring") + iconCell("warning") +
          iconCell("check_circle") + iconCell("note") + iconCell("palette") + iconCell("database") + iconCell("calendar_month") +
          iconCell("attach_file") + iconCell("folder_open") + iconCell("description") + iconCell("photo_camera") + iconCell("qr_code_2") +
          iconCell("badge") + iconCell("chevron_left") +
        '</div>' +
        '<div class="size-list" style="margin-top:12px">' +
          '<div class="size-row"><span>14 px</span><span class="size-bar" style="width:14px"></span><span>Indicadores dentro de texto y tablas.</span></div>' +
          '<div class="size-row"><span>16 px</span><span class="size-bar" style="width:16px"></span><span>Buscador y avisos.</span></div>' +
          '<div class="size-row"><span>18 px</span><span class="size-bar" style="width:18px"></span><span>Botones, acciones de fila y navegación.</span></div>' +
          '<div class="size-row"><span>22 px</span><span class="size-bar" style="width:22px"></span><span>Marca y encabezados especiales.</span></div>' +
          '<div class="size-row"><span>36 px</span><span class="size-bar" style="width:36px"></span><span>Estados vacíos.</span></div>' +
        '</div>' +
      '</div>' +

      '<div class="guide-card">' +
        '<h3>Color</h3>' +
        '<p>La paleta biomédica usa el ancla <code>#0D5C53</code>, texto oscuro de alto contraste y bordes sutiles <code>#E2E8F0</code>. El contraste de texto normal mantiene un mínimo de <b>4.5:1</b> según WCAG AA.</p>' +
        '<div class="swatches">' + colors + '</div>' +
      '</div>' +

      '<div class="guide-card span-2">' +
        '<h3>Tema clínico único</h3>' +
        '<p>El sistema adopta un tema clínico Claro fijo de alto contraste; no hay selector ni cambio de paleta. El fondo general es <code>#F8FAFC</code>, las tarjetas y tablas son blancas (<code>#FFFFFF</code>), los bordes usan <code>#E2E8F0</code> y el primario es <code>#0D5C53</code> con tinte activo <code>#E6F2F0</code> y texto <code>#00433C</code>.</p>' +
        '<p style="margin:10px 0 0">Códigos, fechas y métricas emplean <b>JetBrains Mono</b> con cifras tabulares. La claridad y el contraste se mantienen de forma consistente en todos los módulos.</p>' +
      '</div>' +

      '<div class="guide-card">' +
        '<h3>Espaciado, radios y sombra</h3>' +
        '<p>Ritmo de 4 px. Los contenedores usan radios de 8–10 px; los modales, 14 px.</p>' +
        '<div class="space-list">' +
          '<div class="space-row"><span>4 px</span><span class="space-bar" style="width:4px"></span></div>' +
          '<div class="space-row"><span>8 px</span><span class="space-bar" style="width:8px"></span></div>' +
          '<div class="space-row"><span>12 px</span><span class="space-bar" style="width:12px"></span></div>' +
          '<div class="space-row"><span>16 px</span><span class="space-bar" style="width:16px"></span></div>' +
          '<div class="space-row"><span>22 px</span><span class="space-bar" style="width:22px"></span></div>' +
          '<div class="space-row"><span>34 px</span><span class="space-bar" style="width:34px"></span></div>' +
        '</div>' +
        '<p style="margin:12px 0 0">Radios: <code>7px</code> controles, <code>8–10px</code> tarjetas, <code>14px</code> modales y <code>999px</code> píldoras. El contraste de texto no depende del color del borde.</p>' +
      '</div>' +

      '<div class="guide-card">' +
        '<h3>Controles y estados</h3>' +
        '<p>Alturas compactas, bordes de 1 px y foco teal de 3 px.</p>' +
        '<div class="component-row">' +
          '<button class="btn primary" type="button">' + ICONS.plus + 'Nuevo equipo</button>' +
          '<button class="btn" type="button">' + ICONS.download + 'Exportar</button>' +
          '<button class="btn danger" type="button">' + ICONS.trash + 'Eliminar</button>' +
        '</div>' +
        '<div class="component-row">' +
          '<span class="badge b-ok"><i></i>Operativo</span>' +
          '<span class="badge b-warn"><i></i>En mantenimiento</span>' +
          '<span class="badge b-danger">Alta</span>' +
          '<span class="mini-badge req">Obligatorio</span>' +
          '<span class="mini-badge mvp">MVP</span>' +
        '</div>' +
        '<div class="component-row">' +
          '<input class="input" style="max-width:190px" placeholder="Texto de ejemplo">' +
          '<select class="select" style="max-width:150px"><option>Seleccionar…</option></select>' +
        '</div>' +
        '<p style="margin:10px 0 0">Botón primario: 8×13 px, texto 12.8/550, icono 18 px. Campo: 8×10 px, texto 13 px, radio 8 px.</p>' +
      '</div>' +

      '<div class="guide-card">' +
        '<h3>Estructura de la pantalla</h3>' +
        '<p>Shell de <b>14 módulos</b> con barra lateral de <b>238 px</b> que se contrae a <b>68 px</b> en modo de solo iconos. En móvil se convierte en panel deslizante con botón hamburguesa. El contenido llega hasta <b>1440 px</b> con 28–34 px de margen.</p>' +
        '<p>Cada página repite el mismo encabezado: eyebrow, icono, H1, descripción, acciones a la derecha y botón circular de ayuda. Debajo, una fila de pestañas internas; las secciones pendientes muestran el aviso de construcción. La tabla usa cabecera fija y acciones a la derecha; el formulario vive en un modal de <b>980 px</b> con navegación de 202 px y scroll interno.</p>' +
        '<p style="margin-bottom:0">La ayuda contextual abre un drawer de <b>430 px</b> con Descripción, Propósito y Limitación. Los documentos se abren en un modal de 720 px con carga y descarga local.</p>' +
      '</div>' +

      '<div class="guide-card span-2">' +
        '<h3>Cumplimiento normativo y trazabilidad</h3>' +
        '<p>La interfaz documenta la <b>Norma Nacional RM 0129/2026 (Anexos 1 al 15)</b>. Separa responsabilidades entre <b>UGEM</b> (gestión técnica de equipos médicos), <b>Servicios Médicos</b> (operación asistencial) y <b>Administración y Finanzas</b> (gestión administrativa y presupuestaria).</p>' +
        '<p>La Bitácora mantiene trazabilidad inalterable: las acciones registran actor, fecha y operación; los registros históricos no se sustituyen por cambios de presentación.</p>' +
      '</div>' +

      '<div class="guide-card span-2">' +
        '<h3>Referencias y recursos</h3>' +
        '<p>Las fuentes se cargan desde Google Fonts. Si el equipo no tiene internet, el navegador usa la pila de respaldo del sistema y los iconos muestran su nombre en texto.</p>' +
        '<div class="guide-links">' +
          '<a href="https://fonts.google.com/specimen/Inter" target="_blank" rel="noopener"><span class="material-symbols-rounded">text_fields</span>Inter en Google Fonts</a>' +
          '<a href="https://fonts.google.com/specimen/JetBrains+Mono" target="_blank" rel="noopener"><span class="material-symbols-rounded">code</span>JetBrains Mono</a>' +
          '<a href="https://fonts.google.com/icons" target="_blank" rel="noopener"><span class="material-symbols-rounded">apps</span>Material Symbols</a>' +
          '<a href="https://fonts.google.com/" target="_blank" rel="noopener"><span class="material-symbols-rounded">font_download</span>Google Fonts</a>' +
        '</div>' +
        '<p style="margin:12px 0 0">Para cambiar la escala, edita los tamaños en <code>assets/styles.css</code>. Para cambiar el set de iconos, reemplaza las claves de <code>ICONS</code> en <code>assets/app.js</code> por nuevas ligaduras de Material Symbols.</p>' +
      '</div>' +

    '</div>';
}

function renderUsageRules() {
  const el = document.getElementById("usageRulesContent");
  if (!el) return;
  const iconRule = function (icon, label, usage) {
    return '<div class="usage-icon-rule"><span class="material-symbols-rounded" aria-hidden="true">' + icon +
      '</span><div><b>' + label + '</b><small>' + usage + "</small></div></div>";
  };
  const folders = [
    ["Plantillas y datos muestra", "plantillas/", "XLSX"],
    ["Archivos de prueba", "DEMOS/", "DEMO"],
    ["Equipos", "uploads/EQUIPOS/E0001_Nombre/{DOC,FOTOS,CALIBRACION}/", "E (4)"],
    ["Repuestos", "uploads/REPUESTOS/R0001_Nombre/{DOC,FOTOS}/", "R (4)"],
    ["Herramientas", "uploads/HERRAMIENTAS/H0001_Nombre/{DOC,FOTOS,CALIBRACION}/", "H (4)"],
    ["Proveedores", "uploads/PROVEEDORES/P0001_Nombre/DOC/", "P (4)"],
    ["Contratos", "uploads/CONTRATOS/C0001_Nombre/DOC/", "C (4)"],
    ["Órdenes de trabajo", "uploads/ORDENES/OT000001_Nombre/{DOC,FOTOS}/", "OT (6)"]
  ];
  el.innerHTML =
    '<div class="guide-grid usage-rules-grid">' +
      '<div class="guide-card span-2">' +
        '<h3>A. Patrones de visualización</h3>' +
        '<p>La intención de cada acción determina el contenedor. La lectura de registros nunca se presenta en un modal centrado.</p>' +
        '<p>La cabecera solo conserva Ayuda a la derecha. Debajo de las KPI, las páginas operativas usan exactamente tres acciones alineadas a la derecha: Importar, Exportar y Nuevo. El selector Tabla/Tarjetas comparte la estética estándar y las acciones de tarjetas se alinean verticalmente a la derecha.</p>' +
        '<div class="usage-patterns">' +
          '<article><div class="usage-pattern-demo drawer-demo"><span class="material-symbols-rounded">visibility</span><span>Panel derecho · lectura pura</span></div><b>VER → Drawer lateral derecho</b><p>Siempre abre un panel derecho de solo lectura. La cabecera muestra título e identificador con <b>close</b> a la derecha; el cuerpo agrupa datos sin botones de gestión y el pie contiene únicamente <b>Cerrar</b>. Si existen acciones dedicadas de documentos, fotografías, QR o etiqueta, sus campos no se repiten dentro del detalle; la consulta y gestión se realiza desde las acciones de tabla/tarjeta.</p></article>' +
          '<article><div class="usage-pattern-demo"><span class="material-symbols-rounded">edit</span><span>Formulario enfocado / modal</span></div><b>EDITAR / REGISTRAR → Modal o formulario</b><p>Abre el formulario enfocado del módulo; nunca usa el drawer de solo lectura para registrar cambios ni incluye carga de documentos, fotografías, QR imagen o manual. Esos adjuntos se gestionan desde Acciones.</p></article>' +
          '<article><div class="usage-pattern-demo confirm-demo"><span class="material-symbols-rounded">delete</span><span>Confirmar acción destructiva</span></div><b>ELIMINAR / DAR DE BAJA → Confirmación</b><p>Exige modal centrado y respaldo documental antes de confirmar; por ejemplo, Estado C en Hoja de Vida del Anexo 7.</p></article>' +
        '</div>' +
        '<p class="usage-rule-note"><b>Excepción de modal centrado:</b> confirmaciones destructivas, formularios cortos de registro/edición y subida de archivos cuando el componente canónico la presenta así. Nunca para visualizar registros.</p>' +
      '</div>' +

      '<div class="guide-card span-2">' +
        '<h3>Patrones de módulos CRUD</h3>' +
        '<p><b>Actualización v0.6.5:</b> Equipos conserva el cálculo GE Fennigkoh-Smith como herramienta normativa del Anexo 12 y enlaza Ver Historial a la Hoja de Vida. Historial consolida eventos reales locales con datos de ejemplo y mantiene el esquema 1:1 del diccionario HistorialEvento.</p>' +
        '<p><b>Actualización v0.6.7:</b> Repuestos incorpora alertas de Stock Mínimo, solicitudes persistidas UGEM→Administración y consumo trazable por OS/Equipo. Las vistas leen el kárdex local y usan ejemplos únicamente cuando no existen salidas reales asociadas.</p>' +
        '<h4>A. Estructura estándar</h4>' +
        '<ol class="usage-list"><li>Título de página y botón help de ayuda contextual: drawer rápido o página dedicada.</li><li>Cuatro tarjetas KPI con métricas de la entidad.</li><li>Filtros y buscador.</li><li>Acciones globales: Nuevo, Importar y Exportar.</li><li>Tabla con columnas de datos y Acciones.</li><li>Paginación al pie de la tabla.</li></ol>' +
        '<h4>B. Orden de acciones por fila</h4>' +
        '<ol class="usage-list"><li>La fila superior contiene acciones específicas/contextuales del módulo en una pila `.row-actions-stack` con máximo 4 iconos según aplique.</li><li>La fila inferior es universal y fija: Ver detalle (`visibility`) · Editar (`edit`) · Eliminar (`delete`) en este orden.</li><li>Ver: abre siempre el drawer derecho sin perder el contexto de la tabla.</li><li>Editar o registrar: abre un modal o formulario enfocado.</li><li>Documentos: clip con contador solo cuando hay archivos; abre GestorDocumentos.</li><li>Eliminar o dar de baja: solicita confirmación centrada y exige respaldo documental (p. ej., Estado C, Hoja de Vida, Anexo 7).</li></ol>' +
        '<h4>C. Identificación visual de activos físicos</h4>' +
        '<ul class="usage-list"><li>Código QR o de barras opcional.</li><li>Fotografía principal.</li><li>Etiqueta de placa opcional.</li><li>En <b>Ver Detalle</b> estos medios no se muestran ni duplican: usan Documentos, Fotos o QR/Identificación en Acciones.</li></ul>' +
        '<h4>D. Regla de paginación</h4>' +
        '<ul class="usage-list"><li>Usar paginación cuando la tabla supera 10 registros y permitir 10, 20 o 50 filas por página.</li><li>Mostrar el rango «1-10 de X», los iconos Material Symbols <b>first_page</b>, <b>chevron_left</b>, <b>chevron_right</b>, <b>last_page</b> y el contador «1/N».</li><li>Los cambios de filtros y búsquedas devuelven a la primera página; la selección no persiste entre sesiones.</li></ul>' +
      '</div>' +

      '<div class="guide-card">' +
        '<h3>B. Iconografía oficial · Google Material Symbols Rounded</h3>' +
        '<p>Los botones de Ayuda (<b>help</b>), Retorno (<b>arrow_back</b>), Cierre (<b>close</b>) y las acciones de tabla DEBEN usar exclusivamente <code>&lt;span class="material-symbols-rounded"&gt;ligadura&lt;/span&gt;</code>; se permiten atributos accesibles y clases auxiliares. Usa <b>18 px</b> en botones estándar y <b>20 px</b> en encabezados. Se prohíben caracteres sueltos (<code>?</code>, <code>←</code>, <code>×</code>) y emojis. Acompaña cada icono de acción con título y etiqueta accesible.</p>' +
        '<p><b>Ayuda:</b> usa uno de estos patrones: drawer rápido activado con <code>data-help</code>, o página dedicada <code>Ayuda&lt;Modulo&gt;.html</code>. La página dedicada solo lleva el enlace <b>arrow_back</b> con el texto «Volver a ...»; NO lleva ningún botón <b>help</b> propio. Los enlaces .btn y .help-btn nunca deben mostrar subrayado.</p>' +
        '<div class="usage-icon-list">' +
          iconRule("visibility", "Ojo", "Ver detalle en drawer.") +
          iconRule("edit", "Lápiz", "Editar registro.") +
          iconRule("delete", "Basurero", "Eliminar o desactivar.") +
          iconRule("attach_file", "Clip + contador", "Muestra solo el clip sin documentos y el contador cuando hay archivos.") +
          iconRule("group", "Personas + contador", "Contactos asociados a Proveedores.") +
          iconRule("description", "Documento", "Representar o exportar documentos.") +
          iconRule("upload", "Flecha hacia arriba", "Importar archivos o datos.") +
          iconRule("download", "Flecha hacia abajo", "Exportar o descargar.") +
          iconRule("add", "Más", "Crear un registro.") +
          iconRule("help", "Ayuda", "Abre el drawer rápido o la página dedicada de ayuda.") +
          iconRule("arrow_back", "Retorno", "Volver a ... desde una página de ayuda dedicada.") +
          iconRule("close", "Cierre", "Cerrar un modal o drawer.") +
          iconRule("star", "Estrella", "Elemento principal, por ejemplo contacto principal.") +
        '</div>' +
      '</div>' +

      '<div class="guide-card">' +
        '<h3>C. Acciones por fila</h3>' +
        '<p>La columna <b>Acciones</b> va alineada a la derecha y organiza los controles en dos filas verticales (<code>inline-flex flex-col items-end gap-1</code>):</p>' +
        '<div class="usage-action-order"><div><b>Específicas</b><span><span class="material-symbols-rounded">attach_file</span>Documentos</span><span><span class="material-symbols-rounded">photo_camera</span>Fotos</span><span><span class="material-symbols-rounded">qr_code_2</span>QR</span><span><span class="material-symbols-rounded">swap_horiz</span>Resguardo</span></div><div><b>CRUD</b><span><span class="material-symbols-rounded">visibility</span>Ver</span><span><span class="material-symbols-rounded">edit</span>Editar</span><span><span class="material-symbols-rounded">delete</span>Eliminar</span></div></div>' +
        '<ul class="usage-list"><li>La fila superior muestra, cuando apliquen, Documentos, Fotos, QR/Identificación y Resguardo/Préstamo en ese orden; otras acciones propias del módulo permanecen allí.</li><li>La fila CRUD es obligatoria y conserva el orden Ver, Editar, Eliminar.</li><li>Documentos usan <b>attach_file</b> y muestran contador cuando hay uno o más archivos; <b>folder_open</b> queda reservado para la carpeta contenedora y cada archivo usa <b>description</b>.</li><li>Los modales de Documentos e Imágenes/Fotos usan el mismo ancho estándar de 720 px y incluyen ruta/carpeta, carga de nuevos ítems y acciones Ver, Descargar y Eliminar.</li></ul>' +
      '</div>' +

      '<div class="guide-card span-2">' +
        '<h3>D. Convención de carpetas y prefijos</h3>' +
        '<p>Las rutas son relativas a la raíz del proyecto. <b>plantillas/</b> centraliza los Excel de datos muestra y las plantillas de Modo Test; los nombres se sanejan y los prefijos asignados no se reutilizan.</p>' +
        '<div class="table-wrap usage-folder-wrap"><table class="data usage-folder-table"><thead><tr><th>Entidad</th><th>Ruta de documentos</th><th>Prefijo</th></tr></thead><tbody>' +
          folders.map(function (row) { return "<tr><td>" + row[0] + "</td><td><code>" + row[1] + "</code></td><td><b>" + row[2] + "</b></td></tr>"; }).join("") +
        '</tbody></table></div>' +
      '</div>' +

      '<div class="guide-card span-2">' +
        '<h3>E. Reglas responsive y accesibilidad</h3>' +
        '<ul class="usage-list"><li>Drawer derecho: <b>420–450 px</b> en escritorio (patrón actual: 440 px), <b>100% del viewport</b> en móvil; overlay rgba(0,0,0,.5), animación de 0.3 s y scroll vertical interno.</li><li>Tarjetas de contactos: <b>2–3 columnas</b> en escritorio y una columna en móvil, sin desbordar el drawer.</li><li>Objetivo táctil mínimo: <b>44 × 44 px</b> para botones interactivos en móvil.</li><li>Evita scroll horizontal; permite que nombres, correos y rutas largas se ajusten o partan.</li><li>El drawer se cierra con el icono oficial <b>close</b>, clic en overlay y tecla Escape.</li></ul>' +
      '</div>' +

      '<div class="guide-card span-2">' +
        '<h3>G. Tema clínico y consistencia visual</h3>' +
        '<p>Usar exclusivamente el tema clínico Claro fijo de alto contraste: fondo <code>#F8FAFC</code>, tarjetas y tablas blancas <code>#FFFFFF</code>, borde sutil de 1 px <code>#E2E8F0</code> y primario <code>#0D5C53</code>. El ítem activo del menú usa tinte <code>#E6F2F0</code> y texto <code>#00433C</code>. No añadir selector ni paletas alternativas.</p>' +
        '<p>Dar separación suficiente entre encabezado, KPI, filtros y tablas. Usar <b>JetBrains Mono</b> con cifras tabulares para códigos, fechas y métricas; reservar Inter para lectura e interfaz.</p>' +
      '</div>' +

      '<div class="guide-card span-2">' +
        '<h3>F. Cumplimiento normativo, roles y Bitácora</h3>' +
        '<p>La gestión documental se alinea con la <b>Norma Nacional RM 0129/2026, Anexos 1 al 15</b>. Mantener separación de responsabilidades entre <b>UGEM</b> (gestión técnica de equipos médicos), <b>Servicios Médicos</b> (operación asistencial) y <b>Administración y Finanzas</b> (gestión administrativa y presupuestaria).</p>' +
        '<p>Todo módulo CRUD/operativo debe incluir una pestaña <b>Diccionario de Datos</b> agrupada con chips, tabla estándar de 7 columnas y Panel Técnico visible solo para Desarrollador. Los formularios Nuevo/Editar, el detalle y Excel/CSV deben compartir exactamente el mismo conjunto de campos y validaciones. En ninguna página activa se muestran bloques de Identificación Visual ni Archivos adjuntos en Ver Detalle, ni se permiten cargas de fotos, QR, etiquetas o documentos en Nuevo/Editar. Esos medios se gestionan exclusivamente desde Acciones. Los títulos <code>.form-section h3</code> de Nuevo/Editar llevan el mismo adorno vertical <code>::before</code> que <code>.detail-group h4</code>, sin aplicarlo a las categorías laterales. Las ayudas dedicadas se centralizan en <code>ayuda/</code>.</p>' +
        '<p>Herramientas separa Inventario y Calibración, Requerimientos Normativos, Cumplimiento Normativo (Anexo 1) e Historial de Préstamos. Cada unidad física conserva N° de Serie, ubicación, costo, vida útil y desgaste; el cumplimiento KPI y la tabla usan el mismo conteo 1×1 con las Tablas 8 y 9. Resguardo registra etapa, estado físico, nota, fotos, acta y alertas de empeoramiento al retorno. v0.6.8 agrega Disponibles ahora y seguimiento visible de préstamos vencidos o devueltos con retraso.</p>' +
        '<p>Contratos v0.7.0 usa 3 pestañas, 4 KPI, Radar de Vigencias configurable, vista Tabla/Tarjetas y drawer de lectura pura. La entidad comparte <code>cmms_biomedico_contratos_v1</code> con Proveedores, documentos en <code>cmms_biomedico_documentos_contratos_v1</code> y cobertura M:N con equipos; Nuevo/Editar comparten exactamente los campos del Diccionario y el ancho estándar de 1024 px.</p>' +
        '<p>Proveedores v0.7.1 incorpora la cuarta pestaña Diccionario de Datos para <code>Proveedor</code> y <code>EvaluacionProveedor</code>. Contratos v0.7.1 usa un resumen compacto y selector modal múltiple con buscador, filtro seleccionados y selección visible para equipos cubiertos, sin saturar el formulario.</p>' +
        '<p>Órdenes v0.7.2 incorpora flujo activo y Kanban, cierre con trazabilidad, consumo real de repuestos, validación de calibración de herramientas y alerta Anexo 13 para apoyo vital. Las OTs cerradas se normalizan automáticamente en Historial.</p>' +
        '<p>Repuestos v0.5.9 usa vista Tabla/Tarjetas, acciones de compra, consumo, resguardo, documentos, fotos y QR en dos filas, y conserva el historial de entregas/devoluciones. Crear y Editar comparten el modal de 1024 px; Ver usa drawer sin menú lateral.</p>' +
        '<p>Desarrollo y Bitácora están separados: Desarrollo.html es interno y exclusivo de Desarrollador (visible por defecto cuando no hay rol explícito en <code>localStorage</code>); Bitacora.html conserva la auditoría clínica-normativa, Cuidado Diario Anexo 11 y Registro de Uso/Tecnovigilancia Anexo 15.</p>' +
        '<p>Todo componente visual compartido (Fila 3 <code>.rep-view-row</code>, selector <code>Tabla | Tarjetas</code>, <code>.rep-card-grid</code>, <code>.rep-card-actions</code> y acciones en 2 filas <code>.row-actions-stack</code>) debe definirse en <code>assets/styles.css</code>, nunca únicamente en la hoja CSS de un módulo.</p>' +
        '<p>La regla de auditoría es append-only: conservar actor, fecha y acción sin editar ni borrar eventos; toda baja debe conservar su respaldo documental. El prototipo guarda datos localmente y no brinda inmutabilidad criptográfica ni protección contra manipulación del navegador; esa garantía requiere persistencia y controles de servidor.</p>' +
      '</div>' +

      '<div class="usage-mandatory span-2"><span class="material-symbols-rounded" aria-hidden="true">gavel</span><p>Este documento es el estándar del proyecto. Cualquier nueva pantalla, componente o acción DEBE replicar estos patrones. Ante la duda, guiarse SIEMPRE por esta pestaña. Si se introduce un patrón nuevo, debe documentarse aquí y en la Bitácora.</p></div>' +
    '</div>';
}

/* ---------- Descarga de bitácora ---------- */
function downloadHistory() {
  if (typeof exportBitacora === "function") { exportBitacora(); return; }
  const rows = [["Fecha", "Tipo", "Acción", "Detalle"]].concat(histItems.map(function (h) {
    return [h.at, (ACTION_META[h.type] || ACTION_META.system).label, h.title, h.detail || ""];
  }));
  const csv = rows.map(function (r) {
    return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(",");
  }).join("\r\n");
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "Bitacora_CMMS_" + historyNowStamp().slice(0, 10) + ".csv";
  a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
}

/* ---------- Pestañas e inicio ---------- */
function setHistoryTab(tab) {
  historyTab = tab;
  document.querySelectorAll("#historyTabs .tab").forEach(function (b) {
    b.classList.toggle("active", b.dataset.tab === tab);
    b.setAttribute("aria-selected", b.dataset.tab === tab ? "true" : "false");
  });
  document.querySelectorAll("[data-history]").forEach(function (p) {
    p.hidden = p.getAttribute("data-history") !== tab;
  });
}

function renderHistory() {
  fillHistoryFilter();
  renderHistorySummary();
  renderActivity();
  renderNotes();
  renderChangelog();
  renderGuide();
  renderUsageRules();
  setHistoryTab(historyTab);
}

function initHistory() {
  loadHistory();
  loadNotes();
  if (!document.getElementById("historyTabs")) return;
  renderHistory();

  document.getElementById("historyTabs").addEventListener("click", function (e) {
    const b = e.target.closest("[data-tab]");
    if (b) setHistoryTab(b.dataset.tab);
  });
  document.getElementById("historyFilter").addEventListener("change", function (e) {
    historyFilter = e.target.value;
    renderActivity();
  });
  document.getElementById("noteForm").addEventListener("submit", addNote);
  document.getElementById("notesList").addEventListener("click", function (e) {
    const b = e.target.closest("[data-note-del]");
    if (b) deleteNote(b.dataset.noteDel);
  });
  document.getElementById("downloadLogBtn").addEventListener("click", downloadHistory);
  document.getElementById("clearHistory").addEventListener("click", function () {
    askConfirm({
      title: "Limpiar historial",
      message: "Se borrarán todas las acciones registradas en este navegador. Las notas y los equipos no se modifican.",
      confirmLabel: "Limpiar historial",
      onConfirm: function () {
        histItems = [];
        historyFilter = "todos";
        saveHistory();
        renderHistorySummary();
        fillHistoryFilter();
        renderActivity();
        toast("Historial limpiado");
      }
    });
  });
}
