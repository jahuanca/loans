// Factories en jest.mock: evitan cargar Sequelize y el modulo de notificaciones real.
jest.mock('../../../src/loan/repositories', () => ({
    createLoanRepository: jest.fn(),
}))
jest.mock('../../../src/notification/use_cases', () => ({
    createEventNotificationUseCaseExecute: jest.fn(),
}))

const { createLoanRepository } = require('../../../src/loan/repositories')
const { createEventNotificationUseCaseExecute } = require('../../../src/notification/use_cases')
const { notificationTypeCodes } = require('../../../src/utils/core/default_values')
const createLoanUseCaseExecute = require('../../../src/loan/use_cases/loan/create_loan_use_case')

describe('createLoanUseCaseExecute', () => {
    afterEach(() => jest.clearAllMocks())

    test('Avisa con el codigo e id correctos y devuelve el resultado del repositorio', async () => {
        const repoResult = { id: 10 }
        createLoanRepository.mockResolvedValue(repoResult)

        const result = await createLoanUseCaseExecute({ idUser: 1 })

        expect(createLoanRepository).toHaveBeenCalledWith(expect.objectContaining({ idUser: 1 }))
        expect(createEventNotificationUseCaseExecute).toHaveBeenCalledTimes(1)
        expect(createEventNotificationUseCaseExecute).toHaveBeenCalledWith({ code: notificationTypeCodes.LOAN_CREATED, idLoan: 10 })
        expect(result).toBe(repoResult)
    })

    test('Si el repositorio devuelve undefined no avisa y devuelve undefined', async () => {
        createLoanRepository.mockResolvedValue(undefined)

        const result = await createLoanUseCaseExecute({})

        expect(result).toBeUndefined()
        expect(createEventNotificationUseCaseExecute).not.toHaveBeenCalled()
    })

    test('Si el repositorio rechaza, rechaza con el mismo error y no avisa', async () => {
        const error = new Error('fallo repo')
        createLoanRepository.mockRejectedValue(error)

        await expect(createLoanUseCaseExecute({})).rejects.toBe(error)
        expect(createEventNotificationUseCaseExecute).not.toHaveBeenCalled()
    })

    test('Con idLoanToRenew avisa LOAN_RENEWED', async () => {
        const repoResult = { id: 11 }
        createLoanRepository.mockResolvedValue(repoResult)

        const result = await createLoanUseCaseExecute({ idLoanToRenew: 5 })

        expect(createEventNotificationUseCaseExecute).toHaveBeenCalledWith({ code: notificationTypeCodes.LOAN_RENEWED, idLoan: 11 })
        expect(result).toBe(repoResult)
    })
})
