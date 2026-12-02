# Notificaciones a clientes (LL-1 / LL-4) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Módulo `src/notification/` que genera avisos de WhatsApp/SMS para clientes (al instante y por un job diario), los guarda con su texto armado y expone una API para listarlos y marcarlos como enviados.

**Architecture:** Nuevo módulo con el patrón del repo (routes → validations → controllers → use_cases → repositories → db). Los avisos de evento se crean en los use cases de préstamo/cuota **después** de que el repositorio terminó bien (enfoque B); un use case compartido nunca lanza error. El job diario usa `cron` dentro del proceso y la misma lógica que el endpoint manual.

**Tech Stack:** Node.js, Express 4 (CommonJS), Sequelize 6 + PostgreSQL, sequelize-cli (migraciones/seeders), Joi, `cron` 4, Jest 29 + Supertest 7.

**Estado (2026-12-02):** tareas 1-8 implementadas y revisadas, revisión final de la rama aplicada; 79 suites / 288 tests en verde. Revisado por Jose en VS Code; en revisión (PR).

**Spec:** `docs/plans/2026-12-01-notificaciones-design.md` (aprobado). Leerlo antes de cada tarea.

## Global Constraints

- CommonJS (`require`/`module.exports`), un archivo por acción en `snake_case`, `index.js` reexportando en cada carpeta (ver CLAUDE.md del repo).
- Use cases: `<accion>_use_case.js` exporta `<accion>UseCaseExecute`; repositorios `<accion>_repository.js` exportan `<accion>Repository`; controllers `<accion>.js` exportan `<accion>Controller`.
- Controllers con `const [err, data] = await getPromise(...)`; nada de try/catch suelto en controllers.
- Logs con `logger` de `src/utils/core/winston.js`, nunca `console.log` en código nuevo.
- JSON de respuesta en camelCase (modelos con `underscored: true`).
- Tests en `tests/notification/{controllers,use_cases,repositories,routes,core}/` y, para los use cases tocados, en `tests/loan/use_cases/` y `tests/quota/use_cases/`. Sin BD: `jest.mock` con factory de la capa de abajo y de `src/utils/core/winston`. Rutas montadas en una app Express mínima (patrón `tests/user/routes/user_routes.test.js` y `tests/customer/routes/customer_routes.test.js`, que además mockea `action_user_middleware`).
- **No ejecutar** `npm run sync`, `npm run migrate` ni `npm run seed` contra la BD. **No hacer commit** (Jose revisa en VS Code antes). Los pasos "Commit" de la plantilla se reemplazan por "dejar cambios sin commitear".
- "Hoy" siempre en `America/Lima` (UTC-5 fijo, sin horario de verano).
- Tope de vencidas: `NOTIFICATION_OVERDUE_MAX_DAYS = 30`.
- WhatsApp: negrita con un asterisco. SMS: sin tildes ni emojis.
- `{paymentPhone}` / `{paymentHolder}` vienen de `process.env.NOTIFICATION_PAYMENT_PHONE` / `NOTIFICATION_PAYMENT_HOLDER`; nunca valores reales en el repo. No leer `.env`.
- Comando de tests: `npx jest <ruta>` (o `npm test` para todo).

## Review Focus

1. **Cliente sin teléfono** → el aviso se crea igual con `phone: null` (la app muestra la alerta). Test en Task 4.
2. **Repositorio de negocio devuelve `undefined`** (`createLoanRepository` atrapa errores) → no se crea aviso y el use case devuelve lo mismo que antes. Test en Task 5.
3. **El job corre dos veces el mismo día** → la segunda corrida no crea filas nuevas (todo `updated`/`skipped`). Test en Task 6.
4. **Cuota con 31+ días de atraso** → no se crea ni actualiza aviso. Test en Task 6.
5. **Plantilla con placeholder sin valor** (p. ej. `{paymentPhone}` sin variable de entorno) → se reemplaza por cadena vacía, nunca queda `{paymentPhone}` ni `undefined` en el texto. Test en Task 1.

---

### Task 1: Constantes y utilidades de texto/fecha

**Files:**
- Modify: `src/utils/core/default_values.js` (agregar constantes y exportarlas)
- Create: `src/notification/core/notification_text.js`
- Test: `tests/notification/core/notification_text.test.js`

