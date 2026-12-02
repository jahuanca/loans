// Factories en jest.mock: evitan cargar Sequelize y el modulo de notificaciones real.
jest.mock('../../../src/loan/repositories', () => ({
    payAndRenewalRepository: jest.fn(),
}))
jest.mock('../../../src/notification/use_cases', () => ({
    createEventNotificationUseCaseExecute: jest.fn(),
    closeQuotaRemindersUseCaseExecute: jest.fn(),
}))

const { payAndRenewalRepository } = require('../../../src/loan/repositories')
const { createEventNotificationUseCaseExecute, closeQuotaRemindersUseCaseExecute } = require('../../../src/notification/use_cases')
const { notificationTypeCodes } = require('../../../src/utils/core/default_values')
const payAndRenewalUseCaseExecute = require('../../../src/loan/use_cases/renewal/pay_and_renewal_use_case')

describe('payAndRenewalUseCaseExecute', () => {
    afterEach(() => jest.clearAllMocks())

    test('Avisa con el codigo e id correctos y devuelve el resultado del repositorio', async () => {
        const repoResult = { quota: { id: 3 }, loan: { id: 20 } }
        payAndRenewalRepository.mockResolvedValue(repoResult)

        const result = await payAndRenewalUseCaseExecute({ idUser: 1 })

        expect(payAndRenewalRepository).toHaveBeenCalledWith(expect.objectContaining({ idUser: 1 }))
        expect(createEventNotificationUseCaseExecute).toHaveBeenCalledTimes(1)
        expect(createEventNotificationUseCaseExecute).toHaveBeenCalledWith({ code: notificationTypeCodes.LOAN_RENEWED, idLoan: 20 })
        expect(result).toBe(repoResult)
    })

    test('Si el repositorio devuelve undefined no avisa y devuelve undefined', async () => {
        payAndRenewalRepository.mockResolvedValue(undefined)

        const result = await payAndRenewalUseCaseExecute({})

        expect(result).toBeUndefined()
        expect(createEventNotificationUseCaseExecute).not.toHaveBeenCalled()
    })

    test('Si el repositorio rechaza, rechaza con el mismo error y no avisa', async () => {
        const error = new Error('fallo repo')
        payAndRenewalRepository.mockRejectedValue(error)

        await expect(payAndRenewalUseCaseExecute({})).rejects.toBe(error)
        expect(createEventNotificationUseCaseExecute).not.toHaveBeenCalled()
    })

    test('No avisa QUOTA_PAID', async () => {
        payAndRenewalRepository.mockResolvedValue({ quota: { id: 3 }, loan: { id: 20 } })
        await payAndRenewalUseCaseExecute({})
        expect(createEventNotificationUseCaseExecute).not.toHaveBeenCalledWith(expect.objectContaining({ code: notificationTypeCodes.QUOTA_PAID }))
    })

    test('Cierra los recordatorios pendientes de la cuota pagada', async () => {
        payAndRenewalRepository.mockResolvedValue({ quota: { id: 3 }, loan: { id: 20 } })
        await payAndRenewalUseCaseExecute({})
        expect(closeQuotaRemindersUseCaseExecute).toHaveBeenCalledTimes(1)
        expect(closeQuotaRemindersUseCaseExecute).toHaveBeenCalledWith({ idQuota: 3 })
    })

    test('Si el repositorio no devuelve resultado no cierra recordatorios', async () => {
        payAndRenewalRepository.mockResolvedValue(undefined)
        await payAndRenewalUseCaseExecute({})
        expect(closeQuotaRemindersUseCaseExecute).not.toHaveBeenCalled()
    })

    test('Si el repositorio rechaza no cierra recordatorios', async () => {
        payAndRenewalRepository.mockRejectedValue(new Error('x'))
        await expect(payAndRenewalUseCaseExecute({})).rejects.toThrow('x')
        expect(closeQuotaRemindersUseCaseExecute).not.toHaveBeenCalled()
    })
})
