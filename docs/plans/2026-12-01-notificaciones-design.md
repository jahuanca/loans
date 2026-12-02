# Diseño: servicios de notificaciones a clientes (LL-1 / LL-4)

- **Jira:** HU LL-1 "[EXPRESS] Crear servicios para notificaciones", subtarea LL-4 "Crear tablas para la gestión de notificaciones", épica LL-3 "Módulo de notificar a cliente".
- **Fuera de alcance:** LL-2 (pantallas Flutter). Este diseño solo cubre `loans_node`.
- **Estado:** aprobado por Jose (2026-12-02). Implementado, en revisión (PR de la rama `feature/LL-1-notificaciones`).

## 1. Intención y el porqué

El prestamista necesita avisar a sus clientes por WhatsApp o SMS de sus renovaciones, pagos registrados y fechas de pago/vencimiento. El backend **genera y guarda** cada notificación con su texto final; la app Flutter (LL-2) la lista, abre WhatsApp/SMS con el texto y luego la marca como enviada. **El backend no envía mensajes** ni integra proveedores (Twilio, etc.).

## 2. Objetivos

1. Tablas, migraciones, modelos y seed del catálogo de tipos (LL-4).
2. Crear notificaciones **al instante** cuando:
   - se crea un préstamo nuevo → `LOAN_CREATED`
   - se renueva un préstamo → `LOAN_RENEWED` (mensaje propio, p. ej. "Tu préstamo fue renovado por S/ X")
   - se paga una cuota → `QUOTA_PAID`
3. Crear notificaciones **diariamente** (job cron) para cuotas pendientes:
   - vence mañana → `QUOTA_DUE_TOMORROW`
   - vence hoy → `QUOTA_DUE_TODAY`
   - vencida → `QUOTA_OVERDUE` ("tu cuota venció hace X días"): **un solo aviso por cuota**, que el job actualiza cada día (días, mensaje, fecha) hasta un **tope de 30 días** de atraso.
4. API REST para listar, ver, marcar como enviada (y reenviar) y ejecutar el job a mano.

## 3. No-objetivos

- Enviar mensajes desde el backend.
- Contador de envíos (decisión de Jose: no aporta).
- Campo `hasPhone` u otra lógica de teléfono en backend: el teléfono se guarda tal cual (puede ser `null`) y la app muestra la alerta.
- Pantallas Flutter (LL-2).

## 4. Anti-objetivos (sería un fracaso aunque "funcione")

- Que falle la creación de un préstamo, un pago o una renovación por culpa de la notificación.
- Que el job duplique notificaciones si corre dos veces el mismo día.
- Que al renovar el cliente reciba además "cuota registrada" por la cuota que se paga dentro de la renovación.

## 5. Enfoques considerados

| Enfoque | Qué es | Trade-off |
|---|---|---|
| A. Dentro de la transacción | El repositorio de préstamo/cuota crea la notificación con la misma `t` | Atómico, pero un error en la notificación tumba el préstamo |
| **B. En el use case, tras el commit (elegido)** | El use case llama al repositorio de negocio y, si fue bien, crea la notificación; si esta falla, se loguea con winston y se devuelve el resultado normal | Nunca bloquea el negocio; fácil de testear con el patrón de mocks; puede quedar un préstamo sin aviso si falla el insert (aceptado y logueado) |
| C. Hooks de Sequelize | `afterCreate` Loan / `afterUpdate` Quota | Lógica escondida; el hook de Quota se dispara en cualquier update. Descartado |

**Jose eligió B.** Para el job diario: librería `cron` (ya instalada) dentro del proceso del servidor + endpoint manual.

## 6. Modelo de datos (LL-4)

Nuevo módulo `src/notification/` siguiendo el patrón de `customer/`.

### `notification_types` (catálogo, modelo `NotificationType`)

| Columna | Tipo | Notas |
|---|---|---|
| id | INTEGER PK | |
| code | STRING(40) único | `LOAN_CREATED`, `LOAN_RENEWED`, `QUOTA_PAID`, `QUOTA_DUE_TOMORROW`, `QUOTA_DUE_TODAY`, `QUOTA_OVERDUE` |
| name | STRING(100) | |
| template_whatsapp | TEXT | Versión larga para WhatsApp (puede superar los 1000 caracteres). Placeholders `{name}`, `{amount}`, `{date}`, `{days}` … |
| template_sms | TEXT | Versión corta para SMS. Meta: que el mensaje ya armado quede en ≤ 160 caracteres sin tildes (o ≤ 70 con tildes/ñ). No se valida en BD; es una guía para redactar la plantilla. |
| timestamps + paranoid | | |

Se llena con un **seeder** (`src/utils/db/seeders/`), como `payment_providers`. Los códigos también se exponen como `Object.freeze` en `default_values.js` (`notificationTypeCodes`).

### Plantillas y placeholders

