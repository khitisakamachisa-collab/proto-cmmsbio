# Reglas obligatorias del prototipo CMMS-BioAI

## Roles y Flujo de Trabajo

- **Autor:** Aprueba reglas de negocio, normativa y cambios visuales.
- **Stitch:** Define diseño, estándares de interfaz, Modelo Entidad–Relación y documentos normativos.
- **IA de Programación:** Implementa en HTML/CSS/JS respetando `AGENTS.md` al 100%. No mueve acciones entre drawers y modales ni altera reglas sin aprobación explícita.

## Reglas Técnicas y de Interfaz

- Mantener la arquitectura estática: páginas HTML en la raíz y lógica modular en `assets/*.js`.
- Usar persistencia local con `localStorage`; no introducir dependencias de servidor.
- Alinear cambios funcionales y normativos con la RM 0129/2026 y sus anexos.
- Mantener un único tema clínico Claro de alto contraste, definido en `assets/shell.css`; no incorporar selectores ni paletas alternativas.
- **Visualización en Lectura Pura:** Toda acción `Ver` (`visibility`) abre un drawer lateral derecho limpio y de solo lectura:
  1. Cabecera con título e identificador a la izquierda y botón circular `close` arriba a la derecha.
  2. Cuerpo con datos agrupados por secciones en un solo flujo vertical y sin menú lateral izquierdo. Está prohibido incluir botones de gestión en el cuerpo: documentos, fotografías, QR, etiquetas, edición o eliminación se gestionan desde la columna `Acciones`.
  3. Pie únicamente con el botón `Cerrar`. Está prohibido incluir `Eliminar`, `Editar`, `Documentos` u otras acciones secundarias en el pie.
  - Si un módulo dispone de acciones dedicadas en la fila superior de `Acciones` (Documentos / Archivos adjuntos, Fotos, Etiqueta/Placa o Código QR), los campos y secciones redundantes no deben mostrarse dentro de `Ver Detalle`; la consulta y gestión vive exclusivamente en su acción dedicada.
