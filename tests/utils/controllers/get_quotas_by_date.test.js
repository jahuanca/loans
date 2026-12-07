jest.mock('../../../src/utils/use_cases/dasboard/get_quotas_by_date_use_case', () => jest.fn())
jest.mock('../../../src/utils/core/winston', () => ({ logger: { info: jest.fn(), error: jest.fn() } }))

const getQuotasByDateUseCaseExecute = require('../../../src/utils/use_cases/dasboard/get_quotas_by_date_use_case')
const getQuotasByDateController = require('../../../src/utils/controllers/dashboard/get_quotas_by_date')

const mockResponse = () => ({
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
})

describe('Get Quotas By Date controller', () => {
    beforeEach(() => jest.spyOn(console, 'log').mockImplementation(() => {}))
    afterEach(() => jest.restoreAllMocks())

    test('Debe pasar los filtros de req.valueQuery al use case y responder 200', async () => {
        const quotas = [{ id: 1, customerName: 'Ana Perez' }]
        getQuotasByDateUseCaseExecute.mockResolvedValue(quotas)
        const req = {
            valueQuery: {
                idStateQuota: '1',
                fromDate: '2026-12-01',
                untilDate: '2026-12-07',
                idAssignedRecoveryAgent: 3,
            },
        }
        const res = mockResponse()
        const next = jest.fn()

        await getQuotasByDateController(req, res, next)

        expect(getQuotasByDateUseCaseExecute).toHaveBeenCalledWith({
            idStateQuota: '1',
            fromDate: '2026-12-01',
            untilDate: '2026-12-07',
            idAssignedRecoveryAgent: 3,
        })
        expect(res.status).toHaveBeenCalledWith(200)
        expect(res.json).toHaveBeenCalledWith(quotas)
        expect(next).not.toHaveBeenCalled()
    })

    test('Sin agente, idAssignedRecoveryAgent llega undefined al use case', async () => {
        getQuotasByDateUseCaseExecute.mockResolvedValue([])
        const req = { valueQuery: { untilDate: '2026-12-07' } }

        await getQuotasByDateController(req, mockResponse(), jest.fn())

        expect(getQuotasByDateUseCaseExecute).toHaveBeenCalledWith({
            idStateQuota: undefined,
            fromDate: undefined,
            untilDate: '2026-12-07',
            idAssignedRecoveryAgent: undefined,
        })
    })

    test('Si el use case falla, debe llamar a next con un error 500', async () => {
        getQuotasByDateUseCaseExecute.mockRejectedValue(new Error('db caida'))
        const res = mockResponse()
        const next = jest.fn()

        await getQuotasByDateController({ valueQuery: {} }, res, next)

        expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 500 }))
        expect(res.status).not.toHaveBeenCalled()
    })
})
