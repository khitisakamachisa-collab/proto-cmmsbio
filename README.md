# CMMS BioAI · Prototipo de CMMS biomédico (v0.6.2)

Prototipo front-end para un CMMS de bioingeniería alineado con la **RM 0129/2026 (Bolivia)**. Está hecho con HTML, CSS y JavaScript puro: no necesita instalación ni servidor. SheetJS viaja incluido para leer y escribir Excel.

## Estado actual del prototipo (~50%–55%)

- **Módulos operativos implementados:** Equipos, Repuestos, Herramientas, Proveedores, Configuración, Bitácora normativa (`Bitacora.html`), Desarrollo (`Desarrollo.html`, solo rol Desarrollador) y páginas de Ayuda (`ayuda/`).
- **Módulos pendientes de lógica operativa:** Órdenes de Trabajo (Anexo 6), Preventivo, Planificación, Predictivo, Reportes, Usuarios y Contratos.
- **Documentación clave:**
  - [AGENTS.md](AGENTS.md) — reglas obligatorias, roles (Autor · Stitch · IA de Programación) y estándares de interfaz.
  - [docs/GESTION_DOCUMENTAL.md](docs/GESTION_DOCUMENTAL.md) — convención única de rutas, subcarpetas `DOC/` · `FOTOS/` · `CALIBRACION/`, límites e iconografía documental.
  - [Normas/README_NORMAS.md](Normas/README_NORMAS.md) — biblioteca normativa reorganizada por categorías (`ANEXOS/`, `AGEMED/`, `ASUSS/`, `IEC/`, `OMS/`, `OTROS/`) y enlace a gestión documental.

## Cómo abrirlo

1. Abre `index.html` con doble clic (Chrome o Edge recomendados) para entrar por el panel general, o `Equipos.html` para ir directo al listado de equipos.
2. También puedes servirlo localmente:
   ```bash
   python -m http.server 8080
   ```
   y visitar `http://localhost:8080`.

## Qué incluye

- **Shell transversal:** Inicio, Equipos, Repuestos, Herramientas, Proveedores, Contratos, Órdenes, Preventivo, Planificación, Predictivo, Reportes, Usuarios, Configuración, Desarrollo (solo rol Desarrollador) y Bitácora normativa.
- **Menú retráctil y móvil:** en escritorio se contrae a iconos; en pantallas pequeñas se abre como panel deslizante con botón hamburguesa. El estado se guarda en este navegador.
- **Tema clínico único:** Claro fijo de alto contraste definido en `assets/shell.css` (sin selector ni temas alternativos).
- **Orden vertical uniforme:** Pestañas → 4 KPI → Fila 3 (`Tabla | Tarjetas` izquierda + `Importar`, `Exportar`, `+ Nuevo ...` derecha) → Fila 4 (buscador izquierda + filtros, `Limpiar` y contador derecha) → Tabla o Tarjetas.
- **Ayuda contextual:** botón circular `help` junto al título o página dedicada en `ayuda/` con retorno `arrow_back`.
- **Equipos:** catálogo CRUD completo con 73 campos (incluye FK opcional `id_catalogo` y atributos heredados del Anexo 1), pestaña **Catálogo Oficial (Anexo 1)** con 239 ítems de los 9 grupos (`assets/data/catalogo_equipos_oficial.js`), selector en cascada en Alta/Edición, badge clicable **Sin homologar**, diccionario de datos agrupado, vista Tabla/Tarjetas, filtros y modales independientes de Documentos (`attach_file`), Fotos (`photo_camera`) y Etiqueta QR (`qr_code_2`).
- **Repuestos:** inventario, entidad inmutable `movimiento_repuesto` (14 campos) con pestaña **Movimientos de Stock** filtrable por tipo/repuesto/equipo/OT, alertas automáticas **Stock bajo** (badge rojo, toast y Bitácora), resguardo y préstamos, vencimientos, vista Tabla/Tarjetas y diccionario de datos.
- **Herramientas:** inventario individual por N° de serie, entidad inmutable `calibracion` (17 campos) con pestaña **Historial de Calibraciones** ordenada por vencimiento próximo y botón `add_circle` en Acciones, resguardo/préstamos, requerimientos normativos con cálculo dinámico desde el catálogo Anexo 1 (tiempo MP anual, técnicos, ingenieros y m² de taller), indicador de cumplimiento Anexo 1 y diccionario de 24 + 17 campos.
- **Proveedores:** directorio comercial, evaluaciones con semáforo, contactos, contratos asociados y gestión documental.
- **Bitácora y Desarrollo:** `Desarrollo.html` conserva el historial interno, registro de cambios (**v0.6.2**), próximos pasos, guía visual y reglas de uso (visible por defecto al rol Desarrollador). `Bitacora.html` aloja la Auditoría del Sistema, Cuidado Diario (Anexo 11) y Uso/Tecnovigilancia (Anexo 15).
- **Excel de ida y vuelta:** exportación e importación `.xlsx`, `.xls` y `.csv` con `assets/vendor/xlsx.full.min.js`. Los libros muestra y plantillas de prueba se centralizan en `plantillas/`.
- **Persistencia local:** equipos, repuestos, movimientos, herramientas, proveedores, historial, notas, documentos, rutas y estado del menú se guardan en `localStorage`.

