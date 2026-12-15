# CMMS BioAI · Prototipo de CMMS biomédico

Bosquejo de front-end para un CMMS de bioingeniería. Está hecho con HTML, CSS y JavaScript puro: no necesita instalación ni servidor. SheetJS viaja incluido para leer y escribir Excel.

## Cómo abrirlo

1. Abre `index.html` con doble clic (Chrome o Edge recomendados) para entrar por el panel general, o `Equipos.html` para ir directo al listado de equipos.
2. También puedes servirlo localmente:
   ```bash
   python -m http.server 8080
   ```
   y visitar `http://localhost:8080`.

## Qué incluye

- **Shell transversal de 14 módulos**: Inicio, Equipos, Repuestos, Herramientas, Proveedores, Contratos, Órdenes, Preventivo, Planificación, Predictivo, Reportes, Usuarios, Configuración y Bitácora. La Bitácora se separa al final del menú.
- **Menú retráctil y móvil**: en escritorio se contrae a iconos; en pantallas pequeñas se abre como panel deslizante con botón hamburguesa. El estado se guarda en este navegador.
- **Pestañas internas por página** y módulos aún no desarrollados con el aviso «Sección en construcción».
- **Ayuda contextual**: botón circular junto al título que abre un panel con Descripción, Propósito y Limitación de cada módulo.
- **6 temas visuales**: Claro, Off White, Midgray, Nordic, Oscuro y Ubuntu, seleccionables desde la barra lateral y persistentes.
- **Catálogo de equipos** con 9 registros de ejemplo.
- **CRUD completo**: crear, ver detalle, editar y eliminar, con validación de obligatorios y código interno único.
- **Formulario por categorías** con los 68 campos del esquema. En escritorio tiene navegación lateral fija; al pulsar una categoría el formulario se desplaza a esa sección. En pantallas medianas la navegación pasa a una barra horizontal.
- **Icono de la vista actual** antes del título de cada página.
- **Filtros** por texto, estado operativo, criticidad y categoría. La búsqueda también cubre EMDN, empresa, técnico responsable, DICOM y registro sanitario.
- **Identificación visual**:
  - Código EMDN (European Medical Device Nomenclature).
  - Miniatura del código QR, fotografía del equipo y etiqueta/matrícula del fabricante.
  - Si falta una imagen se muestra un marcador; si existe, se abre en una pestaña nueva.
- **Estado y ciclo de vida**: vida útil, fecha **EOS** (fin de soporte del fabricante), límites de soporte y aviso de *soporte vigente* o *fuera de soporte*.
- **Comercial y técnico**: empresa proveedora, contacto principal, técnico responsable por defecto y datos **DICOM** (AE Title, IP y puerto) cuando aplica.
- **Documentos por equipo**:
  - Icono de adjuntos en cada fila del catálogo, con contador.
  - Carga de manuales, certificados, fichas técnicas, registros sanitarios, fotografías u otros archivos.
  - Apertura en pestaña nueva, descarga y eliminación.
  - Los archivos se guardan como *data URL* en `localStorage` (hasta 1,2 MB por archivo) y se listan también en el detalle del equipo.
  - La carpeta `documentos/` contiene documentos HTML de demostración.
- **Repuestos**: inventario, movimientos de stock, alertas de reposición, vencimientos y diccionario de 23 campos.
- **Gestión de Herramientas**: pestañas Inventario, Requerimientos Normativos e Indicador de Cumplimiento. El inventario conserva herramientas, calibraciones, vida útil y documentos; los requerimientos del Anexo 1 cuentan con modo automático/manual y exportación XLSX. Los tipos de equipos médicos se simulan; los registros se conservan en `localStorage`.
- **Diccionario de datos** con los 68 campos agrupados en las 10 categorías del Excel, con tipo, obligatoriedad, clave, descripción, regla y fase (MVP / Extendido).
- **Bitácora**:
  - *Actividad*: registro automático de creación, edición, eliminación, importación, exportación, restablecimiento, documentos y notas.
  - *Registro de cambios*: changelog del prototipo, ahora en **v0.5.1**.
  - *Próximos pasos*: pendientes, ideas, decisiones y cambios mayores.
  - *Guía de estilo*: tipografía Inter, escala de tamaños, colores, iconos Material Symbols, espaciados, radios, componentes y estructura del shell.