**Interfaces:**
- Produces (en `default_values.js`):
  - `notificationTypeCodes = Object.freeze({ LOAN_CREATED, LOAN_RENEWED, QUOTA_PAID, QUOTA_DUE_TOMORROW, QUOTA_DUE_TODAY, QUOTA_OVERDUE })` (valor = mismo string que la clave)
  - `idNotificationStates = Object.freeze({ PENDING: 1, SENT: 2 })`
  - `notificationChannels = Object.freeze({ WHATSAPP: 'WHATSAPP', SMS: 'SMS' })`
  - `NOTIFICATION_OVERDUE_MAX_DAYS = 30`
  - En `defaultActions`: `NOTIFICATION_GET_ALL: 'NOTIFICATION.get'`, `NOTIFICATION_UPDATE: 'NOTIFICATION.update'`, `NOTIFICATION_GENERATE: 'NOTIFICATION.generate'`
- Produces (en `notification_text.js`, todas puras):
  - `renderTemplate(template: string, values: object) => string`
  - `formatAmount(n: number) => string` → `'150.00'`
  - `formatDate(dateOnly: 'YYYY-MM-DD' | Date) => string` → `'05/12/2026'`
  - `buildSchedule(quotas: Array<{ dateToPay, amount }>) => string`
  - `buildDuration({ numberOfInstallments, paymentFrequencyName }) => string`
  - `todayInLima(now?: Date) => 'YYYY-MM-DD'`
  - `addDaysToDateOnly(dateOnly: string, days: number) => 'YYYY-MM-DD'`
  - `diffInDays(fromDateOnly: string, toDateOnly: string) => number` (to − from)

- [x] **Step 1: Write the failing tests**

```js
const t = require('../../../src/notification/core/notification_text')

test('renderTemplate reemplaza placeholders y deja vacío lo que falta', () => {
    expect(t.renderTemplate('Hola {name}, Plin {paymentPhone}.', { name: 'Ana' }))
        .toBe('Hola Ana, Plin .')
    expect(t.renderTemplate('{a}{a}', { a: 'x' })).toBe('xx')
    expect(t.renderTemplate('S/ {n}', { n: 0 })).toBe('S/ 0')
})
test('formatAmount usa 2 decimales', () => {
    expect(t.formatAmount(150)).toBe('150.00')
    expect(t.formatAmount(37.5)).toBe('37.50')
})
test('formatDate da dd/mm/aaaa sin corrimiento de zona horaria', () => {
    expect(t.formatDate('2026-12-05')).toBe('05/12/2026')
})
test('buildSchedule: montos iguales => sin monto por línea', () => {
    expect(t.buildSchedule([
        { dateToPay: '2026-12-05', amount: 50 },
        { dateToPay: '2026-12-12', amount: 50 },
    ])).toBe('🔹 Cuota 1: 05/12/2026\n🔹 Cuota 2: 12/12/2026')
})
test('buildSchedule: montos distintos => agrega monto', () => {
    expect(t.buildSchedule([
        { dateToPay: '2026-12-05', amount: 50 },
        { dateToPay: '2026-12-12', amount: 60 },
    ])).toBe('🔹 Cuota 1: 05/12/2026 – S/ 50.00\n🔹 Cuota 2: 12/12/2026 – S/ 60.00')
})
test('buildDuration', () => {
    expect(t.buildDuration({ numberOfInstallments: 4, paymentFrequencyName: 'Semanal' }))
        .toBe('4 cuotas con pagos semanales')
})
test('todayInLima usa America/Lima', () => {
    // 2026-12-02 03:00 UTC = 2026-12-01 22:00 en Lima
    expect(t.todayInLima(new Date('2026-12-02T03:00:00Z'))).toBe('2026-12-01')
})
test('addDaysToDateOnly y diffInDays', () => {
    expect(t.addDaysToDateOnly('2026-12-31', 1)).toBe('2027-01-01')
    expect(t.diffInDays('2026-11-01', '2026-12-01')).toBe(30)
})
```

