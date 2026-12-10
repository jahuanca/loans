jest.mock('../../../src/notification/repositories', () => ({
    getNotificationTypeByCodeRepository: jest.fn(),
    getLoanForNotificationRepository: jest.fn(),
    getQuotaForNotificationRepository: jest.fn(),
    createNotificationRepository: jest.fn(),
}))
jest.mock('../../../src/utils/core/winston', () => ({
    logger: { error: jest.fn(), info: jest.fn(), warn: jest.fn() },
}))

const {
    getNotificationTypeByCodeRepository,
    getLoanForNotificationRepository,
    getQuotaForNotificationRepository,
    createNotificationRepository,
} = require('../../../src/notification/repositories')
const { logger } = require('../../../src/utils/core/winston')
const execute = require('../../../src/notification/use_cases/create_event_notification_use_case')

const type = {
    id: 7,
    code: 'LOAN_CREATED',
    templateWhatsapp: 'Hola {name}, {duration} {percentage}% S/{amount}\n{schedule}\nQuota {quotaAmount} Plin {paymentPhone} {paymentHolder}',
    templateSms: 'Hola {name}: {installments} cuotas de S/{quotaAmount}, 1ra el {firstDate}. Plin {paymentPhone}.',
}

const buildLoan = (phone = '987654321') => ({
    id: 3,
    idCustomer: 11,
    amount: 1000,
    percentage: 20,
    numberOfInstallments: 2,
    Customer: { name: 'Ana', lastName: 'Perez', phone },
    PaymentFrequency: { name: 'Semanal' },
    Quota: [
        { amount: 600, dateToPay: '2026-12-10' },
        { amount: 600, dateToPay: '2026-12-17' },
    ],
})

