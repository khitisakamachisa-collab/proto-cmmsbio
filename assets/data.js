/* =========================================================
   Modelo de datos · pestaña "Equipo" del Excel
   ========================================================= */

const GROUPS = [
  { id: "Identificacion", label: "Identificación", desc: "Datos que individualizan el activo: códigos, EMDN, QR e imágenes." },
  { id: "Clasificacion", label: "Clasificación", desc: "Familia, marca, modelo y trazabilidad del fabricante." },
  { id: "Riesgo", label: "Riesgo", desc: "Criticidad clínica y condición de soporte vital." },
  { id: "Ubicacion", label: "Ubicación", desc: "Dónde está asignado el equipo y quién lo custodia." },
  { id: "Estado", label: "Estado", desc: "Situación operativa, estado del registro, vida útil y fecha EOS." },
  { id: "Comercial", label: "Comercial", desc: "Empresa proveedora, contactos, adquisición, costos y contrato de mantenimiento." },
  { id: "Mantenimiento", label: "Mantenimiento", desc: "Plan preventivo, calibración y responsables técnicos." },
  { id: "Tecnico", label: "Técnico", desc: "Alimentación, conectividad, DICOM, responsable técnico y software del equipo." },
  { id: "Documentos", label: "Documentos", desc: "Registro sanitario, manuales, certificados y archivos del equipo." },
  { id: "Auditoria", label: "Auditoría", desc: "Trazabilidad automática de creación y modificación." }
];

const LABELS = {
  id_equipo: "ID de equipo",
  codigo_interno: "Código interno",
  codigo_inventario: "Código de inventario",
  codigo_qr: "Código QR",
  qr_imagen_url: "Imagen del código QR",
  codigo_emd: "Código EMDN",
  nombre_equipo: "Nombre del equipo",
  descripcion: "Descripción",
  foto_equipo_url: "Foto del equipo",
  categoria: "Categoría",
  subcategoria: "Subcategoría",
  marca: "Marca",
  modelo: "Modelo",
  numero_serie: "Número de serie",
  udid: "UDID",
  pais_fabricacion: "País de fabricación",
  anio_fabricacion: "Año de fabricación",
  clase_riesgo: "Clase de riesgo",
  criticidad: "Criticidad",
  soporte_vital: "Soporte vital",
  puntaje_criticidad: "Puntaje de criticidad",
  institucion: "Institución",
  sede: "Sede",
  area_servicio: "Área de servicio",
  sala_o_ambiente: "Sala o ambiente",
  responsable_custodio: "Responsable / custodio",
  estado_operativo: "Estado operativo",
  estado_registro: "Estado del registro",
  motivo_no_operativo: "Motivo no operativo",
  tipo_adquisicion: "Tipo de adquisición",
  fecha_adquisicion: "Fecha de adquisición",
  garantia_hasta: "Garantía hasta",
  vida_util_anios: "Vida útil (años)",
  fecha_eos: "EOS · fin de soporte",
  eos_limites: "Límites de fin de soporte",
  proveedor_id: "ID de proveedor",
  nombre_empresa: "Nombre de la empresa",
  contacto_principal: "Contacto principal",
  contacto_servicio_tecnico: "Contacto servicio técnico",
  numero_factura: "Número de factura",
  valor_compra: "Valor de compra",
  moneda: "Moneda",
  contrato_mantenimiento: "Contrato de mantenimiento",
  requiere_preventivo: "Requiere preventivo",
  frecuencia_preventivo_dias: "Frecuencia preventivo (días)",
  requiere_calibracion: "Requiere calibración",
  frecuencia_calibracion_dias: "Frecuencia calibración (días)",
  modalidad_mantenimiento: "Modalidad de mantenimiento",
  tecnico_responsable_id: "ID técnico responsable",
  tecnico_responsable: "Técnico responsable",
  procedimiento_referencia: "Procedimiento de referencia",
  tipo_alimentacion: "Tipo de alimentación",
  voltaje_v: "Voltaje (V)",
  potencia_w: "Potencia (W)",
  tiene_bateria: "Tiene batería",
  conectividad: "Conectividad",
  version_firmware: "Versión de firmware",
  direccion_ip: "Dirección IP",
  dicom_ae_title: "DICOM · AE Title",
  dicom_ip: "DICOM · IP",
  dicom_puerto: "DICOM · Puerto",
  registro_sanitario: "Registro sanitario",
  foto_url: "Fotografía del equipo",
  manual_url: "Manual (URL)",
  etiqueta_placa_url: "Foto de etiqueta / matrícula",
  creado_en: "Creado en",
  actualizado_en: "Actualizado en",
  creado_por: "Creado por",
  observaciones: "Observaciones"
};