- [x] **Step 2: Run** `npx jest tests/notification/core` → FAIL (módulo no existe).
- [x] **Step 3: Implement** constantes y `notification_text.js`. `todayInLima` con `new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(now)`. Fechas DATEONLY se operan como UTC (`new Date(d + 'T00:00:00Z')`) para evitar corrimientos. `buildDuration` mapea el nombre de frecuencia a su plural en minúscula: Diaria→diarios, Semanal→semanales, Quincenal→quincenales, Mensual→mensuales, Especial→especiales (desconocido → nombre en minúscula). `renderTemplate` con `/\{(\w+)\}/g`; `null`/`undefined` → `''`.
- [x] **Step 4: Run** `npx jest tests/notification/core` → PASS.
- [x] **Step 5:** Dejar cambios sin commitear.

---

### Task 2: Migraciones, modelos y seeders (LL-4)

**Files:**
- Create: `src/utils/db/migrations/20261202000018-create-notification-types.js`
- Create: `src/utils/db/migrations/20261202000019-create-notifications.js`
- Create: `src/notification/db/notification_type_model.js`, `src/notification/db/notification_model.js`
- Modify: `src/utils/db/index.js` (registrar `NotificationType` y `Notification`)
- Create: `src/utils/db/seeders/20261202000002-seed-notification-types.js`
- Create: `src/utils/db/seeders/20261202000003-seed-notification-actions.js`
- Modify: `README.md` (documentar `NOTIFICATION_PAYMENT_PHONE` y `NOTIFICATION_PAYMENT_HOLDER`, sin valores)
- Test: `tests/notification/db/notification_models.test.js`

**Interfaces:**
- Produces: `models.NotificationType` (atributos camelCase `code, name, templateWhatsapp, templateSms`), `models.Notification` (`idNotificationType, idCustomer, idLoan, idQuota, messageWhatsapp, messageSms, phone, referenceDate, idStateNotification, channel, sentAt`). Asociaciones: `Notification.belongsTo(NotificationType|Customer|Loan|Quota)`; `NotificationType.hasMany(Notification)`.
- Columnas exactas, tipos y nulabilidad: sección 6 del spec. `paranoid: true`, `underscored: true`, `tableName` `notification_types` / `notifications`. Sin hooks `setLog`.
- Migración de `notifications`: FKs con `onUpdate: 'CASCADE', onDelete: 'RESTRICT'` (como `customer_addresses`), más índice único parcial:
  `queryInterface.addIndex('notifications', ['id_quota', 'id_notification_type'], { unique: true, name: 'notifications_quota_type_unique', where: { id_quota: { [Sequelize.Op.ne]: null }, deleted_at: null } })`
  e índices simples en `id_state_notification` y `reference_date`.
- Seeder de tipos: ids fijos 1..6 en el orden de `notificationTypeCodes`. `LOAN_CREATED` usa exactamente las dos plantillas del spec (sección "Plantillas y placeholders"). Las otras cinco: redactarlas en el mismo estilo (saludo con `{name}`, marca *Financiera Punto Norte*, datos de pago `{paymentPhone}`/`{paymentHolder}` en WhatsApp, SMS ≤ 160 sin tildes/emojis). Placeholders por tipo: `LOAN_RENEWED` {name, amount, duration, percentage, quotaAmount, schedule, installments, firstDate}; `QUOTA_PAID` {name, amount, date}; `QUOTA_DUE_TOMORROW`/`QUOTA_DUE_TODAY` {name, amount, date}; `QUOTA_OVERDUE` {name, amount, date, days}. Siempre disponibles: paymentPhone, paymentHolder.
- Seeder de acciones: inserta en `actions` los 3 nombres `NOTIFICATION.*` si no existen, y en `type_user_actions` los vincula a todos los `type_users` existentes (leer `sync_models.js` `syncTypeUserCustomer` para columnas). `down` borra solo esas filas.

- [x] **Step 1: Write the failing test** — requiere `src/utils/db` (no conecta: `startConnection` no se llama) y verifica:

