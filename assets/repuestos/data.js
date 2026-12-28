/* =========================================================
   Modelo de datos · pestaña "Repuestos" del Excel
   CMMS_Biomedico.xlsx · hoja Repuestos (26 campos)
   ========================================================= */

const REP_GROUPS = [
  { id: "Identificacion", label: "Identificación", desc: "Códigos, nombre y especificaciones que individualizan el repuesto." },
  { id: "Clasificacion", label: "Clasificación", desc: "Familia y especialización del repuesto dentro del almacén." },
  { id: "Compatibilidad", label: "Compatibilidad", desc: "Equipos y marcas donde el repuesto puede instalarse." },
  { id: "Inventario", label: "Inventario", desc: "Existencias, punto de reorden, ubicación, lote y vencimiento." },
  { id: "Comercial", label: "Comercial", desc: "Proveedores, costo, moneda y plazo de entrega." },
  { id: "Auditoria", label: "Auditoría", desc: "Trazabilidad automática de creación y modificación." },
  { id: "Movimientos", label: "Movimientos de Stock (inmutable)", desc: "Entidad movimiento_repuesto (14 campos, solo lectura tras crearse)." }
];

const REP_LABELS = {
  id_repuesto: "ID de repuesto",
  codigo_interno: "Código interno",
  codigo_qr: "Código QR o de barras",
  foto_url: "Fotografía",
  etiqueta_placa_url: "Etiqueta de placa",
  codigo_fabricante: "Código de fabricante",
  nombre: "Nombre del repuesto",
  descripcion: "Descripción",
  categoria: "Categoría",
  subcategoria: "Subcategoría",
  equipos_compatibles: "Equipos compatibles",
  marca_aplica: "Marcas compatibles",
  stock_actual: "Stock actual",
  stock_minimo: "Stock mínimo",
  stock_maximo: "Stock máximo",
  ubicacion_almacen: "Ubicación en almacén",
  lote: "Lote",
  fecha_vencimiento: "Fecha de vencimiento",
  proveedor_id: "Proveedor principal",
  proveedor_alternativo_id: "Proveedor alternativo",
  costo_unitario: "Costo unitario",
  moneda: "Moneda",
  tiempo_entrega_dias: "Tiempo de entrega (días)",
  creado_en: "Creado en",
  actualizado_en: "Actualizado en",
  creado_por: "Creado por",
  id_movimiento: "ID de movimiento",
  id_repuesto_fk: "ID de repuesto (FK)",
  tipo_movimiento: "Tipo de movimiento",
  cantidad: "Cantidad",
  stock_anterior: "Stock anterior",
  stock_posterior: "Stock posterior",
  id_orden_trabajo: "ID orden de trabajo",
  id_equipo: "ID equipo",
  id_usuario: "ID usuario",
  id_proveedor: "ID proveedor",
  numero_documento: "Número de documento",
  lote_repuesto: "Lote del repuesto",
  fecha_movimiento: "Fecha de movimiento",
  observacion: "Observación"
};

const REP_ENUMS = {
  categoria: ["Consumible", "Componente electrónico", "Mecánico", "Accesorio", "Insumo clínico"],
  moneda: ["BOB", "USD"]
};

const REP_BOOLS = new Set([]);
const REP_DATES = new Set(["fecha_vencimiento"]);
const REP_NUMBERS = new Set(["stock_actual", "stock_minimo", "stock_maximo", "costo_unitario", "tiempo_entrega_dias"]);
const REP_TEXTAREAS = new Set(["descripcion"]);
const REP_READONLY = new Set(["id_repuesto", "creado_en", "actualizado_en", "creado_por", "foto_url", "etiqueta_placa_url"]);

