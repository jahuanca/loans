// Factories en jest.mock: evitan cargar Sequelize y el modulo de notificaciones real.
jest.mock('../../../src/loan/repositories', () => ({
    payAndRenewalSpecialRepository: jest.fn(),
}))
jest.mock('../../../src/notification/use_cases', () => ({
    createEventNotificationUseCaseExecute: jest.fn(),
    closeQuotaRemindersUseCaseExecute: jest.fn(),
}))

const { payAndRenewalSpecialRepository } = require('../../../src/loan/repositories')
const { createEventNotificationUseCaseExecute, closeQuotaRemindersUseCaseExecute } = require('../../../src/notification/use_cases')
const { notificationTypeCodes } = require('../../../src/utils/core/default_values')
const payAndRenewalSpecialUseCaseExecute = require('../../../src/loan/use_cases/renewal/pay_and_renewal_special_use_case')

describe('payAndRenewalSpecialUseCaseExecute', () => {
    afterEach(() => jest.clearAllMocks())

    test('Avisa con el codigo e id correctos y devuelve el resultado del repositorio', async () => {
        const repoResult = { quota: { id: 3 }, loan: { id: 20 } }
        payAndRenewalSpecialRepository.mockResolvedValue(repoResult)

        const result = await payAndRenewalSpecialUseCaseExecute({ idUser: 1 })

        expect(payAndRenewalSpecialRepository).toHaveBeenCalledWith(expect.objectContaining({ idUser: 1 }))
        expect(createEventNotificationUseCaseExecute).toHaveBeenCalledTimes(1)
        expect(createEventNotificationUseCaseExecute).toHaveBeenCalledWith({ code: notificationTypeCodes.LOAN_RENEWED, idLoan: 20 })
        expect(result).toBe(repoResult)
    })

    test('Si el repositorio devuelve undefined no avisa y devuelve undefined', async () => {
        payAndRenewalSpecialRepository.mockResolvedValue(undefined)

        const result = await payAndRenewalSpecialUseCaseExecute({})

        expect(result).toBeUndefined()
        expect(createEventNotificationUseCaseExecute).not.toHaveBeenCalled()
    })

    test('Si el repositorio rechaza, rechaza con el mismo error y no avisa', async () => {
        const error = new Error('fallo repo')
        payAndRenewalSpecialRepository.mockRejectedValue(error)

        await expect(payAndRenewalSpecialUseCaseExecute({})).rejects.toBe(error)
        expect(createEventNotificationUseCaseExecute).not.toHaveBeenCalled()
    })

    test('No avisa QUOTA_PAID', async () => {
        payAndRenewalSpecialRepository.mockResolvedValue({ quota: { id: 3 }, loan: { id: 20 } })
        await payAndRenewalSpecialUseCaseExecute({})
        expect(createEventNotificationUseCaseExecute).not.toHaveBeenCalledWith(expect.objectContaining({ code: notificationTypeCodes.QUOTA_PAID }))
    })

    test('Cierra los recordatorios pendientes de la cuota pagada', async () => {
        payAndRenewalSpecialRepository.mockResolvedValue({ quota: { id: 3 }, loan: { id: 20 } })
        await payAndRenewalSpecialUseCaseExecute({})
        expect(closeQuotaRemindersUseCaseExecute).toHaveBeenCalledTimes(1)
        expect(closeQuotaRemindersUseCaseExecute).toHaveBeenCalledWith({ idQuota: 3 })
    })

    test('Si el repositorio no devuelve resultado no cierra recordatorios', async () => {
        payAndRenewalSpecialRepository.mockResolvedValue(undefined)
        await payAndRenewalSpecialUseCaseExecute({})
        expect(closeQuotaRemindersUseCaseExecute).not.toHaveBeenCalled()
    })

    test('Si el repositorio rechaza no cierra recordatorios', async () => {
        payAndRenewalSpecialRepository.mockRejectedValue(new Error('x'))
        await expect(payAndRenewalSpecialUseCaseExecute({})).rejects.toThrow('x')
        expect(closeQuotaRemindersUseCaseExecute).not.toHaveBeenCalled()
    })
})