- **Excel de ida y vuelta**:
  - **Exportar Excel** descarga un libro con las hojas *Equipos*, *Diccionario*, *Resumen*, *Bitácora* y *Notas*.
  - **Importar** acepta `.xlsx`, `.xls` o `.csv`; reconoce columnas por nombre técnico o por etiqueta en español. Actualiza por ID o código interno y agrega los códigos nuevos, sin borrar equipos.
  - `Equipos.xlsx` es una copia externa de los 9 equipos para editarla o analizarla fuera de la página.
  - `plantillas/` reúne los libros de referencia para importar equipos y repuestos.
- **Persistencia local**: equipos, repuestos, movimientos, historial, notas, documentos, tema y estado del menú se guardan en `localStorage`. El botón *Restablecer datos* vuelve a los datos de ejemplo.

## Estructura

| Archivo | Contenido |
|---|---|
| `Equipos.html` | Equipos: inventario, clasificación EMDN y diccionario. |
| `Repuestos.html` | Repuestos: inventario, movimientos de stock y diccionario. |
| `index.html`, `Proveedores.html`, `Contratos.html`, `Ordenes.html`, `Preventivo.html`, `Planificacion.html`, `Predictivo.html`, `Reportes.html`, `Usuarios.html` | Páginas del shell con pestañas y aviso de sección en construcción. |
| `Herramientas.html` | Inventario de herramientas, requerimientos UGEM e indicador de cumplimiento. |
| `Configuracion.html` | Configuración general, rutas, backups y Unidad de Gestión de Equipos Médicos. |
| `Bitacora.html` | Actividad, registro de cambios, próximos pasos y guía visual. |
| `assets/shell.css` | Temas, menú de 14 módulos, ayuda contextual, pestañas y diseño móvil. |
| `assets/shell.js` | Registro de páginas, textos de ayuda, menú, temas, pestañas y drawers. |
| `assets/styles.css` | Diseño visual: paleta base, tipografía, tablas, formulario, documentos, historial, guía y responsive. |
| `assets/data.js` | Categorías, etiquetas, opciones y los 68 campos extraídos de la pestaña **Equipo** del Excel. |
| `assets/seed.js` | 9 equipos de ejemplo basados en el esquema y el dashboard. |
| `assets/ugem-equipamiento.js` | Cálculo normativo/manual de equipamiento UGEM y exportación XLSX de las secciones 3 y 4. |
| `assets/herramientas.js` | Inventario local de herramientas, calibraciones, documentos, filtros y comparación con requerimientos UGEM. |
| `assets/rutas.js` | Convención única de rutas relativas bajo `uploads/` y metadatos `.meta.json` simulados. |
| `assets/docs.js` | Documentos adjuntos por equipo, carga, visualización, descarga y eliminación. |
| `assets/app.js` | Estado, persistencia, tabla, filtros, estadísticas, diccionario e iconos de Equipos. |
| `assets/form.js` | Formulario de alta/edición, navegación por categorías, detalle, medios y eliminación. |
| `assets/history.js` | Bitácora automática, notas, versiones y guía de estilo. |
| `assets/bitacora.js` | Utilidades mínimas para que la Bitácora funcione como página autónoma. |
| `assets/export.js` | Exportación a Excel e importación desde Excel/CSV. |
| `assets/repuestos/` | Modelo, datos de ejemplo, CRUD, stock y exportación de repuestos. |
| `assets/img/` | Imágenes de demostración para QR, fotografía y matrícula. |
| `documentos/` | Documentos HTML de ejemplo para probar la gestión documental. |
| `uploads/` | Carpetas por entidad con `.meta.json` y subcarpetas `DOC/` y `CALIBRACION/`. |
| `plantillas/` | Libros Excel de referencia para importar equipos y repuestos. |
| `assets/vendor/xlsx.full.min.js` | SheetJS local para generar y leer libros de Excel. |
| `Equipos.xlsx` | Datos de ejemplo en Excel, separados de la página. |
| `CMMS_Biomedico.xlsx` | Archivo fuente original; su pestaña **Equipo** es el diccionario. |