```js
const { models } = require('../../../src/utils/db')
test('modelos registrados con sus atributos', () => {
    expect(Object.keys(models.Notification.rawAttributes)).toEqual(expect.arrayContaining([
        'idNotificationType', 'idCustomer', 'idLoan', 'idQuota', 'messageWhatsapp',
        'messageSms', 'phone', 'referenceDate', 'idStateNotification', 'channel', 'sentAt']))
    expect(models.Notification.rawAttributes.idLoan.allowNull).toBe(true)
    expect(models.Notification.rawAttributes.idQuota.allowNull).toBe(true)
    expect(models.Notification.options.paranoid).toBe(true)
    expect(Object.keys(models.NotificationType.rawAttributes))
        .toEqual(expect.arrayContaining(['code', 'name', 'templateWhatsapp', 'templateSms']))
    expect(models.Notification.associations.Customer).toBeDefined()
    expect(models.Notification.associations.NotificationType).toBeDefined()
})
test('seeder de tipos cubre los 6 códigos y LOAN_CREATED usa {schedule}', () => {
    const { notificationTypeCodes } = require('../../../src/utils/core/default_values')
    const { types } = require('../../../src/utils/db/seeders/20261202000002-seed-notification-types')
    expect(types.map(x => x.code).sort()).toEqual(Object.values(notificationTypeCodes).sort())
    const loan = types.find(x => x.code === 'LOAN_CREATED')
    expect(loan.template_whatsapp).toContain('{schedule}')
    expect(loan.template_whatsapp).not.toContain('**')
    types.forEach(x => expect(x.template_sms).not.toMatch(/[áéíóúñÁÉÍÓÚÑ]|\p{Extended_Pictographic}/u))
})
```

(El seeder exporta además `types` para el test: `module.exports = { up, down, types }`.)

- [x] **Step 2: Run** `npx jest tests/notification/db` → FAIL.
- [x] **Step 3: Implement** migraciones, modelos, registro, seeders y README.
- [x] **Step 4: Run** `npx jest tests/notification/db` y `node --check` de las migraciones → PASS.
- [x] **Step 5:** Dejar sin commitear. **No correr** migraciones ni seeders.

---

### Task 3: Repositorios del módulo

**Files:**
- Create en `src/notification/repositories/`: `get_notification_type_by_code_repository.js`, `create_notification_repository.js`, `update_notification_repository.js`, `get_quota_notification_repository.js`, `get_notifications_repository.js`, `get_notification_repository.js`, `mark_notification_sent_repository.js`, `get_loan_for_notification_repository.js`, `get_quota_for_notification_repository.js`, `get_pending_quotas_for_notification_repository.js`, `index.js`
- Test: `tests/notification/repositories/<nombre>.test.js` (uno por archivo; mock de `src/notification/db/*_model` y de los modelos de loan/quota/customer con factory)

**Interfaces (Produces, todas async):**
- `getNotificationTypeByCodeRepository({ code }) => NotificationType | null`
- `createNotificationRepository({ idNotificationType, idCustomer, idLoan, idQuota, messageWhatsapp, messageSms, phone, referenceDate }) => Notification` (siempre `idStateNotification: PENDING`)
- `updateNotificationRepository({ id, values }) => Notification` (findByPk + update; `values` es un objeto parcial)
- `getQuotaNotificationRepository({ idQuota, idNotificationType }) => Notification | null`
- `getNotificationsRepository({ idStateNotification, code, idCustomer, dateFrom, dateTo }) => Notification[]` — filtros opcionales; `code` filtra por el `NotificationType` incluido; `dateFrom/dateTo` sobre `referenceDate` (`Op.gte`/`Op.lte`); include `NotificationType` (`code`, `name`) y `Customer` (`name`, `lastName`); orden `[['referenceDate','DESC'], ['id','DESC']]`.
- `getNotificationRepository({ id }) => Notification | null` (mismos includes)
- `markNotificationSentRepository({ id, channel, sentAt }) => Notification | null` — set `idStateNotification: SENT`, `channel`, `sentAt`; `null` si no existe.
- `getLoanForNotificationRepository({ idLoan }) => Loan | null` con include `Customer` (`name`, `lastName`, `phone`), `PaymentFrequency` (`name`) y `Quota` (orden `dateToPay ASC`).
- `getQuotaForNotificationRepository({ idQuota }) => Quota | null` con include `Loan` → `Customer`.
- `getPendingQuotasForNotificationRepository({ fromDate, toDate }) => Quota[]` — `idStateQuota: idQuotaStates.PENDING`, `dateToPay` entre `fromDate` y `toDate` inclusive; include `Loan` (`where: { idStateLoan: idLoanStates.PENDING }`, `required: true`) → `Customer` (`required: true`). Paranoid excluye borrados por defecto.

- [x] **Step 1:** Tests que verifican los argumentos pasados al modelo mockeado (where/include/order) y lo devuelto. Ejemplo clave:

