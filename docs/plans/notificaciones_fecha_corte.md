# Notificaciones solo desde el 02/12/2026

**Estado:** implementado, pendiente de revisión de Jose (sin commit).

## Objetivo
Generar notificaciones solo para cuotas/préstamos creados desde el 02/12/2026 en adelante; lo anterior no se notifica.

## Decisiones
- Fecha de corte en `default_values.js`: `NOTIFICATION_START_DATE = '2026-12-02T00:00:00-05:00'` (inicio del día en Lima, igual que `todayInLima`).
- Se compara con `createdAt` de la **cuota** (las cuotas se crean junto con su préstamo o renovación).
- Job diario (`QUOTA_DUE_TOMORROW`, `QUOTA_DUE_TODAY`, `QUOTA_OVERDUE`): filtro `createdAt >= corte` en `get_pending_quotas_for_notification_repository`.
- Evento `QUOTA_PAID`: se omite (devuelve `null`, log `info`) si la cuota se creó antes del corte o no tiene `createdAt`.
- `LOAN_CREATED` / `LOAN_RENEWED`: sin cambio, siempre son préstamos recién creados.
- Avisos ya guardados antes del cambio no se borran.

## Archivos
- `src/utils/core/default_values.js`
- `src/notification/core/notification_text.js` (`isCreatedSinceNotificationStart`)
- `src/notification/repositories/get_pending_quotas_for_notification_repository.js`
- `src/notification/use_cases/create_event_notification_use_case.js`
- Tests en `tests/notification/` (core, repositories, use_cases, seeders).
