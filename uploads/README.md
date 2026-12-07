# uploads/ · Convención de almacenamiento

Cada entidad vive en su propia carpeta y conserva un archivo `.meta.json` con
los metadatos del registro. Las rutas guardadas en la aplicación son siempre
**relativas** a la raíz del proyecto.

## Prefijos obligatorios (no reutilizables)

| Carpeta | Prefijo | Ejemplo |
|---|---|---|
| `EQUIPOS/` | `E` | `E0001_Ventilador_Mecanico` |
| `REPUESTOS/` | `R` | `R0001_Sensor_SpO2` |
| `HERRAMIENTAS/` | `H` | `H0001_Multimetro_Fluke_87V` |
| `PROVEEDORES/` | `P` | `P0001_Proveedor_Ejemplo` |
| `CONTRATOS/` | `C` | `C0001_Contrato_Mantenimiento_Ejemplo` |
| `USUARIOS/` | `U` | `U0001_Usuario_Ejemplo` |
| `OT/` | `OT` | `OT0001_Orden_Trabajo_Ejemplo` |
| `REPORTES/` | `REP_AAAAMMDD_Tipo` | `REP_20261206_Inventario.pdf` |

## Reglas

- El prefijo se asigna una sola vez y no se reutiliza aunque se elimine el registro.
- El nombre de carpeta se sanea: sin acentos, sin espacios, sin caracteres especiales.
- Los documentos de un equipo van en `DOC/`; sus certificados en `CALIBRACION/`.
- Cada entidad incluye un `.meta.json` con código, ruta relativa y listado de archivos.
- Los reportes exportados usan el patrón `REP_YYYYMMDD_Tipo.pdf`.