```js
test('getPendingQuotasForNotificationRepository filtra pendientes en rango y préstamos pendientes', async () => {
    Quota.findAll.mockResolvedValue([])
    await getPendingQuotasForNotificationRepository({ fromDate: '2026-11-01', toDate: '2026-12-02' })
    const arg = Quota.findAll.mock.calls[0][0]
    expect(arg.where.idStateQuota).toBe(1)
    expect(arg.where.dateToPay).toEqual({ [Op.between]: ['2026-11-01', '2026-12-02'] })
    expect(arg.include[0].where).toEqual({ idStateLoan: 1 })
    expect(arg.include[0].required).toBe(true)
})
test('markNotificationSentRepository devuelve null si no existe', async () => {
    Notification.findByPk.mockResolvedValue(null)
    expect(await markNotificationSentRepository({ id: 9, channel: 'SMS', sentAt: new Date() })).toBeNull()
})
```

- [x] **Step 2: Run** `npx jest tests/notification/repositories` → FAIL.
- [x] **Step 3: Implement** cada repositorio + `index.js`.
- [x] **Step 4: Run** → PASS.
- [x] **Step 5:** Sin commit.

---

### Task 4: Use case de aviso por evento

**Files:**
- Create: `src/notification/use_cases/create_event_notification_use_case.js`, `src/notification/use_cases/index.js`
- Test: `tests/notification/use_cases/create_event_notification_use_case.test.js`

**Interfaces:**
- Consumes: Task 1 (`renderTemplate`, `formatAmount`, `formatDate`, `buildSchedule`, `buildDuration`, `todayInLima`, constantes), Task 3 (`getNotificationTypeByCodeRepository`, `getLoanForNotificationRepository`, `getQuotaForNotificationRepository`, `createNotificationRepository`).
- Produces: `createEventNotificationUseCaseExecute({ code, idLoan, idQuota }) => Promise<Notification | null>` — **nunca rechaza**: cualquier error → `logger.error(...)` y `null`.
  - `LOAN_CREATED` / `LOAN_RENEWED`: requiere `idLoan`; valores: `name` (nombre del cliente), `amount`, `percentage`, `installments` (= nº de cuotas), `quotaAmount` (monto de la 1ª cuota), `firstDate`, `schedule`, `duration`; guarda `idLoan`, `idQuota: null`.
  - `QUOTA_PAID`: requiere `idQuota`; valores `name`, `amount` (de la cuota), `date` (`dateToPay`); guarda `idQuota` e `idLoan: null`.
  - Siempre: `paymentPhone`/`paymentHolder` desde env, `phone` = `customer.phone` (puede ser `null`), `referenceDate = todayInLima()`, `idCustomer`.

- [x] **Step 1: Tests** (mock de `src/notification/repositories` y winston):
  - `LOAN_CREATED` arma `messageWhatsapp` con el nombre del cliente y el calendario, y `messageSms` con `installments` y `quotaAmount`; llama a `createNotificationRepository` con `idLoan` y `idQuota: null`.
  - Cliente con `phone: null` → se crea con `phone: null` (Review Focus 1).
  - `QUOTA_PAID` → `idQuota` presente, `idLoan: null`.
  - Si `getNotificationTypeByCodeRepository` rechaza → resuelve `null` y llama `logger.error`.
  - Si el préstamo no existe (`null`) → resuelve `null` sin crear.
- [x] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS. **Step 5:** Sin commit.

---

### Task 5: Enganchar avisos en préstamo, renovación y pago de cuota

**Files:**
- Modify: `src/loan/use_cases/loan/create_loan_use_case.js`, `src/loan/use_cases/loan/create_special_loan_use_case.js`, `src/loan/use_cases/renewal/pay_and_renewal_use_case.js`, `src/loan/use_cases/renewal/pay_and_renewal_special_use_case.js`, `src/quota/use_cases/pay_quota_use_case.js`
- Test: `tests/loan/use_cases/{create_loan,create_special_loan,pay_and_renewal,pay_and_renewal_special}_use_case.test.js`, `tests/quota/use_cases/pay_quota_use_case.test.js`

**Interfaces:**
- Consumes: `createEventNotificationUseCaseExecute` (Task 4), importado desde `src/notification/use_cases`.
- Los use cases pasan a ser `async`, conservan **exactamente** los mismos parámetros y el mismo valor de retorno (no cambia ningún contrato HTTP).

