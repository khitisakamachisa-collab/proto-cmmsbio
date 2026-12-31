# Gestión Documental, Fotografías y Rutas · CMMS-BioAI (v0.6.1)

Estándar oficial de archivos adjuntos, fotografías, placas, códigos QR y certificados metrológicos alineado con la **RM 0129/2026 (Bolivia)**.

---

## 1. Propósito y Roles de Trabajo

Establecer una convención única, trazable y auditable para almacenar y consultar documentos técnicos y evidencia fotográfica en todos los módulos del prototipo **CMMS-BioAI** y en su futura migración a backend real.

- **Autor:** Aprueba reglas de negocio, normativa y cambios visuales.
- **Stitch:** Define diseño, estándares de interfaz, Modelo Entidad–Relación y documentos normativos.
- **IA de Programación:** Implementa en HTML/CSS/JS respetando `AGENTS.md` al 100%, sin mover acciones entre drawers y modales ni alterar reglas sin aprobación explícita.

---

## 2. Reglas de UI/UX e Iconografía

1. **Drawer `Ver Detalle` = Lectura Pura:**
   - Cabecera con título/código a la izquierda y botón circular `close` (`X`) arriba a la derecha.
   - Cuerpo en un solo flujo vertical sin menú lateral izquierdo y **sin botones ni bloques de gestión** (no muestra ni permite subir/eliminar documentos, fotos, placas ni QR).
   - Pie (`drawer-foot`) con únicamente el botón **`Cerrar`**.
2. **Formularios `Nuevo` / `Editar`:**
   - **Prohibido subir archivos ni fotos** dentro de los modales de alta o edición (`.modal-form`).
3. **Modales dedicados (`720px`):**
   - La carga, consulta, vista previa, descarga, copiado de ruta y eliminación de documentos se realiza desde el modal dedicado (`GestorDocumentos`, `.modal-docs` de `max-width: 720px`).
   - Las fotografías y etiquetas QR usan sus propios modales independientes de `720px` con ruta de carpeta contenedora.
4. **Iconografía obligatoria (Google Material Symbols Rounded):**
   - `attach_file` — botón **Documentos** en la fila superior de `Acciones` (con contador cuando hay archivos).
   - `description` — icono de cada archivo listado dentro del modal documental.
   - `photo_camera` — botón **Fotos** (fotografías del activo, placa y evidencia visual, con contador).
   - `folder_open` — **exclusivo** para indicar la ruta de carpeta contenedora dentro de los modales.

---

## 3. Convención Única de Rutas y Sanitización

Todas las rutas persistidas son **relativas** a la raíz del proyecto:

```text
uploads/<ENTIDAD>/<PREFIJO><DIGITOS>_<Nombre_Sanitizado>/<SUBCARPETA>/<archivo.ext>
```

### Entidades y subcarpetas (`assets/rutas.js`)

| Entidad | Carpeta | Prefijo | Dígitos | Subcarpetas | Ejemplo |
|---|---|---|---|---|---|
| `equipo` | `EQUIPOS` | `E` | 4 | `DOC`, `FOTOS`, `CALIBRACION` | `uploads/EQUIPOS/E0001_Ventilador_Mecanico/DOC/manual_usuario.pdf` |
| `repuesto` | `REPUESTOS` | `R` | 4 | `DOC`, `FOTOS` | `uploads/REPUESTOS/R0001_Sensor_SpO2/FOTOS/sensor.jpg` |
| `herramienta` | `HERRAMIENTAS` | `H` | 4 | `DOC`, `FOTOS`, `CALIBRACION` | `uploads/HERRAMIENTAS/H0001_Multimetro_Fluke_87V/CALIBRACION/certificado_2026.pdf` |
| `proveedor` | `PROVEEDORES` | `P` | 4 | `DOC` | `uploads/PROVEEDORES/P0001_Proveedor_Ejemplo/DOC/brochure.pdf` |
| `contrato` | `CONTRATOS` | `C` | 4 | `DOC` | `uploads/CONTRATOS/C0001_Contrato_Mantenimiento_Ejemplo/DOC/contrato_firmado.pdf` |
| `orden` | `ORDENES` | `OT` | 6 | `DOC`, `FOTOS` | `uploads/ORDENES/OT000001_Orden_Trabajo_Ejemplo/DOC/informe_servicio.pdf` |

### Reglas de sanitización y colisiones
- Prefijos **no reutilizables** aunque se elimine el registro (`cmms_biomedico_rutas_seq_v1`).
- Normalización **ASCII**: se eliminan tildes/diacríticos (`NFD`), se reemplazan espacios y símbolos por `_` y la extensión se pasa a minúsculas.
- Ante colisión de nombres en la misma subcarpeta, se agrega sufijo incremental **`_v2`**, **`_v3`**, etc.
- Fotografías, etiquetas/placas y códigos QR se almacenan siempre en **`FOTOS/`** y nunca se mezclan con `DOC/`.
- Cada entidad mantiene metadatos `.meta.json` (simulados en `localStorage` bajo `cmms_biomedico_meta_v1`) con listas separadas para `documents`, `photos` y `calibration`.

