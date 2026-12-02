// Factories en jest.mock: evitan cargar Sequelize y el modulo de notificaciones real.
jest.mock('../../../src/loan/repositories', () => ({
    createSpecialLoanRepository: jest.fn(),
}))
jest.mock('../../../src/notification/use_cases', () => ({
    createEventNotificationUseCaseExecute: jest.fn(),
}))

const { createSpecialLoanRepository } = require('../../../src/loan/repositories')
const { createEventNotificationUseCaseExecute } = require('../../../src/notification/use_cases')
const { notificationTypeCodes } = require('../../../src/utils/core/default_values')
const createSpecialLoanUseCaseExecute = require('../../../src/loan/use_cases/loan/create_special_loan_use_case')

describe('createSpecialLoanUseCaseExecute', () => {
    afterEach(() => jest.clearAllMocks())

    test('Avisa con el codigo e id correctos y devuelve el resultado del repositorio', async () => {
        const repoResult = { id: 10 }
        createSpecialLoanRepository.mockResolvedValue(repoResult)

        const result = await createSpecialLoanUseCaseExecute({ idUser: 1 })

        expect(createSpecialLoanRepository).toHaveBeenCalledWith(expect.objectContaining({ idUser: 1 }))
        expect(createEventNotificationUseCaseExecute).toHaveBeenCalledTimes(1)
        expect(createEventNotificationUseCaseExecute).toHaveBeenCalledWith({ code: notificationTypeCodes.LOAN_CREATED, idLoan: 10 })
        expect(result).toBe(repoResult)
    })

    test('Si el repositorio devuelve undefined no avisa y devuelve undefined', async () => {
        createSpecialLoanRepository.mockResolvedValue(undefined)

        const result = await createSpecialLoanUseCaseExecute({})

        expect(result).toBeUndefined()
        expect(createEventNotificationUseCaseExecute).not.toHaveBeenCalled()
    })

    test('Si el repositorio rechaza, rechaza con el mismo error y no avisa', async () => {
        const error = new Error('fallo repo')
        createSpecialLoanRepository.mockRejectedValue(error)

        await expect(createSpecialLoanUseCaseExecute({})).rejects.toBe(error)
        expect(createEventNotificationUseCaseExecute).not.toHaveBeenCalled()
    })

})