- Sintaxis `{placeholder}`. Un placeholder sin valor se deja vacío (no se muestra `{x}` al cliente).
- WhatsApp: negrita con **un** asterisco (`*texto*`), emojis permitidos.
- SMS: sin tildes ni emojis, meta ≤ 160 caracteres armado.
- Placeholders disponibles: `{name}` (nombre del cliente), `{amount}` (monto del préstamo), `{percentage}`, `{duration}` (p. ej. "1 mes con pagos semanales", derivado de la frecuencia y nº de cuotas), `{installments}` (nº de cuotas), `{quotaAmount}`, `{firstDate}`, `{date}` (vencimiento de la cuota), `{days}` (días de atraso), `{schedule}` (calendario armado por el backend: una línea `🔹 Cuota N: dd/mm/aaaa` por cuota; si los montos difieren, se añade ` – S/ X` a cada línea), `{paymentPhone}` y `{paymentHolder}`.
- `{paymentPhone}` y `{paymentHolder}` salen de variables de entorno (`NOTIFICATION_PAYMENT_PHONE`, `NOTIFICATION_PAYMENT_HOLDER`) para no subir datos personales al repo. Se documentan en el README sin valores reales.
- Montos con 2 decimales (`S/ 150.00`); fechas `dd/mm/aaaa`.

**`LOAN_CREATED` WhatsApp** (base: plantilla de Jose, 2026-12-02):

```
¡Hola, {name}! 😊

Te saluda *Financiera Punto Norte*.

Te compartimos el calendario de pagos correspondiente a tu préstamo de *{duration}, con una tasa acordada del {percentage}%*.

📅 *CALENDARIO DE PAGOS*

💰 *Monto por cuota:* S/ {quotaAmount}

{schedule}

💳 *DATOS PARA REALIZAR TUS PAGOS*

- *Plin:* {paymentPhone}
- *Titular:* {paymentHolder}
- *Referencia:* Tesorero – Punto Norte

⚠️ *¡RECUERDA! LA PUNTUALIDAD TIENE BENEFICIOS*

Cumplir con tus pagos en las fechas establecidas te permite mantener un buen historial como cliente y acceder a los beneficios que ofrece Punto Norte. Los retrasos podrían ocasionar la pérdida de determinados beneficios y afectar tu acceso a futuras oportunidades de crédito, según las condiciones acordadas.

📩 Después de realizar cada pago, envíanos tu comprobante por este medio para registrar tu abono y mantener actualizado tu estado de cuenta.

*¡Gracias por confiar en Punto Norte!* 🤝
Trabajamos para crecer juntos.
```

**`LOAN_CREATED` SMS:** `Hola {name}, Punto Norte: tu prestamo fue registrado. {installments} cuotas de S/{quotaAmount}, 1ra el {firstDate}. Paga por Plin {paymentPhone}.`

Las otras cinco plantillas las redacta Claude en el mismo estilo (marca Punto Norte, datos de pago) y Jose las revisa en el seeder.

### `notifications` (modelo `Notification`)

| Columna | Tipo | Notas |
|---|---|---|
| id | INTEGER PK | |
| id_notification_type | FK notification_types | obligatorio |
| id_customer | FK customers | obligatorio |
| id_loan | FK loans, **nullable** | solo en `LOAN_CREATED` / `LOAN_RENEWED` |
| id_quota | FK quotas, **nullable** | solo en tipos de cuota |
| message_whatsapp | TEXT | texto final armado desde `template_whatsapp` |
| message_sms | TEXT | texto final armado desde `template_sms` |
| phone | STRING(9), nullable | copia del teléfono del cliente al crear |
| reference_date | DATEONLY | día al que corresponde el aviso (fecha de creación en eventos; fecha de la corrida en el job) |
| id_state_notification | INTEGER | `PENDING = 1`, `SENT = 2` (`idNotificationStates` en `default_values.js`) |
| channel | STRING(20), nullable | `WHATSAPP` o `SMS`, el del último envío |
| sent_at | DATE, nullable | fecha del último envío |
| timestamps + paranoid | | |

**Sin duplicados:** cada cuota tiene como máximo un aviso por tipo (vence mañana, vence hoy, vencida y pagada ocurren una sola vez por cuota). Índice único parcial sobre `(id_quota, id_notification_type)` donde `id_quota IS NOT NULL AND deleted_at IS NULL`. El job busca el aviso existente antes de crear, así que correrlo dos veces el mismo día no duplica ni falla.

Sin hooks de auditoría `setLog` en `Notification` (es un registro derivado; decisión del builder si se quiere añadir).

## 7. Generación al instante (enfoque B)

Use case compartido `createEventNotificationUseCaseExecute({ code, idCustomer, idLoan, idQuota, data })`: busca las plantillas y el cliente, arma ambos mensajes (WhatsApp y SMS), crea la fila. Envuelto en `getPromise`; si falla, `logger.error` y no propaga.

Puntos de enganche (en los **use cases**, después de que el repositorio devolvió OK):

