jest.mock('../../../src/notification/repositories', () => ({
    getNotificationTypeByCodeRepository: jest.fn(),
    getLoanForNotificationRepository: jest.fn(),
    getQuotaForNotificationRepository: jest.fn(),
    createNotificationRepository: jest.fn(),
    getPendingQuotasForNotificationRepository: jest.fn(),
    getQuotaNotificationRepository: jest.fn(),
    updateNotificationRepository: jest.fn(),
}))
jest.mock('../../../src/utils/core/winston', () => ({
    logger: { error: jest.fn(), info: jest.fn(), warn: jest.fn() },
}))

const repositories = require('../../../src/notification/repositories')
const { types } = require('../../../src/utils/db/seeders/20261202000002-seed-notification-types')
const createEvent = require('../../../src/notification/use_cases/create_event_notification_use_case')
const generateDaily = require('../../../src/notification/use_cases/generate_daily_notifications_use_case')

const PAYMENT = ['paymentPhone', 'paymentHolder']
const LOAN_KEYS = ['name', 'amount', 'percentage', 'installments', 'quotaAmount', 'firstDate', 'schedule', 'duration', ...PAYMENT]

// Claves que suministra el use case que arma cada tipo.
const SUPPLIED_KEYS = {
    LOAN_CREATED: LOAN_KEYS,
    LOAN_RENEWED: LOAN_KEYS,
    QUOTA_PAID: ['name', 'amount', 'date', ...PAYMENT],
    QUOTA_DUE_TOMORROW: ['name', 'amount', 'date', 'days', ...PAYMENT],
    QUOTA_DUE_TODAY: ['name', 'amount', 'date', 'days', ...PAYMENT],
    QUOTA_OVERDUE: ['name', 'amount', 'date', 'days', ...PAYMENT],
}

const placeholdersOf = (template) => [...template.matchAll(/\{(\w+)\}/g)].map((m) => m[1])
const toType = (t) => ({ id: t.id, code: t.code, templateWhatsapp: t.template_whatsapp, templateSms: t.template_sms })
const typeByCode = Object.fromEntries(types.map((t) => [t.code, toType(t)]))

describe('plantillas sembradas de notification_types', () => {
    test('el mapa de claves cubre todos los tipos sembrados', () => {
        expect(Object.keys(SUPPLIED_KEYS).sort()).toEqual(types.map((t) => t.code).sort())
    })

    test.each(types.map((t) => [t.code, t]))('%s no usa placeholders que su use case no suministra', (code, t) => {
        const allowed = SUPPLIED_KEYS[code]
        for (const template of [t.template_whatsapp, t.template_sms]) {
            for (const key of placeholdersOf(template)) expect(allowed).toContain(key)
        }
    })

    test('el SMS no lleva emojis ni tildes', () => {
        for (const t of types) expect(t.template_sms).toMatch(/^[\x20-\x7E]+$/)
    })
})

describe('mensajes renderizados con las plantillas reales', () => {
    beforeEach(() => {
        process.env.NOTIFICATION_PAYMENT_PHONE = '999111222'
        process.env.NOTIFICATION_PAYMENT_HOLDER = 'Titular Prueba'
        repositories.createNotificationRepository.mockImplementation(async (data) => ({ id: 1, ...data }))
        repositories.getQuotaNotificationRepository.mockResolvedValue(null)
        repositories.getNotificationTypeByCodeRepository.mockImplementation(async ({ code }) => typeByCode[code])
    })
    afterEach(() => jest.clearAllMocks())

    const expectFullyRendered = (data) => {
        expect(data.messageWhatsapp).not.toContain('{')
        expect(data.messageSms).not.toContain('{')
        expect(data.messageSms.length).toBeLessThanOrEqual(160)
    }

    test.each(['LOAN_CREATED', 'LOAN_RENEWED'])('%s', async (code) => {
        repositories.getLoanForNotificationRepository.mockResolvedValue({
            id: 3,
            idCustomer: 11,
            amount: 1000,
            percentage: 20,
            numberOfInstallments: 1,
            Customer: { name: 'Ana', phone: '987654321' },
            PaymentFrequency: { name: 'Mensual' },
            Quota: [{ amount: 1200, dateToPay: '2026-12-10' }],
        })
        await createEvent({ code, idLoan: 3 })
        const data = repositories.createNotificationRepository.mock.calls[0][0]
        expectFullyRendered(data)
        expect(data.messageWhatsapp).toContain('1 cuota con pagos mensuales')
    })

    test('QUOTA_PAID', async () => {
        repositories.getQuotaForNotificationRepository.mockResolvedValue({
            id: 5, amount: 100, dateToPay: '2026-12-10', createdAt: '2026-12-05T15:00:00Z', Loan: { idCustomer: 11, Customer: { name: 'Ana', phone: '987654321' } },
        })
        await createEvent({ code: 'QUOTA_PAID', idQuota: 5 })
        expectFullyRendered(repositories.createNotificationRepository.mock.calls[0][0])
    })

    test.each([
        ['QUOTA_DUE_TOMORROW', '2026-12-03', 1],
        ['QUOTA_DUE_TODAY', '2026-12-02', 1],
        ['QUOTA_OVERDUE', '2026-12-01', 1],
        ['QUOTA_OVERDUE', '2026-11-02', 1],
    ])('%s (%s)', async (code, dateToPay) => {
        repositories.getPendingQuotasForNotificationRepository.mockResolvedValue([{
            id: 50, amount: 100, dateToPay, idLoan: 9,
            Loan: { id: 9, idCustomer: 11, Customer: { name: 'Ana', phone: '987654321' } },
        }])
        await generateDaily({ date: '2026-12-02' })
        const data = repositories.createNotificationRepository.mock.calls[0][0]
        expect(data.idNotificationType).toBe(typeByCode[code].id)
        expectFullyRendered(data)
    })

    test('QUOTA_OVERDUE con 1 dia no dice "1 dias"', async () => {
        repositories.getPendingQuotasForNotificationRepository.mockResolvedValue([{
            id: 50, amount: 100, dateToPay: '2026-12-01', idLoan: 9,
            Loan: { id: 9, idCustomer: 11, Customer: { name: 'Ana', phone: '987654321' } },
        }])
        await generateDaily({ date: '2026-12-02' })
        const data = repositories.createNotificationRepository.mock.calls[0][0]
        expect(data.messageWhatsapp).not.toMatch(/\b1 d[ií]as/)
        expect(data.messageSms).not.toMatch(/\b1 dias/)
        expect(data.messageWhatsapp).toContain('Días de atraso: 1')
        expect(data.messageSms).toContain('Dias de atraso: 1')
    })
})
