jest.mock('../../../src/notification/repositories', () => ({
    getPendingQuotasForNotificationRepository: jest.fn(),
    getNotificationTypeByCodeRepository: jest.fn(),
    getQuotaNotificationRepository: jest.fn(),
    createNotificationRepository: jest.fn(),
    updateNotificationRepository: jest.fn(),
}))
jest.mock('../../../src/utils/core/winston', () => ({
    logger: { error: jest.fn(), info: jest.fn(), warn: jest.fn() },
}))

const {
    getPendingQuotasForNotificationRepository,
    getNotificationTypeByCodeRepository,
    getQuotaNotificationRepository,
    createNotificationRepository,
    updateNotificationRepository,
} = require('../../../src/notification/repositories')
const { logger } = require('../../../src/utils/core/winston')
const execute = require('../../../src/notification/use_cases/generate_daily_notifications_use_case')

const types = {
    QUOTA_DUE_TOMORROW: { id: 1, code: 'QUOTA_DUE_TOMORROW', templateWhatsapp: 'W-man {name} {amount} {date}', templateSms: 'S-man {name}' },
    QUOTA_DUE_TODAY: { id: 2, code: 'QUOTA_DUE_TODAY', templateWhatsapp: 'W-hoy {name} {amount} {date}', templateSms: 'S-hoy {name}' },
    QUOTA_OVERDUE: { id: 3, code: 'QUOTA_OVERDUE', templateWhatsapp: 'W-venc {name} {days} dias {date}', templateSms: 'S-venc {days} dias' },
}

const buildQuota = (dateToPay, phone = '987654321') => ({
    id: 50,
    amount: 100,
    dateToPay,
    idLoan: 9,
    Loan: { id: 9, idCustomer: 11, Customer: { name: 'Ana', lastName: 'Perez', phone } },
})

