// Factories en jest.mock: evitan cargar Sequelize y el modulo de notificaciones real.
jest.mock('../../../src/quota/repositories', () => ({
    payQuotaRepository: jest.fn(),
}))
jest.mock('../../../src/notification/use_cases', () => ({
    createEventNotificationUseCaseExecute: jest.fn(),
    closeQuotaRemindersUseCaseExecute: jest.fn(),
}))

const { payQuotaRepository } = require('../../../src/quota/repositories')
const { createEventNotificationUseCaseExecute, closeQuotaRemindersUseCaseExecute } = require('../../../src/notification/use_cases')
const { notificationTypeCodes } = require('../../../src/utils/core/default_values')
const payQuotaUseCaseExecute = require('../../../src/quota/use_cases/pay_quota_use_case')

describe('payQuotaUseCaseExecute', () => {
    afterEach(() => jest.clearAllMocks())

    test('Avisa con el codigo e id correctos y devuelve el resultado del repositorio', async () => {
        const repoResult = { id: 3 }
        payQuotaRepository.mockResolvedValue(repoResult)

        const result = await payQuotaUseCaseExecute({ idUser: 1 })

        expect(payQuotaRepository).toHaveBeenCalledWith(expect.objectContaining({ idUser: 1 }))
        expect(createEventNotificationUseCaseExecute).toHaveBeenCalledTimes(1)
        expect(createEventNotificationUseCaseExecute).toHaveBeenCalledWith({ code: notificationTypeCodes.QUOTA_PAID, idQuota: 3 })
        expect(result).toBe(repoResult)
    })

    test('Si el repositorio devuelve undefined no avisa y devuelve undefined', async () => {
        payQuotaRepository.mockResolvedValue(undefined)

        const result = await payQuotaUseCaseExecute({})

        expect(result).toBeUndefined()
        expect(createEventNotificationUseCaseExecute).not.toHaveBeenCalled()
    })

    test('Si el repositorio rechaza, rechaza con el mismo error y no avisa', async () => {
        const error = new Error('fallo repo')
        payQuotaRepository.mockRejectedValue(error)

        await expect(payQuotaUseCaseExecute({})).rejects.toBe(error)
        expect(createEventNotificationUseCaseExecute).not.toHaveBeenCalled()
    })

    test('Cierra los recordatorios pendientes de la cuota pagada', async () => {
        payQuotaRepository.mockResolvedValue({ id: 3 })
        await payQuotaUseCaseExecute({})
        expect(closeQuotaRemindersUseCaseExecute).toHaveBeenCalledTimes(1)
        expect(closeQuotaRemindersUseCaseExecute).toHaveBeenCalledWith({ idQuota: 3 })
    })

    test('Si el repositorio no devuelve resultado no cierra recordatorios', async () => {
        payQuotaRepository.mockResolvedValue(undefined)
        await payQuotaUseCaseExecute({})
        expect(closeQuotaRemindersUseCaseExecute).not.toHaveBeenCalled()
    })

    test('Si el repositorio rechaza no cierra recordatorios', async () => {
        payQuotaRepository.mockRejectedValue(new Error('x'))
        await expect(payQuotaUseCaseExecute({})).rejects.toThrow('x')
        expect(closeQuotaRemindersUseCaseExecute).not.toHaveBeenCalled()
    })
})