---

## 4. Tipos de Documentos y Fotos por Entidad (RM 0129/2026)

| Entidad | Subcarpeta | Tipos permitidos / recomendados | Referencia RM 0129/2026 |
|---|---|---|---|
| **Equipos** | `DOC/` | Manual de usuario, Manual técnico, Ficha técnica, Registro sanitario, Certificado de mantenimiento, Acta de recepción/baja, Otro | Anexos 3, 7, 10, 12, 13 · Secciones 3.2.3 y 3.2.6 |
| **Equipos** | `CALIBRACION/` | Certificado de calibración, Informe de seguridad eléctrica / verificación metrológica | Anexos 7, 10 · Sección 3.2.6 |
| **Equipos** | `FOTOS/` | Fotografía del equipo, Etiqueta / placa del fabricante, Código QR | Anexos 3, 7 |
| **Repuestos** | `DOC/` | Ficha técnica, Hoja de seguridad, Factura / garantía, Acta de resguardo, Otro | Anexo 4 |
| **Repuestos** | `FOTOS/` | Fotografía del repuesto, Lote / empaque, Código QR, Estado en resguardo | Anexo 4 |
| **Herramientas** | `DOC/` | Manual, Acta de resguardo/préstamo, Ficha técnica, Otro | Anexos 1, 5, 9 |
| **Herramientas** | `CALIBRACION/` | Certificado de calibración vigente / histórico | Anexo 1 · Tablas 8 y 9 |
| **Herramientas** | `FOTOS/` | Fotografía de la herramienta, Etiqueta QR, Estado al envío/retorno | Anexos 1, 5 |
| **Proveedores** | `DOC/` | Registro AGEMED, Certificación ISO 13485 / 9001, Acreditación de laboratorio (IBMETRO), Catálogo, Garantía, Otro | Anexos 5, 9 · Sección 3.2.3 |
| **Contratos** | `DOC/` | Contrato firmado, Adendas, Alcance técnico, Acta de conformidad, Otro | Anexos 5, 9 |
| **Órdenes de Trabajo** | `DOC/` | Informe de servicio, Orden de trabajo firmada, Protocolo preventivo/correctivo, Presupuesto, Otro | Anexos 6, 7, 10, 12, 13 |
| **Órdenes de Trabajo** | `FOTOS/` | Evidencia fotográfica antes / después de la intervención | Anexos 6, 7 |

---

## 5. Flujo de Subida, Límites, `DEMOS/` y Plan de Migración

1. **Selección:** el usuario abre el modal dedicado desde la fila superior de `Acciones` (`attach_file` o `photo_camera`).
2. **Validación:**
   - Extensiones permitidas: `.pdf`, `.doc`, `.docx`, `.xls`, `.xlsx`, `.csv`, `.txt`, `.html`, `.png`, `.jpg`, `.jpeg`, `.webp`, `.svg` (en fotos: solo imágenes).
   - **Tope temporal en prototipo:** **1,2 MB** (`1.2 * 1024 * 1024` bytes) por archivo en `localStorage` (`CMMSRutas.MAX_FILE_BYTES`).
   - Tipo *Otro*: exige nombre personalizado.
3. **Asignación de ruta:** `CMMSRutas.buildDocPath()` resuelve la subcarpeta (`DOC/`, `FOTOS/` o `CALIBRACION/`), sanitiza el nombre en ASCII y evita colisiones con `_v2`, `_v3`, etc.
4. **Persistencia local:** se guarda el *data URL*, la ruta relativa y se sincroniza `.meta.json` simulado (`CMMSRutas.syncEntityMeta()`).
5. **Archivos de demostración (`DEMOS/`):** todos los PDF y JPEG de prueba residen en `DEMOS/` (la antigua carpeta `documentos/` fue eliminada en v0.6.1). Los libros Excel de muestra y plantillas permanecen en `plantillas/`.
6. **Plan de migración a backend real:**
   - Reemplazar el almacenamiento en `localStorage` (*data URL*) por almacenamiento de objetos / servidor documental (o IndexedDB en transición offline).
   - Persistir `.meta.json` reales junto a los archivos físicos bajo la misma estructura `uploads/`.
   - Retirar el límite temporal de `1,2 MB` y habilitar validación MIME en servidor, hashes SHA-256 de integridad, control de acceso por rol e inmutabilidad auditable.
