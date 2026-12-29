# Modelo Entidad-Relación (Tentativo) · CMMS-BioAI

> **Estado:** Actualizado con Catálogo Oficial de Equipos (Anexo 1), Calibraciones (Anexo 12) y Movimientos de Repuestos (Anexo 4) para validación contra los **Diccionarios de Datos** antes de implementar `Contratos`, `Órdenes`, `Preventivo`, `Planificación`, `Predictivo` y `Reportes`.  
> **Marco normativo:** Norma Nacional de Gestión de Equipos Médicos **RM 0129/2026** (Anexos 1–15).

---

## 1. Mapa General de Dependencias (Vista Rápida)

```text
[CATALOGO_EQUIPOS_OFICIAL (Anexo 1)]
         │ (id_catalogo - FK opcional)
         ▼
[USUARIO / TÉCNICO UGEM] ──┬──> [EQUIPO BIOMÉDICO] <── [PROVEEDOR]
                           │           │                   │
                           │           ├──> [CONTRATO] <───┘
                           │           │                   │
[HERRAMIENTA DE TALLER] ───┼──> [ORDEN DE TRABAJO (OT)] <── [REPUESTO / CONSUMIBLE]
   │                       │           ▲                         │
   ├──> [CALIBRACION] ─────┼───────────┼─────────────────────────┼──> [PROVEEDOR (Lab.)]
   │                       │           │                         ▼
   │                       │           └────────────── [MOVIMIENTO_REPUESTO]
   │                       │
   │                       ├──> [MANT. PREVENTIVO / ANEXO 10 & 12]
   │                       ├──> [PLANIFICACIÓN ANUAL (PAGEM)]
   │                       ├──> [CUIDADO DIARIO (ANEXO 11)] & [USO / TECNOVIGILANCIA (ANEXO 15)]
   │                       └──> [BITÁCORA DE AUDITORÍA]  (registra acciones de todas las entidades)
```

---

## 2. Entidades Maestras y Tablas de Trazabilidad

### 2.0. `CatalogoEquiposOficial` (`id_catalogo` · PK) — *RM 0129/2026 Anexo 1*
- **Atributos clave:** `grupo_numero` (`01`–`09`), `nombre_grupo`, `subgrupo_numero` (`1`–`99`), `nombre_equipo_oficial`, `mpa_oficial` (`1`, `2` o `3`), `tiempo_mp_minutos` (`15`–`240`), `requiere_analizador_especializado`, `analizador_requerido`, `es_apoyo_vital`, `puntaje_funcion_default`, `puntaje_riesgo_default`, `puntaje_requisitos_default`, `activo`.
- **Relaciones:**
  - `1:N` con `Equipo` (mediante `id_catalogo` como FK opcional en `Equipo`, autocompletando nombre oficial, MPA, tiempo de MP y valores sugeridos).

### 2.1. `Usuario` (`id_usuario` · PK)
- **Atributos clave:** `codigo_usuario` (UNIQUE), `nombre_completo`, `cargo_ugem` (`Ingeniero Clínico`, `Técnico Biomédico`, `Jefe de Servicio`, `Auditor`, etc.), `rol_sistema`, `servicios_asignados`, `estado_registro` (`Activo` / `Inactivo`).
- **Relaciones:**
  - `1:N` con `Equipo` (técnico responsable / creador).
  - `1:N` con `OrdenTrabajo` (solicitante, técnico asignado, aprobador de cierre).
  - `1:N` con `MovimientoRepuesto`, `Calibracion` (`creado_por`) y `PrestamoHerramienta` (responsable).
  - `1:N` con `CuidadoDiario` (Anexo 11) y `UsoTecnovigilancia` (Anexo 15).
  - `1:N` con `AuditoriaSistema` (autor de cada evento).

