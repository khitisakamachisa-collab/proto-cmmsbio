# 📚 Biblioteca Normativa - CMMS-BioAI

## 🇧🇴 NORMATIVA NACIONAL DE BOLIVIA

### Documento Principal
- **NORMA NACIONAL DE GESTIÓN DE EQUIPOS MÉDICOS** (RM 0129/2026)
  - Archivo: `NORMA NACIONAL DE GESTIÓN DE EQUIPOS MÉDICOS.pdf`
  - Fecha: 16 de marzo de 2026
  - Fuente: Ministerio de Salud y Deportes de Bolivia
  - **IMPORTANTE**: Este es el documento rector del proyecto. Todo el CMMS debe cumplir con esta norma.

### Anexos Oficiales (Carpeta `/ANEXOS/`)
| Anexo | Contenido |
|-------|-----------|
| 1 | Método de Requerimientos para UGEM |
| 2 | Manual de Organización y Funciones (MOF) |
| 3 | Inventario Técnico de Equipos Médicos |
| 4 | Inventario de Repuestos y Accesorios |
| 5 | Ficha Técnica de Equipos |
| 6 | Orden de Servicio |
| 7 | Hoja de Vida / Kardex |
| 8 | Indicadores de Gestión |
| 9 | Control de Contratos |
| 10 | Protocolo de Mantenimiento Preventivo |
| 11 | Protocolo de Cuidado Diario |
| 12 | Método Fennigkoh-Smith (Frecuencia de Mantenimiento) |
| 13 | Protocolo de Emergencia (Equipos de Apoyo Vital) |
| 14 | Plantilla PAGEM (Plan Anual de Gestión) |
| 15 | Registro de Uso de Equipos |

### Documentos AGEMED (Carpeta `/AGEMED/`)
- **NORMA-2025-01**: Manual de Registro Sanitario de Dispositivos Médicos de Diagnóstico In Vitro (DMDIV)

### Normativa Internacional (Carpetas `/IEC/`, `/OMS/`)
- **IEC 60601-1 Ed. 3.2**: Seguridad de equipos electromédicos

---

## 🤖 GUÍA PARA IAs DE PROGRAMACIÓN

### Contexto del Proyecto
Este repositorio contiene el prototipo de un **Sistema de Gestión de Mantenimiento Biomédico (CMMS)** desarrollado para cumplir con la **Norma Nacional de Gestión de Equipos Médicos de Bolivia (RM 0129/2026)**.

### Reglas de Oro
1. **Toda funcionalidad debe tener respaldo normativo**: Si agregas un campo, botón o proceso, debe estar justificado en la norma o sus anexos.
2. **Los anexos son formatos oficiales**: Los formularios de los anexos (3-15) son los formatos que el sistema debe generar o importar.
3. **Los indicadores del Anexo 8 son obligatorios**: El sistema debe calcular automáticamente los 14 indicadores nacionales.
4. **El método Fennigkoh-Smith (Anexo 12) es el estándar**: Usar para calcular frecuencias de mantenimiento preventivo.
5. **El protocolo de emergencia (Anexo 13) es crítico**: Implementar para equipos de apoyo vital.

### Módulos del Sistema y su Base Normativa
| Módulo | Base Normativa |
|--------|----------------|
| Equipos | Anexo 3 (Inventario), Anexo 5 (Ficha Técnica) |
| Repuestos | Anexo 4 (Inventario de Repuestos) |
| Órdenes de Trabajo | Anexo 6 (Orden de Servicio) |
| Historial | Anexo 7 (Hoja de Vida) |
| Indicadores | Anexo 8 (Indicadores de Gestión) |
| Contratos | Anexo 9 (Control de Contratos) |
| Preventivo | Anexo 10 (Protocolo Preventivo), Anexo 12 (Fennigkoh-Smith) |
| Cuidado Diario | Anexo 11 (Protocolo Cuidado Diario) |
| Registro de Uso | Anexo 15 (Registro de Uso) |
| UGEM | Anexo 1 (Método de Requerimientos) |
| PAGEM | Anexo 14 (Plantilla PAGEM) |

### Gestión Documental y Archivos
La convención única de rutas relativas (`uploads/`), subcarpetas (`DOC/`, `FOTOS/`, `CALIBRACION/`), sanitización ASCII, límites de tamaño (`1,2 MB` en prototipo), iconografía estándar (`attach_file`, `description`, `photo_camera`, `folder_open`), uso de `DEMOS/` y correspondencia por anexo RM 0129/2026 se documenta en:

- **[docs/GESTION_DOCUMENTAL.md](../docs/GESTION_DOCUMENTAL.md)**

### Catálogo Oficial de Equipos (Anexo 1 · v0.6.2)
El listado maestro extraído de `Normas/ANEXOS/ANEXO 1.xlsx` (hoja `Cálculo`, **239 registros** distribuidos en los **9 grupos** oficiales) se distribuye como script compatible con `file://` y `http://` en:

- **`assets/data/catalogo_equipos_oficial.js`** — consumido por la pestaña *Catálogo Oficial (Anexo 1)* de `Equipos.html`, el selector en cascada de alta/edición, la homologación opcional por `id_catalogo` y el cálculo automático de carga preventiva/técnicos/m² de taller en `assets/ugem-equipamiento.js`.

### Contacto
- **Desarrollador Principal**: Raúl Alejandro Quispe Larico
- **Proyecto**: Tesis de Maestría en Ingeniería Biomédica
- **Año**: 2026