const ENUMS = {
  categoria: ["Diagnóstico", "Soporte vital", "Terapia", "Laboratorio", "Esterilización", "Otro"],
  clase_riesgo: ["I", "IIa", "IIb", "III"],
  criticidad: ["Alta", "Media", "Baja"],
  estado_operativo: ["Operativo", "Operativo restringido", "En mantenimiento", "En calibración", "Fuera de servicio", "Dado de baja"],
  estado_registro: ["Activo", "Inactivo"],
  tipo_adquisicion: ["Compra", "Donación", "Comodato", "Préstamo", "Leasing"],
  moneda: ["BOB", "USD", "EUR"],
  modalidad_mantenimiento: ["Interno", "Externo", "Mixto"],
  tipo_alimentacion: ["Red eléctrica", "Batería", "Neumática", "Mixta"],
  conectividad: ["Ninguna", "USB", "Ethernet", "WiFi", "Bluetooth", "HL7", "DICOM"]
};

const BOOLS = new Set(["soporte_vital", "contrato_mantenimiento", "requiere_preventivo", "requiere_calibracion", "tiene_bateria"]);
const DATES = new Set(["fecha_adquisicion", "garantia_hasta", "fecha_eos"]);
const NUMBERS = new Set(["anio_fabricacion", "puntaje_criticidad", "vida_util_anios", "frecuencia_preventivo_dias", "frecuencia_calibracion_dias", "voltaje_v", "potencia_w", "valor_compra", "dicom_puerto"]);
const TEXTAREAS = new Set(["descripcion", "observaciones"]);
const READONLY = new Set(["id_equipo", "creado_en", "actualizado_en", "creado_por"]);