### 2.2. `Proveedor` (`id_proveedor` · PK)
- **Atributos clave:** `codigo_proveedor` (UNIQUE), `razon_social`, `nit`, `tipo` (`Fabricante`, `Importador`, `Servicio Técnico Autorizado`, `Laboratorio Calibración`), `ofrece_calibracion`, `ciudad`, `tiempo_respuesta_h`, `estado_registro`.
- **Subentidad dependiente (`1:N`):** `EvaluacionProveedor` (histórico de calificaciones de solo lectura).
- **Relaciones:**
  - `1:N` con `Equipo` (`proveedor_id` — suministrador / servicio técnico).
  - `1:N` con `Repuesto` (`proveedor_id` y `proveedor_alternativo_id`) y `MovimientoRepuesto` (entradas por compra).
  - `1:N` con `Calibracion` (`id_laboratorio`, filtrado a proveedores con `ofrece_calibracion = true`).
  - `1:N` con `Contrato` (`proveedor_id` — obligatorio).

### 2.3. `Equipo` (`id_equipo` · PK)
- **Atributos clave:** `codigo_interno` (UNIQUE, no reutilizable tras la baja), `codigo_emd` (EMDN), `nombre_equipo`, `marca`, `modelo`, `numero_serie`, `grupo_numero` (derivado), `subgrupo_numero` (derivado), `mpa_oficial` (heredado), `tiempo_mp_minutos` (heredado), `categoria`, `subcategoria`, `clase_riesgo` (`I`, `IIa`, `IIb`, `III` AGEMED), `criticidad` (`Alta`, `Media`, `Baja`; alias `nivel_criticidad`), `soporte_vital` (boolean), `puntaje_criticidad` (Fennigkoh y Smith / Anexo 12, `Math.round(GE / 2)` escala 1–10), `fuente_clasificacion` (`'Manual'` | `'Clasificador_IA'` | `'Mixto'`), `area_servicio`, `estado_operativo`, `estado_registro`.
- **Llaves foráneas:** `id_catalogo` → `CatalogoEquiposOficial` (opcional para compatibilidad con registros previos), `proveedor_id` → `Proveedor`, `tecnico_responsable_id` → `Usuario`, `creado_por` → `Usuario`.
- **Contrato de Integración Futura (`clasificador_medico` · Backend Python):**
  - El prototipo frontend actual **no** integra el backend Python, pero preserva los **campos gancho** (`codigo_emd`, `clase_riesgo`, `puntaje_criticidad`, `criticidad`/`nivel_criticidad` y `fuente_clasificacion`) para que en fase de producción el servicio externo `clasificador_medico` consuma y sugiera valores vía `POST /api/v1/clasificar`.
  - **Inmutabilidad de la decisión humana:** si el usuario edita manualmente cualquier campo sugerido (ya sea desde `CatalogoEquiposOficial` o desde `Clasificador_IA`), el sistema marca el campo como **Personalizado** (y `fuente_clasificacion = 'Mixto'` o `'Manual'`) y bloquea la sobrescritura automática.
- **Relaciones:**
  - `N:M` con `Repuesto` (compatibilidad equipo–repuesto).
  - `N:M` con `Contrato` (equipos cubiertos por un contrato).
  - `1:N` con `OrdenTrabajo`, `MovimientoRepuesto`, `MantenimientoPreventivo`, `CuidadoDiario` (Anexo 11), `UsoTecnovigilancia` (Anexo 15) y `PrediccionBioAI`.