describe('Create event notification use case', () => {
    beforeEach(() => {
        process.env.NOTIFICATION_PAYMENT_PHONE = '999111222'
        process.env.NOTIFICATION_PAYMENT_HOLDER = 'Juan Titular'
        createNotificationRepository.mockImplementation(async (data) => ({ id: 1, ...data }))
    })
    afterEach(() => jest.clearAllMocks())

    test('LOAN_CREATED arma mensajes y crea con idLoan e idQuota null', async () => {
        getNotificationTypeByCodeRepository.mockResolvedValue(type)
        getLoanForNotificationRepository.mockResolvedValue(buildLoan())

        const result = await execute({ code: 'LOAN_CREATED', idLoan: 3 })

        expect(getNotificationTypeByCodeRepository).toHaveBeenCalledWith({ code: 'LOAN_CREATED' })
        expect(getLoanForNotificationRepository).toHaveBeenCalledWith({ idLoan: 3 })
        const args = createNotificationRepository.mock.calls[0][0]
        expect(args.idNotificationType).toBe(7)
        expect(args.idCustomer).toBe(11)
        expect(args.idLoan).toBe(3)
        expect(args.idQuota).toBeNull()
        expect(args.phone).toBe('987654321')
        expect(args.referenceDate).toMatch(/^\d{4}-\d{2}-\d{2}$/)
        expect(args.messageWhatsapp).toContain('Hola Ana')
        expect(args.messageWhatsapp).toContain('🔹 Cuota 1: 10/12/2026')
        expect(args.messageWhatsapp).toContain('🔹 Cuota 2: 17/12/2026')
        expect(args.messageWhatsapp).toContain('2 cuotas con pagos semanales')
        expect(args.messageWhatsapp).toContain('999111222')
        expect(args.messageWhatsapp).toContain('Juan Titular')
        expect(args.messageSms).toBe('Hola Ana: 2 cuotas de S/600.00, 1ra el 10/12/2026. Plin 999111222.')
        expect(result).toMatchObject({ id: 1 })
    })

    test('Cliente sin telefono se crea con phone null', async () => {
        getNotificationTypeByCodeRepository.mockResolvedValue(type)
        getLoanForNotificationRepository.mockResolvedValue(buildLoan(null))

        await execute({ code: 'LOAN_RENEWED', idLoan: 3 })

        expect(createNotificationRepository.mock.calls[0][0].phone).toBeNull()
    })

    test('QUOTA_PAID usa idQuota e idLoan null', async () => {
        getNotificationTypeByCodeRepository.mockResolvedValue({
            id: 9, code: 'QUOTA_PAID', templateWhatsapp: 'Gracias {name}, S/{amount} del {date}', templateSms: 'Pago {amount} {date}',
        })
        getQuotaForNotificationRepository.mockResolvedValue({
            id: 5, amount: 300, dateToPay: '2026-12-05', createdAt: '2026-12-02T05:00:00Z',
            Loan: { id: 3, idCustomer: 11, Customer: { name: 'Ana', phone: '987654321' } },
        })

        await execute({ code: 'QUOTA_PAID', idQuota: 5 })

        const args = createNotificationRepository.mock.calls[0][0]
        expect(args.idQuota).toBe(5)
        expect(args.idLoan).toBeNull()
        expect(args.idCustomer).toBe(11)
        expect(args.messageWhatsapp).toBe('Gracias Ana, S/300.00 del 05/12/2026')
        expect(args.messageSms).toBe('Pago 300.00 05/12/2026')
    })

    test('Si el repositorio de tipo rechaza resuelve null y loguea', async () => {
        getNotificationTypeByCodeRepository.mockRejectedValue(new Error('boom'))

        await expect(execute({ code: 'LOAN_CREATED', idLoan: 3 })).resolves.toBeNull()
        expect(logger.error).toHaveBeenCalled()
        expect(createNotificationRepository).not.toHaveBeenCalled()
    })

    test('Si el prestamo no existe resuelve null sin crear', async () => {
        getNotificationTypeByCodeRepository.mockResolvedValue(type)
        getLoanForNotificationRepository.mockResolvedValue(null)

        await expect(execute({ code: 'LOAN_CREATED', idLoan: 99 })).resolves.toBeNull()
        expect(createNotificationRepository).not.toHaveBeenCalled()
    })

    test('Si el tipo no existe resuelve null sin crear', async () => {
        getNotificationTypeByCodeRepository.mockResolvedValue(null)

        await expect(execute({ code: 'LOAN_CREATED', idLoan: 3 })).resolves.toBeNull()
        expect(createNotificationRepository).not.toHaveBeenCalled()
    })
    test('Si createNotificationRepository rechaza resuelve null y loguea', async () => {
        getNotificationTypeByCodeRepository.mockResolvedValue(type)
        getLoanForNotificationRepository.mockResolvedValue(buildLoan())
        createNotificationRepository.mockRejectedValue(new Error('db down'))

        await expect(execute({ code: 'LOAN_CREATED', idLoan: 3 })).resolves.toBeNull()
        expect(logger.error).toHaveBeenCalled()
    })

    test('Si el error es null no rechaza y loguea', async () => {
        getNotificationTypeByCodeRepository.mockRejectedValue(null)

        await expect(execute({ code: 'LOAN_CREATED', idLoan: 3 })).resolves.toBeNull()
        expect(logger.error).toHaveBeenCalled()
    })

    test('QUOTA_PAID con cuota inexistente resuelve null sin crear', async () => {
        getNotificationTypeByCodeRepository.mockResolvedValue({ id: 9, code: 'QUOTA_PAID', templateWhatsapp: 'x', templateSms: 'y' })
        getQuotaForNotificationRepository.mockResolvedValue(null)

        await expect(execute({ code: 'QUOTA_PAID', idQuota: 99 })).resolves.toBeNull()
        expect(createNotificationRepository).not.toHaveBeenCalled()
    })

    test('QUOTA_PAID de una cuota creada antes del 02/12 (hora Lima) no crea aviso', async () => {
        getNotificationTypeByCodeRepository.mockResolvedValue({ id: 9, code: 'QUOTA_PAID', templateWhatsapp: 'x', templateSms: 'y' })
        getQuotaForNotificationRepository.mockResolvedValue({
            id: 5, amount: 300, dateToPay: '2026-12-05', createdAt: '2026-12-02T04:59:59Z',
            Loan: { id: 3, idCustomer: 11, Customer: { name: 'Ana', phone: '987654321' } },
        })

        await expect(execute({ code: 'QUOTA_PAID', idQuota: 5 })).resolves.toBeNull()
        expect(createNotificationRepository).not.toHaveBeenCalled()
    })
})