| Use case | Resultado del repo | Aviso |
|---|---|---|
| create_loan sin `idLoanToRenew` | `loan` | `LOAN_CREATED`, `idLoan: loan.id` |
| create_loan con `idLoanToRenew` | `loan` | `LOAN_RENEWED`, `idLoan: loan.id` |
| create_special_loan | `loan` | `LOAN_CREATED` |
| pay_and_renewal / pay_and_renewal_special | `{ quota, loan }` | solo `LOAN_RENEWED`, `idLoan: result.loan.id` |
| pay_quota | `quota` | `QUOTA_PAID`, `idQuota: quota.id` |

- [x] **Step 1: Tests** (mock de `src/loan/repositories` o `src/quota/repositories` y de `src/notification/use_cases`), por cada fila: se llama al aviso con el código y id correctos y se devuelve el mismo resultado del repositorio. Además:
  - Repositorio devuelve `undefined` → no se llama al aviso y se devuelve `undefined` (Review Focus 2).
  - Repositorio rechaza → el use case rechaza con el mismo error y no se llama al aviso.
  - pay_and_renewal → **no** se llama con `QUOTA_PAID`.
- [x] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** `npx jest tests/loan tests/quota` → PASS. **Step 5:** Sin commit.

---

### Task 6: Generación diaria

**Files:**
- Create: `src/notification/use_cases/generate_daily_notifications_use_case.js` (y exportarlo en `index.js`)
- Test: `tests/notification/use_cases/generate_daily_notifications_use_case.test.js`

**Interfaces:**
- Consumes: Task 1, Task 3 (`getPendingQuotasForNotificationRepository`, `getNotificationTypeByCodeRepository`, `getQuotaNotificationRepository`, `createNotificationRepository`, `updateNotificationRepository`).
- Produces: `generateDailyNotificationsUseCaseExecute({ date }) => Promise<{ created: number, updated: number, skipped: number }>`; `date` opcional (`'YYYY-MM-DD'`), por defecto `todayInLima()`. Sí propaga errores de repositorio (lo llaman el controller y el job, que los manejan).

Lógica: pide cuotas con `fromDate = date − 30`, `toDate = date + 1`. Por cuota: `dateToPay = date+1` → `QUOTA_DUE_TOMORROW`; `= date` → `QUOTA_DUE_TODAY`; `< date` → `QUOTA_OVERDUE` con `days = diffInDays(dateToPay, date)` (si `days > NOTIFICATION_OVERDUE_MAX_DAYS`, `skipped`). Busca aviso existente por `(idQuota, idNotificationType)`:
- No existe → crear (`created`).
- Existe y es `QUOTA_OVERDUE` con `referenceDate !== date` → actualizar `messageWhatsapp`, `messageSms`, `referenceDate`, `phone` e `idStateNotification: PENDING` (conserva `channel`/`sentAt`) (`updated`).
- Cualquier otro caso (ya existe para hoy, o tomorrow/today ya creado) → `skipped`.
Al final `logger.info` con el resumen.

- [x] **Step 1: Tests** con `date: '2026-12-02'`:
  - Cuota que vence `2026-12-03` sin aviso → crea `QUOTA_DUE_TOMORROW`; `{ created: 1 }`.
  - Vence `2026-12-02` → `QUOTA_DUE_TODAY`.
  - Vencida `2026-11-29`, aviso existente enviado con `referenceDate '2026-12-01'` → actualiza con `idStateNotification: 1` y el SMS/WhatsApp contiene `3`; `{ updated: 1 }`.
  - Misma cuota con aviso ya `referenceDate '2026-12-02'` → `{ skipped: 1 }`, sin create/update (Review Focus 3).
  - Vencida `2026-11-01` (31 días) → `{ skipped: 1 }`, sin create/update (Review Focus 4).
  - Llama al repositorio con `fromDate '2026-11-02'`, `toDate '2026-12-03'`.
- [x] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS. **Step 5:** Sin commit.

---

### Task 7: API REST `/notification`