- Los títulos de sección de los paneles derechos de los modales `Nuevo` y `Editar` (`.form-section h3`) deben usar exactamente el mismo adorno vertical de acento que los títulos de `Ver Detalle` (`.detail-group h4::before`). El adorno no debe aplicarse al listado izquierdo de categorías (`.form-groups` / `.form-group-btn`).
- En los modales `Nuevo` y `Editar`, no se deben incluir campos ni controles para subir documentos o fotografías. Los adjuntos se gestionan exclusivamente desde las acciones dedicadas `Documentos`, `Fotos` y `QR/Identificación` de la columna `Acciones`.
- En ninguna página activa se deben mostrar bloques de `Identificación visual` (fotografías, QR o etiquetas) ni `Archivos adjuntos` dentro de `Ver Detalle`. Tampoco se permiten campos de carga de fotos, etiquetas, QR o documentos dentro de `Nuevo` / `Editar`; su gestión queda restringida a los modales dedicados de `Acciones`. Esta regla aplica a Equipos, Repuestos, Herramientas, Proveedores y Usuarios.
- Los modales de Documentos e Imágenes/Fotos deben mostrar la ruta relativa de la carpeta contenedora, permitir subir nuevos elementos y presentar acciones por ítem: Ver `visibility`, Editar/renombrar cuando aplique `edit`, Descargar `download` y Eliminar `delete`. El botón de adjuntos en Acciones usa `attach_file`; cada archivo documental usa `description`; `folder_open` queda reservado para la carpeta contenedora y la ruta.
- Toda iconografía debe usar Google Material Symbols Rounded. Solo está permitida ligadura entre `<span class="... material-symbols-rounded">` y nombres como `help`, `arrow_back`, `close`, `visibility`, `edit` y `person_off`.
- Está prohibido usar caracteres sueltos `?`, `←`, `×` ni emojis como iconografía.
- Los enlaces con apariencia de botón deben conservar `text-decoration: none` en estado normal, `hover` y `focus`.
- En las tablas, la columna `Acciones` alinea a la derecha una pila `inline-flex` vertical con `gap: 4px`: fila superior para acciones específicas (Documentos `attach_file`, Fotos `photo_camera`, QR/Identificación `qr_code_2`, Resguardo/Préstamo `swap_horiz`, en ese orden cuando apliquen); fila inferior CRUD en orden Ver `visibility`, Editar `edit`, Eliminar `delete`. El icono `folder_open` queda reservado exclusivamente para indicar la ruta de carpeta dentro de los modales; cada archivo listado usa `description`.
- **Acciones en estructura obligatoria de 2 filas**: usar `.row-actions-stack` con dos `.action-line`. La fila superior contiene exclusivamente acciones específicas/contextuales del módulo, máximo 4 iconos (por ejemplo Equipos: `Documentos` `attach_file`, `Fotos` `photo_camera`, `Etiqueta QR` `qr_code_2`, `Historial` `history`). La fila inferior es universal y fija, con exactamente `Ver detalle` `visibility`, `Editar` `edit` y `Eliminar` `delete` en ese orden. Ninguna acción específica debe colocarse en la fila inferior CRUD.
- Toda página dedicada `Ayuda<Modulo>.html` debe contener únicamente un botón/enlace de retorno `arrow_back` con texto "Volver a ..." y no debe tener botón `help` propio.
- Centralizar los Excel de datos muestra, plantillas de importación y Modo Test en `plantillas/`.
- Al cambiar archivos Excel, rutas, reglas de módulos, temas o iconografía, actualizar obligatoriamente `assets/history.js` (CHANGELOG, `histSeed()` y Reglas de Uso).
- **Diccionario de Datos obligatorio y agrupado por módulo:** Toda página o módulo CRUD/operativo (`Equipos`, `Herramientas`, `Repuestos`, `Proveedores`, `Usuarios`, `Contratos`, `Órdenes`, `Preventivo`, etc.) debe incluir obligatoriamente una pestaña `Diccionario de Datos` con chips de agrupación por categorías y conteos, y una tabla estándar de 7 columnas: `Campo | Tipo | Obligatorio | Clave | Descripción | Valores / regla | Fase`.
- **Paridad 1:1 y menú lateral por categorías:** Los formularios de Alta (`+ Nuevo`) y Edición (`Editar`) deben compartir exactamente los mismos campos del Diccionario de Datos y mostrar un menú lateral izquierdo con las mismas categorías/bloques del registro; Editar nunca debe listar todos los registros del inventario. `Ver Detalle` debe abrir un drawer lateral derecho sin menú lateral izquierdo y presentar las secciones verticalmente. Excel y CSV deben coincidir 1:1 con el diccionario.
- **Ancho único para Modales Crear y Editar (`.modal-form`):** Todo modal de Alta (`+ Nuevo`) y Edición (`Editar`) debe usar el mismo ancho completo estándar (`max-width: 1024px`) con `.form-layout` y `<nav class="form-groups">` a la izquierda. Está prohibido encoger el modal al editar.
- **Drawer `Ver Detalle`:** Toda acción `Ver` abre un drawer lateral derecho (`.drawer-overlay` / `.drawer`) con secciones agrupadas verticalmente en un solo flujo de lectura y sin menú lateral izquierdo, idéntico al patrón de `Equipos`, `Repuestos` y `Herramientas`.
- **Cabecera superior derecha (`head-actions`):** Solo puede contener el botón circular de Ayuda al final a la derecha y, cuando aplique, Configuración antes que Ayuda. Está prohibido colocar botones operativos en `<header class="page-head">`.
- **Barra estándar de acciones:** Bajo las tarjetas KPI, toda página CRUD/operativa debe mostrar exactamente tres botones alineados a la derecha: Importar (`.xlsx`/`.csv`), Exportar (Excel completo con diccionario) y `+ Nuevo <Módulo>` como botón primario al final.
- **Selector Tabla/Tarjetas:** Debe compartir altura, radio y tipografía con `.btn` y `.gchip`. En modo Tarjetas, `.rep-card-actions` usa `display: flex; flex-direction: column; align-items: flex-end; justify-content: flex-end; gap: 4px`.
- **KPIs uniformes:** Todas las pestañas operativas deben usar `.stats`/`.stat`; las vistas normativas no usan contenedores KPI personalizados.
- **Orden vertical único:** Pestañas → 4 KPI → Fila Vista/Acciones (`Tabla|Tarjetas` izquierda, Importar/Exportar/Nuevo derecha) → Fila Buscador/Filtros → Tabla/Tarjetas. La carga/limpieza demo solo vive en Configuración.
- **Separación Desarrollo/Bitácora:** `Desarrollo.html` es interna y solo visible a rol Desarrollador; `Bitacora.html` es clínica-normativa RM 0129/2026 y visible a operación/auditoría con Auditoría, Cuidado Diario Anexo 11 y Uso/Tecnovigilancia Anexo 15.
- **Modo Desarrollador dentro del Diccionario:** Cada pestaña `Diccionario de Datos` debe incluir un bloque técnico visible únicamente con cuenta/modo `Desarrollador`, oculto para Hospital, UGEM y Auditoría. Debe contener la Bitácora local del módulo, la lógica técnica y relaciones con otros módulos, y las notas de cambio a futuro.
- **Carpeta única de ayuda:** Todas las páginas `Ayuda<Modulo>.html` se centralizan en `ayuda/`. Las rutas deben actualizarse en `assets/rutas.js` y las referencias relativas deben apuntar a `assets/`.
- **CSS compartido en hoja global:** Todo componente visual compartido (Fila 3 `.rep-view-row`, selector `Tabla | Tarjetas`, `.rep-card-grid`, `.rep-card`, `.rep-card-actions` y acciones en 2 filas `.th-actions` / `.td-actions` / `.row-actions-stack`) debe vivir en `assets/styles.css`, nunca solo en el CSS de un módulo.