## Estructura principal

| Ruta | Contenido |
|---|---|
| `index.html`, `Equipos.html`, `Repuestos.html`, `Herramientas.html`, `Proveedores.html`, `Configuracion.html` | Páginas operativas activas. |
| `Contratos.html`, `Ordenes.html`, `Preventivo.html`, `Planificacion.html`, `Predictivo.html`, `Reportes.html`, `Usuarios.html` | Módulos pendientes de lógica operativa. |
| `Bitacora.html` | Auditoría normativa, Cuidado Diario (Anexo 11) y Uso/Tecnovigilancia (Anexo 15). |
| `Desarrollo.html` | Control interno de versiones (`v0.6.2`), guía de estilo y reglas de uso (rol Desarrollador). |
| `ayuda/` | Páginas dedicadas de ayuda contextual. |
| `docs/GESTION_DOCUMENTAL.md` | Estándar de gestión documental, fotos, rutas e iconografía. |
| `Normas/` | Biblioteca normativa por categorías (`ANEXOS/`, `AGEMED/`, `ASUSS/`, `IEC/`, `OMS/`, `OTROS/`) e índice `README_NORMAS.md`. |
| `DEMOS/` | Archivos PDF/JPEG reales de prueba (reemplaza a la antigua carpeta `documentos/`). |
| `uploads/` | Estructura oficial de carpetas por entidad (`DOC/`, `FOTOS/`, `CALIBRACION/`). |
| `plantillas/` | Libros Excel de referencia y datos muestra. |
| `assets/` | CSS global (`styles.css`, `shell.css`), JS modular, imágenes demo y SheetJS local. |
| `assets/rutas.js` | Convención única de rutas relativas bajo `uploads/` y metadatos `.meta.json` simulados. |

## Documentos, fotos y almacenamiento simulado

- Los archivos de prueba residen en `DEMOS/` y los libros Excel de muestra en `plantillas/`.
- Los archivos cargados desde los modales dedicados (`attach_file`, `photo_camera`, `qr_code_2`) se guardan en `localStorage` como *data URL* junto con su ruta relativa bajo `uploads/<ENTIDAD>/<PREFIJO><DIGITOS>_<Nombre_Sanitizado>/<SUBCARPETA>/<archivo.ext>` (sufijo `_v2`, `_v3` ante colisiones) y su `.meta.json` simulado.
- El drawer `Ver Detalle` es de **lectura pura** (no lista ni gestiona documentos, fotos ni QR); los formularios `Nuevo` y `Editar` nunca suben archivos ni fotos.
- El límite por archivo se mantiene en **1,2 MB** en este prototipo *frontend-only* para no agotar la cuota de `localStorage`.
- Consulta el estándar completo en [docs/GESTION_DOCUMENTAL.md](docs/GESTION_DOCUMENTAL.md).
- **PENDIENTE (fase con backend real):** migrar el almacenamiento binario a **IndexedDB** / servidor documental, retirar el límite de 1,2 MB y habilitar migración física de carpetas.

## Tipografía e iconos

- **Inter** (Google Fonts), pesos 400 a 700.
- **Material Symbols Rounded** (Google Fonts), eje óptico 24, peso 400.
- Iconografía documental estándar: `attach_file` (botón Documentos en fila/tarjeta), `description` (cada archivo listado), `photo_camera` (Fotos/placas/QR) y `folder_open` (exclusivo para la ruta de carpeta dentro de modales).
- Prohibidos caracteres sueltos `?`, `←`, `×` y emojis como iconografía.

## Notas

- Claves principales de almacenamiento: `cmms_biomedico_equipos_v1`, `cmms_biomedico_catalogo_oficial_v1`, `cmms_biomedico_herramientas_v1`, `cmms_biomedico_calibraciones_v1`, `cmms_biomedico_ugem_v1`, `cmms_biomedico_repuestos_v1`, `cmms_biomedico_repuestos_movimientos_v1`, `cmms_biomedico_proveedores_v1`, `cmms_biomedico_usuarios_v1`, `cmms_biomedico_historial_v1`, `cmms_biomedico_notas_v1`, `cmms_biomedico_documentos_v1`, `cmms_biomedico_meta_v1`, `cmms_biomedico_rutas_seq_v1` y `cmms_biomedico_sidebar_v1`.
- Prefijos obligatorios no reutilizables en `uploads/`: `E` (4 dígitos), `R` (4 dígitos), `H` (4 dígitos), `P` (4 dígitos), `C` (4 dígitos), `OT` (6 dígitos).
- Este prototipo no tiene backend ni autenticación real: está orientado a revisar contenido, normativa y experiencia de uso antes de implementar el sistema productivo.
