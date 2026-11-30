# Contrato API – ms-modulo4 (puerto 3004 · gateway `/api/m4`)

> Se congela al minuto 15. Cambios posteriores: avisar en el chat y a Axl.

## Entidad: (nombre real)
| Campo | Tipo | Requerido | Notas |
|---|---|---|---|
| id | int | auto | |
| codigo | string | sí | único |
| nombre | string | sí | |
| activo | boolean | auto | baja lógica |

## Endpoints Registros
| Método | Ruta | Body | Respuesta |
|---|---|---|---|
| GET | /registros?q=&activo= | — | Registro[] |
| GET | /registros/:id | — | Registro |
| POST | /registros | CreateDto | Registro |
| PATCH | /registros/:id | UpdateDto | Registro |
| PATCH | /registros/:id/baja | — | Registro |
| GET | /registros/stats | — | Stats |
| GET | /health | — | { status } |

## Endpoints Auditoría / Trazabilidad Inmutable (MVP 4 - 100%)
| Método | Ruta | Body | Respuesta |
|---|---|---|---|
| GET | /auditoria?entidad=&accion= | — | Auditoria[] |
| GET | /auditoria/:id | — | Auditoria (con hash de integridad) |
| POST | /auditoria | CreateAuditoriaDto | Auditoria (calcula SHA-256) |
| GET | /auditoria/reporte/resumen | — | ResumenRegulatorio |

## Regla de negocio

## Ejemplo JSON
```json
{ "codigo": "REG-001", "nombre": "Ejemplo", "categoria": "General", "monto": 5000, "fecha": "2025-01-15" }
```