### 2.4. `Repuesto` (`id_repuesto` · PK)
- **Atributos clave:** `codigo_repuesto` / `part_number` (UNIQUE), `nombre`, `categoria`, `stock_actual`, `stock_minimo`, `stock_maximo`, `costo_unitario`, `fecha_vencimiento`, `estado_registro`.
- **Llaves foráneas:** `proveedor_id`, `proveedor_alternativo_id` → `Proveedor`.
- **Subentidad dependiente (`1:N`):** `MovimientoRepuesto` (`id_movimiento` PK, `id_repuesto` FK, `tipo_movimiento` [`Entrada` / `Salida` / `Ajuste` / `Devolucion`], `cantidad`, `stock_anterior`, `stock_posterior`, `id_orden_trabajo` FK, `id_equipo` FK, `id_usuario` FK, `id_proveedor` FK, `numero_documento`, `lote_repuesto`, `fecha_movimiento`, `observacion`). Actualiza automáticamente `stock_actual` y dispara alerta si `stock_posterior < stock_minimo`.

### 2.5. `Herramienta` (`id_herramienta` · PK)
- **Atributos clave:** `codigo_herramienta` (UNIQUE), `nombre`, `tipo` (`Básica`, `Especializada` Anexo 1), `requiere_calibracion`, `fecha_ultima_calibracion`, `fecha_proxima_calibracion`, `estado_calibracion`, `certificado_calibracion_url`, `estado_operativo`, `estado_registro`.
- **Subentidades dependientes (`1:N`):**
  - `PrestamoHerramienta` (custodio `id_usuario`, fecha préstamo/devolución, estado).
  - `Calibracion` (`id_calibracion` PK, `id_herramienta` FK, `id_laboratorio` FK → `Proveedor`, `nombre_tecnico_responsable`, `numero_certificado`, `fecha_emision`, `fecha_vencimiento`, `certificado_url` [ruta relativa sin barra inicial: `uploads/HERRAMIENTAS/.../CALIBRACION/...`], `resultado`, `observaciones`, `norma_aplicada`, `incertidumbre_medicion`, `puntos_calibrados`, `costo_calibracion_bs`, `moneda`, `creado_en`, `creado_por` FK → `Usuario`). Actualiza automáticamente fechas y estado vigente en `Herramienta`.

---

## 3. Entidades Operativas y Normativas (Siguientes fases)

| Entidad | Clave Primaria | Depende de (FK obligatorias) | Tablas Hijas / Trazabilidad |
| :--- | :--- | :--- | :--- |
| **`Contrato`** | `id_contrato` | `id_proveedor` (`Proveedor`), `responsable_id` (`Usuario`) | Relación `N:M` `Contrato_Equipo` |
| **`OrdenTrabajo` (OT)** | `id_ot` | `id_equipo` (`Equipo`), `solicitante_id` (`Usuario`), `tecnico_id` (`Usuario`) | Consumo en `MovimientoRepuesto`, uso de `Herramienta`, cierre en Hoja de Vida (Anexo 7) |
| **`PlanPreventivo`** | `id_plan` | `id_equipo` (`Equipo`), `tecnico_id` (`Usuario`), `id_contrato` (opcional) | Ejecuciones Anexo 10, genera `OrdenTrabajo` preventiva |
| **`PlanificacionPAGEM`** | `id_pagem` | Consolida `PlanPreventivo`, `Contrato`, `Herramienta` y `Repuesto` | Cronograma anual y presupuesto POA |
| **`CuidadoDiario`** | `id_cuidado` | `id_equipo` (`Equipo`), `usuario_id` (`Usuario`) | Si detecta falla, dispara `OrdenTrabajo` |
| **`UsoTecnovigilancia`** | `id_uso` | `id_equipo` (`Equipo`), `usuario_id` (`Usuario`) | Alimenta `PrediccionBioAI` y alertas de eventos adversos |
| **`PrediccionBioAI`** | `id_prediccion` | `id_equipo` (`Equipo`) | Lee `UsoTecnovigilancia` + historial de `OrdenTrabajo`; puede generar `OrdenTrabajo` |

---

## 4. Entidades Transversales (Comunes a los módulos)