**Files:**
- Create: `src/notification/use_cases/{get_notifications,get_notification,mark_notification_sent}_use_case.js` (+ `index.js`)
- Create: `src/notification/controllers/{get_notifications,get_notification,mark_notification_sent,generate_daily_notifications}.js`, `index.js`
- Create: `src/notification/validations/notification_validation.js`
- Create: `src/notification/routes/notification_routes.js`, `src/notification/index.js` (`setModuleNotification(server)`)
- Modify: `src/app.js` (registrar `setModuleNotification(app)` después de `setModuleQuota`, antes de `setModuleError`)
- Test: `tests/notification/{use_cases,controllers}/*.test.js`, `tests/notification/routes/notification_routes.test.js`

**Interfaces:**
- Use cases: `getNotificationsUseCaseExecute(filters)`, `getNotificationUseCaseExecute({ id })`, `markNotificationSentUseCaseExecute({ id, channel })` (pone `sentAt: new Date()`).
- Rutas (todas con `actionUser`):
  - `GET /` → `NOTIFICATION_GET_ALL`; query validada: `idStateNotification` (1|2), `code` (valores de `notificationTypeCodes`), `idCustomer` (`joiId`), `dateFrom`/`dateTo` (`Joi.date().iso()`), todas opcionales.
  - `GET /id/:id` → `NOTIFICATION_GET_ALL`; 404 si no existe (lo da `getPromise` con `null`).
  - `PUT /sent` → `NOTIFICATION_UPDATE`; body `{ id: joiId.required(), channel: valid('WHATSAPP','SMS').required() }`; 404 si no existe.
  - `POST /generate-daily` → `NOTIFICATION_GENERATE`; body `{ date: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/) }` opcional; responde 200 con `{ created, updated, skipped }`.
- Leer `src/utils/validations/validation.js` para ver cómo `validateSquema` maneja `req.query` vs `req.body` y seguir el mismo mecanismo; si solo valida body, crear la validación de query con el mismo patrón y dejar el valor en `req.value`.

- [x] **Step 1: Tests de rutas** (Supertest, mock de `src/notification/repositories`, de `action_user_middleware` y de winston): 200 en listado con filtros pasados al repo; 400 con `channel: 'EMAIL'`; 400 con `idStateNotification: 3`; 404 en `PUT /sent` con id inexistente; 200 en `PUT /sent` llamando al repo con `channel` y un `sentAt` Date; 200 en `POST /generate-daily` con el resumen. Tests de use cases y controllers en el estilo de `tests/user/`.
- [x] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** `npx jest tests/notification` → PASS. **Step 5:** Sin commit.

---

### Task 8: Job diario con cron

**Files:**
- Create: `src/notification/core/notification_job.js`
- Modify: `src/notification/index.js` (arrancar el job salvo `process.env.NODE_ENV === 'test'`)
- Test: `tests/notification/core/notification_job.test.js`

**Interfaces:**
- Produces: `startNotificationJob() => CronJob` y `runDailyNotifications() => Promise<void>` (llama a `generateDailyNotificationsUseCaseExecute({})`; si falla, `logger.error`, nunca lanza).
- Cron: `CronJob.from({ cronTime: '0 7 * * *', onTick: runDailyNotifications, start: true, timeZone: 'America/Lima' })`.

- [x] **Step 1: Tests** (mock de `cron` y de `src/notification/use_cases`): `startNotificationJob` crea el job con `'0 7 * * *'` y `'America/Lima'`; `runDailyNotifications` no rechaza si el use case rechaza y llama `logger.error`.
- [x] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS. **Step 5:** Sin commit.

---

### Task 9: Verificación final

- [x] **Step 1:** `npm test` → todos los tests pasan (los existentes también).
- [x] **Step 2:** `node --check` sobre todos los archivos nuevos de `src/notification`, migraciones y seeders.
- [x] **Step 3:** Ejecutar la skill `pre-review` del repo sobre el diff y corregir lo que reporte.
- [x] **Step 4:** Actualizar el estado en el spec y en este plan. Dejar todo sin commitear para que Jose lo revise en VS Code; indicarle que corra él `npm run migrate` y solo los dos seeders nuevos (`npm run seed` ejecuta todos, incluido `payment_providers` ya aplicado), p. ej. `node --env-file=.env node_modules/sequelize-cli/lib/sequelize db:seed --seed 20261202000002-seed-notification-types.js` y lo mismo para `...000003-seed-notification-actions.js`.