/* Inyectado desde la pestaña Repuestos del archivo CMMS_Biomedico.xlsx */
const REP_FIELDS = [
  { grupo: "Identificacion", campo: "id_repuesto", tipo: "UUID", obligatorio: "si", clave: "PK", descripcion: "Identificador único interno", ejemplo: "770e8400-e29b-41d4-a716-446655440000", regla: "No lo edita el usuario", fase: "MVP" },
  { grupo: "Identificacion", campo: "codigo_interno", tipo: "VARCHAR(30)", obligatorio: "si", clave: "UNIQUE", descripcion: "Código propio del almacén", ejemplo: "REP-FILT-0023", regla: "Único y no reutilizable", fase: "MVP" },
  { grupo: "Identificacion", campo: "codigo_fabricante", tipo: "VARCHAR(80)", obligatorio: "no", clave: "", descripcion: "Referencia original del fabricante", ejemplo: "010-0034-00", regla: "Útil para pedir al importador", fase: "MVP" },
  { grupo: "Identificacion", campo: "nombre", tipo: "VARCHAR(120)", obligatorio: "si", clave: "", descripcion: "Nombre descriptivo del repuesto", ejemplo: "Filtro HEPA para esterilizador", regla: "Nomenclatura clara", fase: "MVP" },
  { grupo: "Identificacion", campo: "descripcion", tipo: "TEXT", obligatorio: "no", clave: "", descripcion: "Especificaciones técnicas o notas", ejemplo: "Filtro clase H14 99,995 % para partículas de 0,3 µm", regla: "", fase: "MVP" },
  { grupo: "Clasificacion", campo: "categoria", tipo: "VARCHAR(60)", obligatorio: "si", clave: "", descripcion: "Familia del repuesto", ejemplo: "Consumible", regla: "Consumible / Componente electrónico / Mecánico / Accesorio / Insumo clínico", fase: "MVP" },
  { grupo: "Clasificacion", campo: "subcategoria", tipo: "VARCHAR(60)", obligatorio: "no", clave: "", descripcion: "Especialización", ejemplo: "Filtro", regla: "", fase: "Extendido" },
  { grupo: "Compatibilidad", campo: "equipos_compatibles", tipo: "JSON", obligatorio: "no", clave: "", descripcion: "Lista de IDs de equipos donde aplica", ejemplo: "BIO-CEN-0001", regla: "En MVP puede ser texto libre", fase: "MVP" },
  { grupo: "Compatibilidad", campo: "marca_aplica", tipo: "VARCHAR(60)", obligatorio: "no", clave: "", descripcion: "Marcas con las que es compatible", ejemplo: "Getinge / Tuttnauer", regla: "Separadas por barra", fase: "MVP" },
  { grupo: "Inventario", campo: "stock_actual", tipo: "INTEGER", obligatorio: "si", clave: "", descripcion: "Cantidad física en almacén", ejemplo: "3", regla: ">= 0", fase: "MVP" },
  { grupo: "Inventario", campo: "stock_minimo", tipo: "INTEGER", obligatorio: "si", clave: "", descripcion: "Punto de reorden", ejemplo: "2", regla: "> 0", fase: "MVP" },
  { grupo: "Inventario", campo: "stock_maximo", tipo: "INTEGER", obligatorio: "no", clave: "", descripcion: "Límite recomendado de almacén", ejemplo: "10", regla: "> stock_minimo", fase: "Extendido" },
  { grupo: "Inventario", campo: "ubicacion_almacen", tipo: "VARCHAR(60)", obligatorio: "no", clave: "", descripcion: "Estante o bodega física", ejemplo: "Bodega A - Estante 3", regla: "", fase: "MVP" },
  { grupo: "Inventario", campo: "lote", tipo: "VARCHAR(60)", obligatorio: "no", clave: "", descripcion: "Número de lote del fabricante", ejemplo: "LOT-2026-045", regla: "Trazabilidad", fase: "Extendido" },
  { grupo: "Inventario", campo: "fecha_vencimiento", tipo: "DATE", obligatorio: "no", clave: "", descripcion: "Si el repuesto caduca", ejemplo: "2028-06-30", regla: "Crítico para insumos y baterías", fase: "MVP" },
  { grupo: "Comercial", campo: "proveedor_id", tipo: "UUID", obligatorio: "no", clave: "FK", descripcion: "Proveedor principal", ejemplo: "a1b2c3d4-0000-4000-8000-abcdef123456", regla: "Tabla proveedor", fase: "MVP" },
  { grupo: "Comercial", campo: "proveedor_alternativo_id", tipo: "UUID", obligatorio: "no", clave: "FK", descripcion: "Proveedor de respaldo por demoras de importación", ejemplo: "b2c3d4e5-0000-4000-8000-abcdef123456", regla: "Clave en contexto boliviano", fase: "Extendido" },
  { grupo: "Comercial", campo: "costo_unitario", tipo: "DECIMAL(10.2)", obligatorio: "si", clave: "", descripcion: "Último precio de compra conocido", ejemplo: "350.00", regla: "Moneda del campo", fase: "MVP" },
  { grupo: "Comercial", campo: "moneda", tipo: "VARCHAR(5)", obligatorio: "si", clave: "", descripcion: "Moneda del costo", ejemplo: "BOB", regla: "BOB / USD", fase: "MVP" },
  { grupo: "Comercial", campo: "tiempo_entrega_dias", tipo: "INTEGER", obligatorio: "recomendado", clave: "", descripcion: "Plazo típico de entrega del proveedor", ejemplo: "21", regla: "Crítico para cálculo de stock de seguridad", fase: "MVP" },
  { grupo: "Auditoria", campo: "creado_en", tipo: "TIMESTAMP", obligatorio: "si", clave: "", descripcion: "Fecha de creación", ejemplo: "2026-12-04T09:15:00", regla: "Automático", fase: "MVP" },
  { grupo: "Auditoria", campo: "actualizado_en", tipo: "TIMESTAMP", obligatorio: "si", clave: "", descripcion: "Última modificación", ejemplo: "2026-12-04T10:02:00", regla: "Automático", fase: "MVP" },
  { grupo: "Auditoria", campo: "creado_por", tipo: "UUID", obligatorio: "si", clave: "FK", descripcion: "Usuario que registró el repuesto", ejemplo: "c3d4e5f6-0000-4000-8000-abcdef123456", regla: "Tabla usuario", fase: "MVP" },
  { grupo: "Movimientos", campo: "id_movimiento", tipo: "UUID", obligatorio: "si", clave: "PK", descripcion: "Identificador único del movimiento (inmutable)", ejemplo: "880e8400-0000-4000-8000-000000000001", regla: "Generado automáticamente", fase: "MVP" },
  { grupo: "Movimientos", campo: "id_repuesto_fk", tipo: "UUID", obligatorio: "si", clave: "FK", descripcion: "Repuesto afectado (campo real: id_repuesto)", ejemplo: "770e8400-0000-4000-8000-000000000001", regla: "Tabla repuesto", fase: "MVP" },
  { grupo: "Movimientos", campo: "tipo_movimiento", tipo: "VARCHAR(15)", obligatorio: "si", clave: "", descripcion: "Naturaleza del movimiento de inventario", ejemplo: "Entrada", regla: "Entrada / Salida / Ajuste / Devolucion", fase: "MVP" },
  { grupo: "Movimientos", campo: "cantidad", tipo: "INTEGER", obligatorio: "si", clave: "", descripcion: "Unidades movidas con signo", ejemplo: "-2", regla: "Entero != 0 (+ entrada/devolución, − salida)", fase: "MVP" },
  { grupo: "Movimientos", campo: "stock_anterior", tipo: "INTEGER", obligatorio: "si", clave: "", descripcion: "Existencia antes del movimiento", ejemplo: "5", regla: ">= 0; calculado automáticamente (no editable)", fase: "MVP" },
  { grupo: "Movimientos", campo: "stock_posterior", tipo: "INTEGER", obligatorio: "si", clave: "", descripcion: "Existencia después del movimiento", ejemplo: "3", regla: ">= 0; stock_anterior + cantidad (no editable)", fase: "MVP" },
  { grupo: "Movimientos", campo: "id_orden_trabajo", tipo: "VARCHAR(40)", obligatorio: "no", clave: "FK", descripcion: "Orden de Trabajo asociada (opcional)", ejemplo: "OT-000012", regla: "Tabla orden_trabajo", fase: "MVP" },
  { grupo: "Movimientos", campo: "id_equipo", tipo: "UUID", obligatorio: "no", clave: "FK", descripcion: "Equipo biomédico destino (opcional)", ejemplo: "BIO-UCI-0001", regla: "Tabla equipo", fase: "MVP" },
  { grupo: "Movimientos", campo: "id_usuario", tipo: "UUID", obligatorio: "si", clave: "FK", descripcion: "Usuario que registra el movimiento", ejemplo: "c3d4e5f6-0000-4000-8000-abcdef123456", regla: "Tabla usuario", fase: "MVP" },
  { grupo: "Movimientos", campo: "id_proveedor", tipo: "UUID", obligatorio: "no", clave: "FK", descripcion: "Proveedor involucrado en la entrada (opcional)", ejemplo: "a1b2c3d4-0000-4000-8000-abcdef123456", regla: "Tabla proveedor", fase: "MVP" },
  { grupo: "Movimientos", campo: "numero_documento", tipo: "VARCHAR(80)", obligatorio: "no", clave: "", descripcion: "Factura, vale o acta respaldatoria", ejemplo: "FAC-00451", regla: "", fase: "MVP" },
  { grupo: "Movimientos", campo: "lote_repuesto", tipo: "VARCHAR(60)", obligatorio: "no", clave: "", descripcion: "Lote específico del movimiento", ejemplo: "LOT-2026-045", regla: "", fase: "MVP" },
  { grupo: "Movimientos", campo: "fecha_movimiento", tipo: "TIMESTAMP", obligatorio: "si", clave: "", descripcion: "Fecha y hora ISO 8601 del movimiento", ejemplo: "2026-12-03T10:45:00", regla: "Mostrada como DD/MM/YYYY", fase: "MVP" },
  { grupo: "Movimientos", campo: "observacion", tipo: "TEXT", obligatorio: "no", clave: "", descripcion: "Justificación o detalle operativo", ejemplo: "Consumo en mantenimiento correctivo", regla: "Inmutable tras guardarse", fase: "MVP" }
];

