jest.mock('../../../src/utils/use_cases/dasboard/get_summary_of_calendar_use_case', () => jest.fn())
jest.mock('../../../src/utils/core/winston', () => ({ logger: { info: jest.fn(), error: jest.fn() } }))

const getSummaryOfCalendarUseCaseExecute = require('../../../src/utils/use_cases/dasboard/get_summary_of_calendar_use_case')
const getSummaryOfCalendarController = require('../../../src/utils/controllers/dashboard/get_summary_of_calendar')

const mockResponse = () => ({
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
})

describe('Get Summary Of Calendar controller', () => {
    beforeEach(() => jest.spyOn(console, 'log').mockImplementation(() => {}))
    afterEach(() => jest.restoreAllMocks())

    test('Debe pasar el agente de req.valueQuery al use case y responder 200', async () => {
        const summary = { overduePayments: 1, paymentsOfToday: 2 }
        getSummaryOfCalendarUseCaseExecute.mockResolvedValue(summary)
        const res = mockResponse()
        const next = jest.fn()

        await getSummaryOfCalendarController({ valueQuery: { idAssignedRecoveryAgent: 3 } }, res, next)

        expect(getSummaryOfCalendarUseCaseExecute).toHaveBeenCalledWith({ idAssignedRecoveryAgent: 3 })
        expect(res.status).toHaveBeenCalledWith(200)
        expect(res.json).toHaveBeenCalledWith(summary)
        expect(next).not.toHaveBeenCalled()
    })

    test('Sin agente, llega undefined al use case', async () => {
        getSummaryOfCalendarUseCaseExecute.mockResolvedValue({})

        await getSummaryOfCalendarController({ valueQuery: {} }, mockResponse(), jest.fn())

        expect(getSummaryOfCalendarUseCaseExecute).toHaveBeenCalledWith({ idAssignedRecoveryAgent: undefined })
    })

    test('Si el use case falla, debe llamar a next con un error 500', async () => {
        getSummaryOfCalendarUseCaseExecute.mockRejectedValue(new Error('db caida'))
        const res = mockResponse()
        const next = jest.fn()

        await getSummaryOfCalendarController({ valueQuery: {} }, res, next)

        expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 500 }))
        expect(res.status).not.toHaveBeenCalled()
    })
})
