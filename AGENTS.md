# Reglas obligatorias del prototipo CMMS-BioAI

- Mantener la arquitectura estática: páginas HTML en la raíz y lógica modular en `assets/*.js`.
- Usar persistencia local con `localStorage`; no introducir dependencias de servidor.
- Alinear cambios funcionales y normativos con la RM 0129/2026 y sus anexos.
- Mantener un único tema clínico Claro de alto contraste, definido en `assets/shell.css`; no incorporar selectores ni paletas alternativas.
- Toda iconografía debe usar Google Material Symbols Rounded. Solo está permitida ligadura entre `<span class="... material-symbols-rounded">` y nombres como `help`, `arrow_back`, `close`, `visibility`, `edit` y `person_off`.
- Está prohibido usar caracteres sueltos `?`, `←`, `×` ni emojis como iconografía.
- Los enlaces con apariencia de botón deben conservar `text-decoration: none` en estado normal, `hover` y `focus`.
- En las tablas, la columna `Acciones` alinea a la derecha una pila `inline-flex` vertical con `gap: 4px`: fila superior para acciones específicas (Documentos `folder_open`, Fotos `photo_camera`, QR/Identificación `qr_code_2`, Resguardo/Préstamo `swap_horiz`, en ese orden cuando apliquen); fila inferior CRUD en orden Ver `visibility`, Editar `edit`, Eliminar `delete`.
- Toda página dedicada `Ayuda<Modulo>.html` debe contener únicamente un botón/enlace de retorno `arrow_back` con texto "Volver a ..." y no debe tener botón `help` propio.
- Centralizar los Excel de datos muestra, plantillas de importación y Modo Test en `plantillas/`.
- Al cambiar archivos Excel, rutas, reglas de módulos, temas o iconografía, actualizar obligatoriamente `assets/history.js` (CHANGELOG, `histSeed()` y Reglas de Uso).
- **Diccionario de Datos obligatorio y agrupado por módulo:** Toda página o módulo CRUD/operativo (`Equipos`, `Herramientas`, `Repuestos`, `Proveedores`, `Usuarios`, `Contratos`, `Órdenes`, `Preventivo`, etc.) debe incluir obligatoriamente una pestaña `Diccionario de Datos` con chips de agrupación por categorías y conteos, y una tabla estándar de 7 columnas: `Campo | Tipo | Obligatorio | Clave | Descripción | Valores / regla | Fase`.
- **Paridad 1:1 y menú lateral por categorías:** Los formularios de Alta (`+ Nuevo`) y Edición (`Editar`) deben compartir exactamente los mismos campos del Diccionario de Datos y mostrar un menú lateral izquierdo con las mismas categorías/bloques del registro; Editar nunca debe listar todos los registros del inventario. `Ver Detalle` debe abrir un drawer lateral derecho sin menú lateral izquierdo y presentar las secciones verticalmente. Excel y CSV deben coincidir 1:1 con el diccionario.
- **Ancho único para Modales Crear y Editar (`.modal-form`):** Todo modal de Alta (`+ Nuevo`) y Edición (`Editar`) debe usar el mismo ancho completo estándar (`max-width: 1024px`) con `.form-layout` y `<nav class="form-groups">` a la izquierda. Está prohibido encoger el modal al editar.
- **Drawer `Ver Detalle`:** Toda acción `Ver` abre un drawer lateral derecho (`.drawer-overlay` / `.drawer`) con secciones agrupadas verticalmente en un solo flujo de lectura y sin menú lateral izquierdo, idéntico al patrón de `Equipos`, `Repuestos` y `Herramientas`.
- **Modo Desarrollador dentro del Diccionario:** Cada pestaña `Diccionario de Datos` debe incluir un bloque técnico visible únicamente con cuenta/modo `Desarrollador`, oculto para Hospital, UGEM y Auditoría. Debe contener la Bitácora local del módulo, la lógica técnica y relaciones con otros módulos, y las notas de cambio a futuro.
- **Carpeta única de ayuda:** Todas las páginas `Ayuda<Modulo>.html` se centralizan en `ayuda/`. Las rutas deben actualizarse en `assets/rutas.js` y las referencias relativas deben apuntar a `assets/`.