/* Directorio simulado de proveedores (tabla proveedor del MVP) */
const REP_SUPPLIERS = [
  { id: "a1b2c3d4-0000-4000-8000-abcdef123456", nombre: "Dräger Bolivia S.R.L.", contacto: "Ing. López", telefono: "+591 700 00000", pais: "Bolivia" },
  { id: "b2c3d4e5-0000-4000-8000-abcdef123456", nombre: "Mindray Latin America", contacto: "Soporte Mindray", telefono: "+591 700 11111", pais: "Bolivia" },
  { id: "c3d4e5f6-0000-4000-8000-abcdef123457", nombre: "Biomédica Import S.R.L.", contacto: "Lic. Rojas", telefono: "+591 700 22222", pais: "Bolivia" },
  { id: "d4e5f6a7-0000-4000-8000-abcdef123458", nombre: "TecnoMed Bolivia", contacto: "Ing. Quispe", telefono: "+591 700 33333", pais: "Bolivia" },
  { id: "e5f6a7b8-0000-4000-8000-abcdef123459", nombre: "Farmacorp · Insumos clínicos", contacto: "Lic. Vargas", telefono: "+591 700 44444", pais: "Bolivia" },
  { id: "f6a7b8c9-0000-4000-8000-abcdef123460", nombre: "Importadora Andina Med", contacto: "Sr. Salazar", telefono: "+591 700 55555", pais: "Bolivia" },
  { id: "a7b8c9d0-0000-4000-8000-abcdef123461", nombre: "Distribuidora Quirúrgica Boliviana", contacto: "Lic. Méndez", telefono: "+591 700 66666", pais: "Bolivia" }
];

const REP_USERS = {
  "c3d4e5f6-0000-4000-8000-abcdef123456": "Admin. Biomédica"
};

/* Catálogo de equipos conocido (para sugerir compatibilidades) */
const REP_KNOWN_EQUIPOS = [
  { codigo: "BIO-UCI-0001", nombre: "Ventilador mecánico" },
  { codigo: "BIO-UCI-0002", nombre: "Monitor de signos vitales" },
  { codigo: "BIO-QUI-0001", nombre: "Máquina de anestesia" },
  { codigo: "BIO-EMG-0001", nombre: "Desfibrilador portátil" },
  { codigo: "BIO-NEO-0001", nombre: "Incubadora neonatal" },
  { codigo: "BIO-PED-0001", nombre: "Bomba de infusión" },
  { codigo: "BIO-CEN-0001", nombre: "Esterilizador a vapor" },
  { codigo: "BIO-RAD-0001", nombre: "Equipo de rayos X portátil" },
  { codigo: "BIO-EMG-0002", nombre: "Aspirador de secreciones" }
];
