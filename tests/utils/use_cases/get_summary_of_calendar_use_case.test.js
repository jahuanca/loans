jest.mock('../../../src/utils/repositories/dashboard', () => ({
    getSummaryOfCalendarRepository: jest.fn(),
}))

const { getSummaryOfCalendarRepository } = require('../../../src/utils/repositories/dashboard')
const getSummaryOfCalendarUseCaseExecute = require('../../../src/utils/use_cases/dasboard/get_summary_of_calendar_use_case')

describe('Get Summary Of Calendar use case', () => {
    afterEach(() => jest.clearAllMocks())

    test('Debe pasar el agente al repositorio', async () => {
        const summary = { overduePayments: 1, paymentsOfToday: 2 }
        getSummaryOfCalendarRepository.mockResolvedValue(summary)

        await expect(getSummaryOfCalendarUseCaseExecute({ idAssignedRecoveryAgent: 3 })).resolves.toEqual(summary)
        expect(getSummaryOfCalendarRepository).toHaveBeenCalledWith({ idAssignedRecoveryAgent: 3 })
    })

    test('Sin parametros, el agente llega undefined', async () => {
        getSummaryOfCalendarRepository.mockResolvedValue({})

        await getSummaryOfCalendarUseCaseExecute()

        expect(getSummaryOfCalendarRepository).toHaveBeenCalledWith({ idAssignedRecoveryAgent: undefined })
    })
})
