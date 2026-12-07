jest.mock('../../../src/utils/repositories/dashboard', () => ({
    getSummaryOfDashboardRepository: jest.fn(),
}))

const { getSummaryOfDashboardRepository } = require('../../../src/utils/repositories/dashboard')
const getSummaryOfDashboardUseCaseExecute = require('../../../src/utils/use_cases/dasboard/get_summary_of_dashboard_use_case')

describe('Get Summary Of Dashboard use case', () => {
    afterEach(() => jest.clearAllMocks())

    test('Debe pasar el agente al repositorio', async () => {
        const summary = { loans: '2' }
        getSummaryOfDashboardRepository.mockResolvedValue(summary)

        await expect(getSummaryOfDashboardUseCaseExecute({ idAssignedRecoveryAgent: 3 })).resolves.toEqual(summary)
        expect(getSummaryOfDashboardRepository).toHaveBeenCalledWith({ idAssignedRecoveryAgent: 3 })
    })

    test('Sin parametros, el agente llega undefined', async () => {
        getSummaryOfDashboardRepository.mockResolvedValue({})

        await getSummaryOfDashboardUseCaseExecute()

        expect(getSummaryOfDashboardRepository).toHaveBeenCalledWith({ idAssignedRecoveryAgent: undefined })
    })
})