## Cómo trabajar con el Excel

- **Actualizar un equipo**: conserva su *ID de equipo* o su *Código interno* y cambia las demás celdas. Al importar se actualiza ese registro.
- **Crear un equipo**: agrega una fila, deja vacío *ID de equipo* y usa un *Código interno* nuevo.
- **No se eliminan equipos al importar**: si quieres borrar uno, hazlo desde la tabla del prototipo.
- Los campos obligatorios deben estar completos; las filas incompletas se omiten y el resumen de importación indica cuántas y por qué.
- Los booleanos se exportan como `Sí` / `No` y también se aceptan `true` / `false`, `1` / `0`.

## Documentos simulados

- Los documentos de ejemplo viven en `documentos/*.html` y se abren en una pestaña nueva.
- Los archivos que cargues desde la interfaz se guardan en `localStorage` como *data URL* junto con su ruta relativa coherente con `uploads/` (por ejemplo `uploads/EQUIPOS/E0001_Ventilador_Mecanico/DOC/manual.pdf`) y su `.meta.json` simulado.
- El límite por archivo se mantiene en **1,2 MB** en este prototipo *frontend-only* (pensado para PDFs simulados de una sola hoja y fotos/placas pequeñas) para no agotar la cuota de `localStorage`.
- **PENDIENTE (fase con backend real):** migrar el almacenamiento binario a **IndexedDB** / servidor documental para soportar archivos reales grandes, retirar el límite de 1,2 MB y habilitar la migración de la carpeta de almacenamiento.
- Para restablecer documentos y equipos, usa **Restablecer datos** en la barra lateral.

## Tipografía e iconos

- **Inter** (Google Fonts), variable de 400 a 700.
- **Material Symbols Rounded** (Google Fonts), eje óptico 24, peso 400 y relleno 1 en el ítem activo.
- Referencias: [Inter](https://fonts.google.com/specimen/Inter), [Material Symbols](https://fonts.google.com/icons), [Google Fonts](https://fonts.google.com/).
- Si no hay internet, el navegador usa la pila de respaldo y los iconos muestran su nombre en texto. La guía interna documenta tamaños y usos.

## Notas

- La pestaña **Equipo** del archivo `CMMS_Biomedico.xlsx` es un **diccionario de datos**, no una lista de equipos. Por eso el catálogo usa registros de ejemplo; puedes reemplazarlos por datos reales en `assets/seed.js`, en el Excel o desde tu backend.
- Los campos con `*` son obligatorios. El motivo no operativo se exige cuando el estado no es *Operativo*.
- Claves de almacenamiento: `cmms_biomedico_equipos_v1`, `cmms_biomedico_herramientas_v1`, `cmms_biomedico_ugem_v1` (incluye los requerimientos de equipamiento), `cmms_biomedico_repuestos_v1`, `cmms_biomedico_repuestos_movimientos_v1`, `cmms_biomedico_historial_v1`, `cmms_biomedico_notas_v1`, `cmms_biomedico_documentos_v1`, `cmms_biomedico_meta_v1`, `cmms_biomedico_rutas_seq_v1`, `cmms_biomedico_sidebar_v1` y `cmms_biomedico_theme_v1`.
- Los temas se definen como variables CSS en `assets/shell.css` (`html[data-theme="…"]`). Para añadir uno, agrega el bloque de variables y regístralo en `THEMES` de `assets/shell.js`.
- Las rutas de archivos en `uploads/` son relativas y usan prefijos obligatorios no reutilizables (`E`, `R`, `H`, `P`, `C`, `U`, `OT`, `REP_AAAAMMDD_Tipo`).
- Para cambiar la paleta, edita las variables en `:root` dentro de `assets/styles.css`.
- Para cambiar etiquetas u opciones, edita `LABELS` y `ENUMS` en `assets/data.js`.
- Este prototipo no tiene backend ni autenticación: es solo para revisar contenido, estructura y experiencia de uso antes de implementar el sistema real.