/* Inyectado desde la pestaña Equipo del archivo CMMS_Biomedico.xlsx */
const FIELDS = [{"grupo":"Identificacion","campo":"id_equipo","tipo":"UUID","obligatorio":"si","clave":"PK","descripcion":"Identificador único interno generado por el sistema","ejemplo":"550e8400-e29b-41d4-a716-446655440000","regla":"No lo edita el usuario","fase":"MVP"},{"grupo":"Identificacion","campo":"codigo_interno","tipo":"VARCHAR(30)","obligatorio":"si","clave":"UNIQUE","descripcion":"Código de activo propio de la clínica o importador","ejemplo":"BIO-UCI-0001","regla":"Único y no reutilizable ni tras la baja","fase":"MVP"},{"grupo":"Identificacion","campo":"codigo_inventario","tipo":"VARCHAR(50)","obligatorio":"no","clave":"","descripcion":"Código del área contable o de activos fijos","ejemplo":"INV-2026-045","regla":"Puede diferir del código interno","fase":"MVP"},{"grupo":"Identificacion","campo":"codigo_qr","tipo":"VARCHAR(150)","obligatorio":"no","clave":"","descripcion":"Valor codificado en la etiqueta QR para escaneo desde celular","ejemplo":"BIO-UCI-0001","regla":"Puede ser el código interno o una URL","fase":"MVP"},{"grupo":"Identificacion","campo":"qr_imagen_url","tipo":"VARCHAR(250)","obligatorio":"no","clave":"","descripcion":"URL o ruta de la imagen del código QR del equipo","ejemplo":"DEMOS/QR del equipo DEMO.jpeg","regla":"Puede apuntar a una imagen o a una página de consulta","fase":"MVP"},{"grupo":"Identificacion","campo":"codigo_emd","tipo":"VARCHAR(20)","obligatorio":"recomendado","clave":"","descripcion":"Código EMDN (European Medical Device Nomenclature) del equipo","ejemplo":"Z120303","regla":"Clasificación europea de dispositivos médicos","fase":"MVP"},{"grupo":"Identificacion","campo":"nombre_equipo","tipo":"VARCHAR(120)","obligatorio":"si","clave":"","descripcion":"Nombre común y reconocible del equipo","ejemplo":"Ventilador mecánico","regla":"Usar nomenclatura estandarizada","fase":"MVP"},{"grupo":"Identificacion","campo":"descripcion","tipo":"TEXT","obligatorio":"no","clave":"","descripcion":"Detalle funcional alcance o configuración del equipo","ejemplo":"Ventilador de transporte con batería interna","regla":"","fase":"MVP"},{"grupo":"Identificacion","campo":"foto_url","tipo":"VARCHAR(250)","obligatorio":"no","clave":"","descripcion":"URL o ruta de la fotografía principal del equipo","ejemplo":"DEMOS/imagen del equipo DEMO.jpeg","regla":"Ayuda a identificar el activo en campo","fase":"MVP"},{"grupo":"Identificacion","campo":"etiqueta_placa_url","tipo":"VARCHAR(250)","obligatorio":"no","clave":"","descripcion":"Foto de la etiqueta o matrícula del fabricante","ejemplo":"DEMOS/etiqueta del equipo DEMO.jpeg","regla":"Respaldo de serie, modelo y voltaje","fase":"Extendido"},{"grupo":"Clasificacion","campo":"categoria","tipo":"VARCHAR(60)","obligatorio":"si","clave":"","descripcion":"Familia o tipo de equipo","ejemplo":"Soporte vital","regla":"Diagnóstico / Soporte vital / Terapia / Laboratorio / Esterilización / Otro","fase":"MVP"},{"grupo":"Clasificacion","campo":"subcategoria","tipo":"VARCHAR(60)","obligatorio":"no","clave":"","descripcion":"Especialización dentro de la categoría","ejemplo":"Ventilación","regla":"","fase":"Extendido"},{"grupo":"Clasificacion","campo":"marca","tipo":"VARCHAR(60)","obligatorio":"si","clave":"","descripcion":"Marca comercial del equipo","ejemplo":"Dräger","regla":"En producción migrar a id_marca","fase":"MVP"},{"grupo":"Clasificacion","campo":"modelo","tipo":"VARCHAR(60)","obligatorio":"si","clave":"","descripcion":"Modelo según el fabricante","ejemplo":"Savina 300","regla":"En producción migrar a id_modelo","fase":"MVP"},{"grupo":"Clasificacion","campo":"numero_serie","tipo":"VARCHAR(80)","obligatorio":"recomendado","clave":"","descripcion":"Número de serie del fabricante","ejemplo":"ARXL-08455","regla":"Puede faltar en equipos donados o antiguos","fase":"MVP"},{"grupo":"Clasificacion","campo":"udid","tipo":"VARCHAR(100)","obligatorio":"no","clave":"","descripcion":"Identificador único de dispositivo del fabricante","ejemplo":"00840012345678","regla":"Estándar internacional de trazabilidad","fase":"Extendido"},{"grupo":"Clasificacion","campo":"pais_fabricacion","tipo":"VARCHAR(60)","obligatorio":"no","clave":"","descripcion":"País de origen del equipo","ejemplo":"China","regla":"Útil para análisis de proveedores y repuestos","fase":"Extendido"},{"grupo":"Clasificacion","campo":"anio_fabricacion","tipo":"INTEGER","obligatorio":"no","clave":"","descripcion":"Año de fabricación declarado","ejemplo":"2021","regla":"Entre 1950 y el año actual","fase":"MVP"},{"grupo":"Riesgo","campo":"clase_riesgo","tipo":"VARCHAR(10)","obligatorio":"recomendado","clave":"","descripcion":"Clase de riesgo del dispositivo médico","ejemplo":"IIb","regla":"I / IIa / IIb / III","fase":"MVP"},{"grupo":"Riesgo","campo":"criticidad","tipo":"VARCHAR(10)","obligatorio":"si","clave":"","descripcion":"Impacto de la falla sobre la atención al paciente","ejemplo":"Alta","regla":"Alta / Media / Baja","fase":"MVP"},{"grupo":"Riesgo","campo":"soporte_vital","tipo":"BOOLEAN","obligatorio":"si","clave":"","descripcion":"Indica si sostiene funciones vitales del paciente","ejemplo":"true","regla":"true / false","fase":"MVP"},{"grupo":"Riesgo","campo":"puntaje_criticidad","tipo":"INTEGER","obligatorio":"no","clave":"","descripcion":"Valor numérico para priorizar OTs automáticamente","ejemplo":"9","regla":"Escala 1 a 10 calculada por el sistema","fase":"Extendido"},{"grupo":"Ubicacion","campo":"institucion","tipo":"VARCHAR(120)","obligatorio":"si","clave":"","descripcion":"Clínica hospital o entidad dueña del equipo","ejemplo":"Clínica San Rafael","regla":"Migrar a id_institucion en multi sede","fase":"MVP"},{"grupo":"Ubicacion","campo":"sede","tipo":"VARCHAR(120)","obligatorio":"no","clave":"","descripcion":"Sucursal o establecimiento físico","ejemplo":"Sede Central","regla":"Necesario si hay varias sedes","fase":"MVP"},{"grupo":"Ubicacion","campo":"area_servicio","tipo":"VARCHAR(80)","obligatorio":"si","clave":"","descripcion":"Área o servicio clínico donde está asignado","ejemplo":"UCI","regla":"Migrar a id_area","fase":"MVP"},{"grupo":"Ubicacion","campo":"sala_o_ambiente","tipo":"VARCHAR(60)","obligatorio":"no","clave":"","descripcion":"Sala cama o ambiente específico","ejemplo":"Cama 4","regla":"","fase":"MVP"},{"grupo":"Ubicacion","campo":"responsable_custodio","tipo":"VARCHAR(120)","obligatorio":"no","clave":"","descripcion":"Persona o jefatura responsable del uso y cuidado","ejemplo":"Jefa de Enfermería UCI","regla":"","fase":"MVP"},{"grupo":"Estado","campo":"estado_operativo","tipo":"VARCHAR(30)","obligatorio":"si","clave":"","descripcion":"Situación técnica actual del equipo","ejemplo":"Operativo","regla":"Operativo / Operativo restringido / En mantenimiento / En calibración / Fuera de servicio / Dado de baja","fase":"MVP"},{"grupo":"Estado","campo":"estado_registro","tipo":"VARCHAR(15)","obligatorio":"si","clave":"","descripcion":"Estado lógico del registro en la base de datos","ejemplo":"Activo","regla":"Activo / Inactivo","fase":"MVP"},{"grupo":"Estado","campo":"motivo_no_operativo","tipo":"VARCHAR(150)","obligatorio":"no","clave":"","descripcion":"Razón por la que el equipo no está disponible","ejemplo":"Espera repuesto importado","regla":"Obligatorio si el estado no es Operativo","fase":"MVP"},{"grupo":"Estado","campo":"tipo_adquisicion","tipo":"VARCHAR(20)","obligatorio":"recomendado","clave":"","descripcion":"Forma en que el equipo ingresó a la institución","ejemplo":"Compra","regla":"Compra / Donación / Comodato / Préstamo / Leasing","fase":"MVP"},{"grupo":"Estado","campo":"fecha_adquisicion","tipo":"DATE","obligatorio":"recomendado","clave":"","descripcion":"Fecha de ingreso o compra del equipo","ejemplo":"2022-03-15","regla":"Formato ISO YYYY-MM-DD","fase":"MVP"},{"grupo":"Estado","campo":"garantia_hasta","tipo":"DATE","obligatorio":"no","clave":"","descripcion":"Fecha de fin de garantía del proveedor","ejemplo":"2027-03-15","regla":"Define si la reparación es cubierta o pagada","fase":"MVP"},{"grupo":"Estado","campo":"vida_util_anios","tipo":"INTEGER","obligatorio":"no","clave":"","descripcion":"Vida útil esperada para análisis de reposición","ejemplo":"10","regla":"Base para decidir reparar o reemplazar","fase":"Extendido"},{"grupo":"Estado","campo":"fecha_eos","tipo":"DATE","obligatorio":"recomendado","clave":"","descripcion":"Fecha de fin de soporte (EOS) indicada por el fabricante","ejemplo":"2032-06-30","regla":"Se compara con la vida útil para decidir reparación o reemplazo","fase":"MVP"},{"grupo":"Estado","campo":"eos_limites","tipo":"TEXT","obligatorio":"no","clave":"","descripcion":"Límites o condiciones declaradas por el fabricante al finalizar el soporte","ejemplo":"Repuestos críticos hasta 2033; software sin actualizaciones desde 2032","regla":"Complementa la fecha EOS para decidir reparación o reemplazo","fase":"MVP"},{"grupo":"Comercial","campo":"proveedor_id","tipo":"UUID","obligatorio":"no","clave":"FK","descripcion":"Referencia al proveedor importador o distribuidor","ejemplo":"a1b2c3d4-0000-4000-8000-abcdef123456","regla":"Tabla proveedor","fase":"MVP"},{"grupo":"Comercial","campo":"nombre_empresa","tipo":"VARCHAR(120)","obligatorio":"recomendado","clave":"","descripcion":"Empresa que vendió o suministró el equipo","ejemplo":"Biomédica Andina S.R.L.","regla":"Puede diferir del fabricante","fase":"MVP"},{"grupo":"Comercial","campo":"contacto_principal","tipo":"VARCHAR(150)","obligatorio":"no","clave":"","descripcion":"Persona de contacto principal de la empresa proveedora","ejemplo":"Lic. Andrea Rojas · +591 700 00000","regla":"Para compras, garantías y repuestos","fase":"MVP"},{"grupo":"Comercial","campo":"contacto_servicio_tecnico","tipo":"VARCHAR(150)","obligatorio":"no","clave":"","descripcion":"Nombre y teléfono del servicio técnico autorizado","ejemplo":"Ing. López +591 7xxxxxxx","regla":"Clave en Bolivia por tiempos de respuesta","fase":"MVP"},{"grupo":"Comercial","campo":"numero_factura","tipo":"VARCHAR(60)","obligatorio":"no","clave":"","descripcion":"Documento de respaldo de la compra","ejemplo":"F-0004587","regla":"","fase":"Extendido"},{"grupo":"Comercial","campo":"valor_compra","tipo":"DECIMAL(12.2)","obligatorio":"no","clave":"","descripcion":"Costo de adquisición del equipo","ejemplo":"85000.00","regla":"Solo visible para perfil administrador","fase":"Extendido"},{"grupo":"Comercial","campo":"moneda","tipo":"VARCHAR(5)","obligatorio":"no","clave":"","descripcion":"Moneda del valor de compra","ejemplo":"BOB","regla":"BOB / USD / EUR","fase":"Extendido"},{"grupo":"Comercial","campo":"contrato_mantenimiento","tipo":"BOOLEAN","obligatorio":"no","clave":"","descripcion":"Indica si tiene contrato vigente con un tercero","ejemplo":"false","regla":"true / false","fase":"Extendido"},{"grupo":"Mantenimiento","campo":"requiere_preventivo","tipo":"BOOLEAN","obligatorio":"si","clave":"","descripcion":"Define si entra al plan de mantenimiento preventivo","ejemplo":"true","regla":"true / false","fase":"MVP"},{"grupo":"Mantenimiento","campo":"frecuencia_preventivo_dias","tipo":"INTEGER","obligatorio":"recomendado","clave":"","descripcion":"Intervalo del preventivo según fabricante o criterio interno","ejemplo":"180","regla":"Mayor a 0 si requiere preventivo","fase":"MVP"},{"grupo":"Mantenimiento","campo":"requiere_calibracion","tipo":"BOOLEAN","obligatorio":"si","clave":"","descripcion":"Define si el equipo requiere calibración o verificación periódica","ejemplo":"true","regla":"true / false","fase":"MVP"},{"grupo":"Mantenimiento","campo":"frecuencia_calibracion_dias","tipo":"INTEGER","obligatorio":"recomendado","clave":"","descripcion":"Intervalo de calibración en días","ejemplo":"365","regla":"Mayor a 0 si requiere calibración","fase":"MVP"},{"grupo":"Mantenimiento","campo":"modalidad_mantenimiento","tipo":"VARCHAR(15)","obligatorio":"no","clave":"","descripcion":"Quién ejecuta el mantenimiento","ejemplo":"Externo","regla":"Interno / Externo / Mixto","fase":"MVP"},{"grupo":"Mantenimiento","campo":"tecnico_responsable_id","tipo":"UUID","obligatorio":"no","clave":"FK","descripcion":"Técnico o ingeniero biomédico asignado por defecto","ejemplo":"b2c3d4e5-0000-4000-8000-abcdef123456","regla":"Tabla técnico o usuario","fase":"MVP"},{"grupo":"Tecnico","campo":"tecnico_responsable","tipo":"VARCHAR(120)","obligatorio":"recomendado","clave":"","descripcion":"Técnico o ingeniero biomédico asignado por defecto al equipo","ejemplo":"Ing. Carlos Mendoza","regla":"Se usa para programar mantenimiento y calibración","fase":"MVP"},{"grupo":"Mantenimiento","campo":"procedimiento_referencia","tipo":"VARCHAR(150)","obligatorio":"no","clave":"","descripcion":"Protocolo o checklist que debe aplicarse","ejemplo":"PR-MANT-VENT-002","regla":"Tabla procedimiento","fase":"Extendido"},{"grupo":"Tecnico","campo":"tipo_alimentacion","tipo":"VARCHAR(30)","obligatorio":"no","clave":"","descripcion":"Fuente de energía del equipo","ejemplo":"Red eléctrica y batería","regla":"Red eléctrica / Batería / Neumática / Mixta","fase":"Extendido"},{"grupo":"Tecnico","campo":"voltaje_v","tipo":"INTEGER","obligatorio":"no","clave":"","descripcion":"Tensión nominal de operación","ejemplo":"220","regla":"Relevante por variaciones de red eléctrica","fase":"Extendido"},{"grupo":"Tecnico","campo":"potencia_w","tipo":"INTEGER","obligatorio":"no","clave":"","descripcion":"Potencia nominal consumida","ejemplo":"1500","regla":"Útil para dimensionar UPS y grupos","fase":"Extendido"},{"grupo":"Tecnico","campo":"tiene_bateria","tipo":"BOOLEAN","obligatorio":"no","clave":"","descripcion":"Indica si posee batería interna respaldada","ejemplo":"true","regla":"true / false","fase":"Extendido"},{"grupo":"Tecnico","campo":"conectividad","tipo":"VARCHAR(40)","obligatorio":"no","clave":"","descripcion":"Interfaces de comunicación del equipo","ejemplo":"Ethernet / WiFi","regla":"Ninguna / USB / Ethernet / WiFi / Bluetooth / HL7 / DICOM","fase":"Extendido"},{"grupo":"Tecnico","campo":"version_firmware","tipo":"VARCHAR(40)","obligatorio":"no","clave":"","descripcion":"Versión de software o firmware instalada","ejemplo":"v2.4.1","regla":"Importante en equipos con software embebido","fase":"Extendido"},{"grupo":"Tecnico","campo":"direccion_ip","tipo":"VARCHAR(45)","obligatorio":"no","clave":"","descripcion":"IP fija si el equipo está en red hospitalaria","ejemplo":"192.168.10.45","regla":"IPv4 o IPv6 mejor en tabla de red","fase":"Extendido"},{"grupo":"Tecnico","campo":"dicom_ae_title","tipo":"VARCHAR(64)","obligatorio":"no","clave":"","descripcion":"AE Title del equipo en la red DICOM","ejemplo":"VENT_UCI_01","regla":"Solo si el equipo intercambia datos por DICOM","fase":"Extendido"},{"grupo":"Tecnico","campo":"dicom_ip","tipo":"VARCHAR(45)","obligatorio":"no","clave":"","descripcion":"Dirección IP del nodo DICOM del equipo","ejemplo":"192.168.10.45","regla":"Debe corresponder al AE Title registrado","fase":"Extendido"},{"grupo":"Tecnico","campo":"dicom_puerto","tipo":"INTEGER","obligatorio":"no","clave":"","descripcion":"Puerto DICOM del equipo","ejemplo":"104","regla":"Puerto estándar 104 si no se indica otro","fase":"Extendido"},{"grupo":"Documentos","campo":"registro_sanitario","tipo":"VARCHAR(80)","obligatorio":"no","clave":"","descripcion":"Número de registro sanitario del dispositivo","ejemplo":"AGEMED-XXXX","regla":"Verificar exigencia vigente en Bolivia","fase":"MVP"},{"grupo":"Documentos","campo":"manual_url","tipo":"VARCHAR(250)","obligatorio":"no","clave":"","descripcion":"Ruta del manual de servicio o de usuario","ejemplo":"DEMOS/Ficha Técnica - Demo.pdf","regla":"Enlace local o externo","fase":"MVP"},{"grupo":"Auditoria","campo":"creado_en","tipo":"TIMESTAMP","obligatorio":"si","clave":"","descripcion":"Fecha y hora de creación del registro","ejemplo":"2026-12-04T09:15:00","regla":"Automático del sistema","fase":"MVP"},{"grupo":"Auditoria","campo":"actualizado_en","tipo":"TIMESTAMP","obligatorio":"si","clave":"","descripcion":"Fecha y hora de la última modificación","ejemplo":"2026-12-04T10:02:00","regla":"Automático del sistema","fase":"MVP"},{"grupo":"Auditoria","campo":"creado_por","tipo":"UUID","obligatorio":"si","clave":"FK","descripcion":"Usuario que registró el equipo","ejemplo":"c3d4e5f6-0000-4000-8000-abcdef123456","regla":"Tabla usuario","fase":"MVP"},{"grupo":"Auditoria","campo":"observaciones","tipo":"TEXT","obligatorio":"no","clave":"","descripcion":"Notas libres de contexto histórico o particularidades","ejemplo":"Equipo transferido del SEDES en 2022","regla":"","fase":"MVP"}];