- **`DocumentoAdjunto` (`id_documento`):** `entidad_tipo` (`equipo`, `repuesto`, `herramienta`, `proveedor`, `contrato`, `orden`), `entidad_id`, `nombre_archivo`, `ruta_relativa`, `fecha_carga`, `usuario_id`.
- **`Fotografia` (`id_foto`):** `entidad_tipo`, `entidad_id`, `nombre_archivo`, `ruta_relativa`, `fecha_carga`, `usuario_id`.
- **`AuditoriaSistema` (`id_evento`):** `timestamp`, `usuario_id`, `rol`, `modulo`, `entidad_tipo`, `entidad_id`, `accion` (`Crear`, `Modificar`, `Baja Lógica`, `Eliminar`, `Exportar`, `Acceso`), `resumen_cambio`.

---

## 5. Regla Tentativa de Integridad Referencial (Borrar vs. Baja Lógica)

Para proteger la trazabilidad exigida por **RM 0129/2026**, el botón **Eliminar** debe aplicar la siguiente validación antes de borrar un registro:

| Entidad | ¿Cuándo SÍ se puede eliminar físicamente? | ¿Cuándo se BLOQUEA el borrado y pasa a **Baja Lógica (`Inactivo` / `Dado de baja`)**? |
| :--- | :--- | :--- |
| **`CatalogoEquiposOficial`** | Ítem de prueba sin equipos vinculados. | Tiene al menos 1 `Equipo` asociado (`activo = false`). |
| **`Equipo`** | Registro recién creado por error, **sin** OTs, **sin** preventivos, **sin** cuidado diario (Anexo 11) ni uso (Anexo 15). | Tiene al menos 1 OT, preventivo, cuidado diario, registro de uso o contrato histórico. Su `codigo_interno` **nunca** se reutiliza. |
| **`Repuesto`** | Nunca tuvo movimientos de stock ni consumo en OT. | Tiene al menos 1 `MovimientoRepuesto` o está vinculado a una OT. |
| **`Herramienta`** | Sin historial de préstamos ni registros en `Calibracion`. | Tiene historial de `PrestamoHerramienta` o al menos 1 `Calibracion` registrada. |
| **`Proveedor`** | No tiene contratos, equipos, repuestos, calibraciones ni evaluaciones asociadas. | Está referenciado en cualquier `Equipo`, `Repuesto`, `Contrato`, `Calibracion` o `EvaluacionProveedor`. |
| **`Usuario`** | Nunca ha iniciado sesión ni firmado o creado registros. | Aparece en `creado_por`, OTs, movimientos de stock, calibraciones, préstamos, cuidado diario o auditoría. |

---

## 6. Matriz de Auditoría Automática (`Bitácora -> Auditoría del Sistema`)

Toda acción crítica debe registrar una entrada inalterable (solo lectura para usuarios; no editable ni borrable):
- **Alta / Creación:** Nuevo `Equipo`, `Repuesto`, `Herramienta`, `Proveedor`, `Usuario`, `Contrato`, `OrdenTrabajo`, `Calibracion`, `MovimientoRepuesto`.
- **Modificación de campos críticos:** Cambio de `estado_operativo`, `criticidad`, `clase_riesgo`, `soporte_vital`, `rol_sistema`, `stock_actual` o fechas de vigencia contractual/calibración.
- **Baja Lógica o Eliminación:** Registro obligatorio de motivo/respaldo y usuario autorizador.
- **Exportación de reportes o datos maestros:** Registro de quién exportó y qué módulo/anexo se descargó.

---

## 7. Próximo Paso de Validación

Revisar campo por campo el **Diccionario de Datos** actual de cada módulo activo (`Equipos`, `Repuestos`, `Herramientas`, `Proveedores`, `Usuarios`) para confirmar:
1. Que las **llaves foráneas (`FK`)** propuestas coincidan con los campos reales (incluyendo `id_catalogo`, `id_laboratorio`, `id_repuesto` y `id_equipo`).
2. Qué campos deben ser **obligatorios** desde el MVP y cuáles admiten edición o bloqueo tras aprobarse.
