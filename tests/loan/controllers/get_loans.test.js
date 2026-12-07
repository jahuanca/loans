jest.mock('../../../src/loan/use_cases', () => ({ getLoansUseCaseExecute: jest.fn() }))
jest.mock('../../../src/utils/core/winston', () => ({ logger: { info: jest.fn(), error: jest.fn() } }))

const { getLoansUseCaseExecute } = require('../../../src/loan/use_cases')
const getLoansController = require('../../../src/loan/controllers/loan/get_loans')

const mockResponse = () => ({ status: jest.fn().mockReturnThis(), json: jest.fn() })

describe('getLoansController', () => {
    afterEach(() => jest.clearAllMocks())

    test('lee idCustomer/idStateLoan de req.query e idAssignedRecoveryAgent de req.valueQuery', async () => {
        getLoansUseCaseExecute.mockResolvedValue([{ id: 1 }])
        const res = mockResponse()
        const next = jest.fn()

        await getLoansController({
            query: { idCustomer: '2', idStateLoan: '1', idAssignedRecoveryAgent: '3' },
            valueQuery: { idCustomer: '2', idStateLoan: '1', idAssignedRecoveryAgent: 3 },
        }, res, next)

        expect(getLoansUseCaseExecute).toHaveBeenCalledWith({ idCustomer: '2', idStateLoan: '1', idAssignedRecoveryAgent: 3 })
        expect(res.status).toHaveBeenCalledWith(200)
        expect(res.json).toHaveBeenCalledWith([{ id: 1 }])
    })

    test('sin req.valueQuery el filtro llega undefined', async () => {
        getLoansUseCaseExecute.mockResolvedValue([])
        await getLoansController({ query: {} }, mockResponse(), jest.fn())

        expect(getLoansUseCaseExecute).toHaveBeenCalledWith({ idCustomer: undefined, idStateLoan: undefined, idAssignedRecoveryAgent: undefined })
    })

    test('si el use case falla llama a next con un error 500', async () => {
        jest.spyOn(console, 'log').mockImplementation(() => {})
        getLoansUseCaseExecute.mockRejectedValue(new Error('db'))
        const res = mockResponse()
        const next = jest.fn()

        await getLoansController({ query: {}, valueQuery: {} }, res, next)

        expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 500 }))
        expect(res.status).not.toHaveBeenCalled()
    })
})