## Reglas Universales de UI/UX y Arquitectura de Datos (v0.6.4)

Aplican de forma obligatoria a todos los módulos (`Equipos`, `Repuestos`, `Herramientas`, `Proveedores`, `Usuarios`, `Contratos`, `Órdenes`, etc.):

1. **Regla 1 — Uniformidad Absoluta en Documentos y Fotos:**
   - Los modales de **Documentos** y **Fotos** deben usar exactamente la misma estructura y comportamiento (`GestorDocumentos`):
     - Barra superior con la ruta relativa de la **Carpeta contenedora** (`folder_open`).
     - Un único botón principal **`Adjuntar`** (`upload`).
     - **Prohibido** incluir textos o zonas redundantes como *"Arrastra y suelta archivos aquí o selecciona archivos"* o *"Agregar fotografía"*.
     - Cada archivo o foto en la lista debe mostrar exactamente los mismos 3 iconos de acción: Ver (`visibility`), Descargar (`download`) y Eliminar (`delete`).
2. **Regla 2 — Normalización y Autocompletado de Datos Maestros:**
   - Cuando una entidad tenga FK hacia una entidad maestra (ej. `Equipo` → `Proveedor`), el selector debe autocompletar los campos descriptivos (`nombre_empresa`, `contacto_principal`, `contacto_servicio_tecnico`) y dejarlos en `readonly`.
   - El usuario solo captura los datos propios de la transacción (`numero_factura`, `valor_compra`, `moneda`, `contrato_mantenimiento`).
   - **Excepción:** incluir la opción *"Otro / No registrado (manual)"* para equipos antiguos o donados sin proveedor en el maestro; solo en ese caso se habilita la edición manual de `nombre_empresa` y contactos.
3. **Regla 3 — Herencia Normativa con Override Técnico y ENUMs Estrictos:**
   - Los parámetros normativos sugeridos desde el Catálogo Oficial Anexo 1 (`frecuencia_preventivo_dias`, `criticidad`, `categoria`, `subcategoria`, `soporte_vital`, `puntaje_criticidad`) se pre-llenan con el valor normativo, pero permiten ajuste del Ingeniero Biomédico con badge `Heredado del catálogo` / `Personalizado`.
   - Los campos de referencia oficial (`mpa_oficial`, `tiempo_mp_minutos`) permanecen `readonly`.
   - Los campos normativos de estado/adquisición (`estado_operativo`, `tipo_adquisicion`, `clase_riesgo`) son **ENUMs estrictos** (`<select>` cerrado, prohibido texto libre).
   - `estado_registro` (`Activo` / `Inactivo`) es `readonly` en el formulario (se gestiona mediante baja lógica).
4. **Regla 4 — Limpieza de Formularios (Separación de Responsabilidades):**
   - Los formularios `Nuevo` y `Editar` son **exclusivamente** para datos alfanuméricos, fechas, booleanos y selectores.
   - **Prohibido** incluir campos `file`, rutas o URLs de documentos, fotos, etiquetas o QR dentro del formulario principal; su gestión vive únicamente en la fila superior de `Acciones`.
5. **Regla 5 — Trazabilidad Transversal (Auditoría Obligatoria):**
   - Toda entidad del sistema debe incluir `creado_en`, `actualizado_en` y `creado_por` (automáticos, no editables), ocultos en `Nuevo / Editar`, y visibles en el `Diccionario de Datos` y al final del drawer lateral `Ver Detalle`.