describe('generateDailyNotificationsUseCaseExecute', () => {
    beforeEach(() => {
        jest.clearAllMocks()
        getNotificationTypeByCodeRepository.mockImplementation(async ({ code }) => types[code])
        getQuotaNotificationRepository.mockResolvedValue(null)
        createNotificationRepository.mockResolvedValue({ id: 1 })
        updateNotificationRepository.mockResolvedValue([1])
    })

    it('pide las cuotas con el rango correcto', async () => {
        getPendingQuotasForNotificationRepository.mockResolvedValue([])
        const result = await execute({ date: '2026-12-02' })
        expect(getPendingQuotasForNotificationRepository).toHaveBeenCalledWith({ fromDate: '2026-11-02', toDate: '2026-12-03' })
        expect(result).toEqual({ created: 0, updated: 0, skipped: 0, failed: 0 })
    })

    it('crea QUOTA_DUE_TOMORROW para cuota que vence manana', async () => {
        getPendingQuotasForNotificationRepository.mockResolvedValue([buildQuota('2026-12-03')])
        const result = await execute({ date: '2026-12-02' })
        expect(result).toEqual({ created: 1, updated: 0, skipped: 0, failed: 0 })
        expect(getQuotaNotificationRepository).toHaveBeenCalledWith({ idQuota: 50, idNotificationType: 1 })
        expect(createNotificationRepository).toHaveBeenCalledWith({
            idNotificationType: 1,
            idCustomer: 11,
            idLoan: null,
            idQuota: 50,
            messageWhatsapp: 'W-man Ana 100.00 03/12/2026',
            messageSms: 'S-man Ana',
            phone: '987654321',
            referenceDate: '2026-12-02',
        })
        expect(logger.info).toHaveBeenCalled()
    })

    it('crea QUOTA_DUE_TODAY para cuota que vence hoy', async () => {
        getPendingQuotasForNotificationRepository.mockResolvedValue([buildQuota('2026-12-02', null)])
        const result = await execute({ date: '2026-12-02' })
        expect(result.created).toBe(1)
        expect(createNotificationRepository).toHaveBeenCalledWith(
            expect.objectContaining({ idNotificationType: 2, phone: null, referenceDate: '2026-12-02' }),
        )
    })

    it('usa la fecha de hoy en Lima por defecto', async () => {
        jest.useFakeTimers().setSystemTime(new Date('2026-12-03T02:00:00Z')) // 21:00 del 02/12 en Lima
        try {
            getPendingQuotasForNotificationRepository.mockResolvedValue([])
            await execute()
            expect(getPendingQuotasForNotificationRepository).toHaveBeenCalledWith({ fromDate: '2026-11-02', toDate: '2026-12-03' })
        } finally {
            jest.useRealTimers()
        }
    })

    it('limites de mes/anio: 2026-12-31', async () => {
        getPendingQuotasForNotificationRepository.mockResolvedValue([])
        await execute({ date: '2026-12-31' })
        expect(getPendingQuotasForNotificationRepository).toHaveBeenCalledWith({ fromDate: '2026-12-01', toDate: '2027-01-01' })
    })

    it('crea aviso para cuota vencida exactamente 30 dias', async () => {
        getPendingQuotasForNotificationRepository.mockResolvedValue([buildQuota('2026-11-02')])
        const result = await execute({ date: '2026-12-02' })
        expect(result).toEqual({ created: 1, updated: 0, skipped: 0, failed: 0 })
        expect(createNotificationRepository).toHaveBeenCalledWith(
            expect.objectContaining({ idNotificationType: 3, messageSms: 'S-venc 30 dias' }),
        )
    })

    it('actualiza aviso vencido pendiente de ayer', async () => {
        getPendingQuotasForNotificationRepository.mockResolvedValue([buildQuota('2026-11-29')])
        getQuotaNotificationRepository.mockResolvedValue({ id: 78, referenceDate: '2026-12-01', idStateNotification: 1 })
        const result = await execute({ date: '2026-12-02' })
        expect(result).toEqual({ created: 0, updated: 1, skipped: 0, failed: 0 })
        expect(updateNotificationRepository).toHaveBeenCalledWith(expect.objectContaining({ id: 78 }))
    })

    it('no sobrescribe un aviso con referenceDate mas nuevo (corrida manual con fecha pasada)', async () => {
        getPendingQuotasForNotificationRepository.mockResolvedValue([buildQuota('2026-11-29')])
        getQuotaNotificationRepository.mockResolvedValue({ id: 79, referenceDate: '2026-12-03', idStateNotification: 2 })
        const result = await execute({ date: '2026-12-02' })
        expect(result).toEqual({ created: 0, updated: 0, skipped: 1, failed: 0 })
        expect(updateNotificationRepository).not.toHaveBeenCalled()
    })

    it('advierte una vez por tipo faltante', async () => {
        getNotificationTypeByCodeRepository.mockImplementation(async ({ code }) => (code === 'QUOTA_DUE_TODAY' ? null : types[code]))
        getPendingQuotasForNotificationRepository.mockResolvedValue([buildQuota('2026-12-02'), buildQuota('2026-12-02')])
        const result = await execute({ date: '2026-12-02' })
        expect(result).toEqual({ created: 0, updated: 0, skipped: 2, failed: 0 })
        expect(logger.warn).toHaveBeenCalledTimes(1)
        expect(logger.warn.mock.calls[0][0]).toContain('QUOTA_DUE_TODAY')
    })

    it('actualiza vencida con aviso enviado de otro dia y la deja pendiente', async () => {
        getPendingQuotasForNotificationRepository.mockResolvedValue([buildQuota('2026-11-29')])
        getQuotaNotificationRepository.mockResolvedValue({ id: 77, referenceDate: '2026-12-01', idStateNotification: 2, channel: 'SMS' })
        const result = await execute({ date: '2026-12-02' })
        expect(result).toEqual({ created: 0, updated: 1, skipped: 0, failed: 0 })
        expect(createNotificationRepository).not.toHaveBeenCalled()
        expect(updateNotificationRepository).toHaveBeenCalledWith({
            id: 77,
            values: {
                messageWhatsapp: 'W-venc Ana 3 dias 29/11/2026',
                messageSms: 'S-venc 3 dias',
                referenceDate: '2026-12-02',
                phone: '987654321',
                idStateNotification: 1,
            },
        })
    })

    it('omite vencida con aviso ya generado hoy', async () => {
        getPendingQuotasForNotificationRepository.mockResolvedValue([buildQuota('2026-11-29')])
        getQuotaNotificationRepository.mockResolvedValue({ id: 77, referenceDate: '2026-12-02', idStateNotification: 1 })
        const result = await execute({ date: '2026-12-02' })
        expect(result).toEqual({ created: 0, updated: 0, skipped: 1, failed: 0 })
        expect(createNotificationRepository).not.toHaveBeenCalled()
        expect(updateNotificationRepository).not.toHaveBeenCalled()
    })

    it('omite tomorrow/today ya creado', async () => {
        getPendingQuotasForNotificationRepository.mockResolvedValue([buildQuota('2026-12-03')])
        getQuotaNotificationRepository.mockResolvedValue({ id: 5, referenceDate: '2026-12-01' })
        const result = await execute({ date: '2026-12-02' })
        expect(result).toEqual({ created: 0, updated: 0, skipped: 1, failed: 0 })
        expect(updateNotificationRepository).not.toHaveBeenCalled()
    })

    it('omite vencida con mas de 30 dias', async () => {
        getPendingQuotasForNotificationRepository.mockResolvedValue([buildQuota('2026-11-01')])
        const result = await execute({ date: '2026-12-02' })
        expect(result).toEqual({ created: 0, updated: 0, skipped: 1, failed: 0 })
        expect(createNotificationRepository).not.toHaveBeenCalled()
        expect(updateNotificationRepository).not.toHaveBeenCalled()
    })

    it('si falla una cuota registra el error y sigue con las demas', async () => {
        const first = buildQuota('2026-12-03')
        const second = { ...buildQuota('2026-12-03'), id: 51 }
        getPendingQuotasForNotificationRepository.mockResolvedValue([first, second])
        createNotificationRepository
            .mockRejectedValueOnce(new Error('insert fallo'))
            .mockResolvedValueOnce({ id: 2 })
        const result = await execute({ date: '2026-12-02' })
        expect(result).toEqual({ created: 1, updated: 0, skipped: 0, failed: 1 })
        expect(createNotificationRepository).toHaveBeenCalledTimes(2)
        expect(logger.error).toHaveBeenCalledTimes(1)
        expect(logger.error.mock.calls[0][0]).toContain('50')
        expect(logger.error.mock.calls[0][0]).toContain('insert fallo')
    })

    it('propaga errores de repositorio', async () => {
        getPendingQuotasForNotificationRepository.mockRejectedValue(new Error('db'))
        await expect(execute({ date: '2026-12-02' })).rejects.toThrow('db')
    })
})
