jest.mock('../../../src/utils/use_cases/dasboard/get_summary_of_dashboard_use_case', () => jest.fn())
jest.mock('../../../src/utils/core/winston', () => ({ logger: { info: jest.fn(), error: jest.fn() } }))

const getSummaryOfDashboardUseCaseExecute = require('../../../src/utils/use_cases/dasboard/get_summary_of_dashboard_use_case')
const getSummaryOfDashboardController = require('../../../src/utils/controllers/dashboard/get_summary_of_dashboard')

const mockResponse = () => ({
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
})

describe('Get Summary Of Dashboard controller', () => {
    beforeEach(() => jest.spyOn(console, 'log').mockImplementation(() => {}))
    afterEach(() => jest.restoreAllMocks())

    test('Debe pasar el agente de req.valueQuery al use case y responder 200', async () => {
        const summary = { loans: '2', amounts: '10.00' }
        getSummaryOfDashboardUseCaseExecute.mockResolvedValue(summary)
        const res = mockResponse()
        const next = jest.fn()

        await getSummaryOfDashboardController({ valueQuery: { idAssignedRecoveryAgent: 3 } }, res, next)

        expect(getSummaryOfDashboardUseCaseExecute).toHaveBeenCalledWith({ idAssignedRecoveryAgent: 3 })
        expect(res.status).toHaveBeenCalledWith(200)
        expect(res.json).toHaveBeenCalledWith(summary)
        expect(next).not.toHaveBeenCalled()
    })

    test('Sin agente, llega undefined al use case', async () => {
        getSummaryOfDashboardUseCaseExecute.mockResolvedValue({})

        await getSummaryOfDashboardController({ valueQuery: {} }, mockResponse(), jest.fn())

        expect(getSummaryOfDashboardUseCaseExecute).toHaveBeenCalledWith({ idAssignedRecoveryAgent: undefined })
    })

    test('Si el use case falla, llama a next con el error', async () => {
        getSummaryOfDashboardUseCaseExecute.mockRejectedValue(new Error('db caida'))
        const res = mockResponse()
        const next = jest.fn()

        await getSummaryOfDashboardController({ valueQuery: {} }, res, next)

        expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 500 }))
        expect(res.status).not.toHaveBeenCalled()
    })
})
