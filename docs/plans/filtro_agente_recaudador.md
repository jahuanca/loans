# Plan: filtro por agente recaudador

**Estado:** en curso — subtareas 1 a 4 mergeadas, subtarea 5 (LL-17) en PR

HU completa (alcance, reglas, criterios): doc "HU: Filtrar cuotas y préstamos por agente recaudador" en el proyecto.

## Objetivo
Query param opcional `idAssignedRecoveryAgent` en `GET /utils/summary-of-dashboard`, `GET /utils/quotasOfDate`, `GET /utils/summary-of-calendar` y `GET /loan`. Filtra por `Loan.idCustomer → Customer.idAssignedRecoveryAgent`. Sin el parámetro, la respuesta es igual a la de PROD.

## Decisiones (Jose, 2026-12-07)
- `injection` y `cesaron` del dashboard también se filtran por agente.
- Cliente del préstamo = `Loan.idCustomer` (no `Loan.idUser`).
- Se usa el agente asignado hoy al cliente.
- Un solo id por consulta; `3,5` o un id repetido → 400.
- Validador de query nuevo que responde 400 (`validateSquema` no se toca).
- Restringir que un agente solo vea su cartera: fuera de esta HU.

## Subtareas
| # | Subtarea | Estado |
| --- | --- | --- |
| 1 | Validador de query compartido (`utils/validations/query_validation.js` + `recovery_agent_query_validation.js`) — LL-13 | mergeado |
| 2 | `GET /loan` (incluye saltar caché `LOANS_KEY` con el filtro) — LL-14 | mergeado |
| 3 | `GET /utils/quotasOfDate` — LL-15 | mergeado |
| 4 | `GET /utils/summary-of-calendar` — LL-16 | mergeado |
| 5 | `GET /utils/summary-of-dashboard` (6 métricas) — LL-17 | PR abierto |

## Cómo usar el validador (subtareas 2–5)
- En la ruta: `router.get('/x', recoveryAgentQueryValidation, controller)`.
- En el controller: leer los params de `req.valueQuery` (ya convertidos: `idAssignedRecoveryAgent` llega como número o `undefined`).
