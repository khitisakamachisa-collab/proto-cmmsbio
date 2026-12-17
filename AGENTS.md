# Reglas obligatorias del prototipo CMMS-BioAI

- Mantener la arquitectura estática: páginas HTML en la raíz y lógica modular en `assets/*.js`.
- Usar persistencia local con `localStorage`; no introducir dependencias de servidor.
- Alinear cambios funcionales y normativos con la RM 0129/2026 y sus anexos.
- Mantener los cinco temas definidos en `assets/shell.css`: claro, intermedio-claro, central, intermedio-oscuro y oscuro.
- Toda iconografía debe usar Google Material Symbols Rounded. Solo está permitida ligadura entre `<span class="... material-symbols-rounded">` y nombres como `help`, `arrow_back`, `close`, `visibility`, `edit` y `person_off`.
- Está prohibido usar caracteres sueltos `?`, `←`, `×` ni emojis como iconografía.
- Los enlaces con apariencia de botón deben conservar `text-decoration: none` en estado normal, `hover` y `focus`.
- Toda página dedicada `Ayuda<Modulo>.html` debe contener únicamente un botón/enlace de retorno `arrow_back` con texto "Volver a ..." y no debe tener botón `help` propio.
- Centralizar los Excel de datos muestra, plantillas de importación y Modo Test en `plantillas/`.
- Al cambiar archivos Excel, rutas, reglas de módulos, temas o iconografía, actualizar obligatoriamente `assets/history.js` (CHANGELOG, `histSeed()` y Reglas de Uso).