| Use case | Notificación |
|---|---|
| `create_loan_use_case` sin `idLoanToRenew` | `LOAN_CREATED` |
| `create_loan_use_case` con `idLoanToRenew` | `LOAN_RENEWED` |
| `create_special_loan_use_case` | `LOAN_CREATED` |
| `pay_and_renewal_use_case` / `pay_and_renewal_special_use_case` | solo `LOAN_RENEWED` (no `QUOTA_PAID`) |
| `pay_quota_use_case` | `QUOTA_PAID` |

Ojo: `createLoanRepository` atrapa el error y devuelve `undefined` (bug existente, no se corrige aquí). Si el repositorio devuelve vacío, no se crea notificación.

## 8. Job diario

- `src/notification/core/notification_job.js` con `CronJob('0 7 * * *', ..., 'America/Lima')`, arrancado desde `setModuleNotification` salvo en `NODE_ENV=test`.
- Lógica en `generateDailyNotificationsUseCaseExecute({ date })` (fecha inyectable para tests). Con `date = hoy` en Lima:
  - Cuotas `idStateQuota = PENDING` con `dateToPay = date + 1` → `QUOTA_DUE_TOMORROW`.
  - `dateToPay = date` → `QUOTA_DUE_TODAY`.
  - `dateToPay < date` y atraso ≤ `NOTIFICATION_OVERDUE_MAX_DAYS` (30, en `default_values.js`) → `QUOTA_OVERDUE`, `{days} = date - dateToPay`.
    - Si no existe aviso para esa cuota: se crea.
    - Si existe y está **pendiente**: se actualizan `message_whatsapp`, `message_sms`, `reference_date` y los días.
    - Si existe y ya fue **enviado** (decisión de Claude, confirmar con Jose): se actualiza igual y vuelve a `PENDING`, para que al día siguiente se pueda recordar "hace X+1 días". `channel` y `sent_at` se conservan como historial del último envío.
    - Con más de 30 días de atraso no se toca (queda el último aviso como estaba).
  - Solo cuotas `PENDING` de préstamos con `idStateLoan = PENDING`, y préstamos y clientes no borrados.
  - "Hoy" se calcula explícitamente en `America/Lima`, sin depender del reloj del servidor. Lo mismo para `reference_date` de los avisos al instante.
- Devuelve un resumen `{ created, updated, skipped }` y lo loguea.

## 9. API REST (`/notification`, con `checkTokenController`)

| Método y ruta | Descripción |
|---|---|
| `GET /` | Lista. Query opcional: `idStateNotification`, `code`, `idCustomer`, `dateFrom`, `dateTo`. Incluye tipo y cliente (`name`, `lastName`). Orden `reference_date DESC`. |
| `GET /id/:id` | Una notificación |
| `PUT /sent` | Body `{ id, channel }` (`WHATSAPP`/`SMS`). Marca `SENT`, guarda `channel` y `sent_at`. Llamarlo otra vez = reenvío (actualiza `channel` y `sent_at`). |
| `POST /generate-daily` | Ejecuta el job a mano. Body opcional `{ date }`. |

- Validaciones Joi en `validations/notification_validation.js`.
- Permisos: nuevas acciones `NOTIFICATION.get`, `NOTIFICATION.update`, `NOTIFICATION.generate` en `defaultActions` aplicadas con `actionUser`. (Si eso exige seed de acciones para que el usuario actual pueda probar, el builder lo resuelve igual que con `LOAN.*`.)
- JSON en camelCase, como el resto.

## 10. Restricciones

- Express 4 CommonJS, Sequelize 6, Postgres; un archivo por acción, `index.js` reexportando.
- Migraciones con `sequelize-cli` en `src/utils/db/migrations/` con prefijo de fecha correlativo; modelos registrados en `src/utils/db/index.js`.
- Tests Jest + Supertest en `tests/notification/` siguiendo `tests/user/` (sin BD, mocks por capa). TDD.
- No ejecutar `npm run sync` ni migraciones contra la BD sin confirmación de Jose.
- Sin commit ni PR hasta que Jose lo pida.

## 11. Decisiones tomadas por Claude (revisar)

- Notificaciones globales, sin filtrar por usuario (igual que el listado de préstamos hoy).
- `{amount}` de la renovación = monto del préstamo nuevo.
- Pagar la última cuota genera el mismo `QUOTA_PAID`; no hay mensaje de "préstamo terminado".
- `phone` se guarda con 9 dígitos; la app agrega el `+51`.
- Avisos de préstamo (sin cuota) no tienen protección contra doble clic; se acepta.
- Vencida ya enviada vuelve a pendiente al actualizarse (ver sección 8).
- Los datos del aviso (cliente, monto) se leen en el use case de notificación, sin cambiar lo que devuelven los repositorios ni las rutas existentes.

## 12. Lo que queda al builder

- Texto exacto de cada plantilla (en español, con nombre del cliente y monto). Jose tiene una plantilla larga de WhatsApp (~1200 caracteres) que compartirá; la de SMS debe ser corta.
- Formato de montos y fechas en el mensaje.
- Si el listado pagina o no (el resto de módulos no pagina).
- Nombres exactos de archivos siguiendo la convención.
