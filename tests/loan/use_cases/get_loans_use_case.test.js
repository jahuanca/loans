jest.mock('../../../src/loan/repositories', () => ({ getLoansRepository: jest.fn() }))

const { getLoansRepository } = require('../../../src/loan/repositories')
const getLoansUseCaseExecute = require('../../../src/loan/use_cases/loan/get_loans_use_case')

describe('getLoansUseCaseExecute', () => {
    afterEach(() => jest.clearAllMocks())

    test('pasa los filtros al repositorio, incluido idAssignedRecoveryAgent', async () => {
        getLoansRepository.mockResolvedValue([{ id: 1 }])

        const result = await getLoansUseCaseExecute({ idCustomer: '2', idStateLoan: '1', idAssignedRecoveryAgent: 3 })

        expect(result).toEqual([{ id: 1 }])
        expect(getLoansRepository).toHaveBeenCalledWith({ idCustomer: '2', idStateLoan: '1', idAssignedRecoveryAgent: 3 })
    })
})
