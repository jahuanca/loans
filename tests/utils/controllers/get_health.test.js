jest.mock('../../../src/utils/use_cases/health/get_health_use_case', () => jest.fn())
jest.mock('../../../src/utils/core/winston', () => ({
    logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn() },
}))

const getHealthUseCaseExecute = require('../../../src/utils/use_cases/health/get_health_use_case')
const { getHealthController } = require('../../../src/utils/controllers/health')

const buildRes = () => {
    const res = {}
    res.status = jest.fn(() => res)
    res.json = jest.fn(() => res)
    return res
}

describe('getHealthController', () => {
    beforeEach(() => {
        jest.clearAllMocks()
        jest.spyOn(console, 'log').mockImplementation(() => {})
    })
    afterEach(() => console.log.mockRestore())

    it('solo revisa la BD con db=1', async () => {
        getHealthUseCaseExecute.mockResolvedValue({ status: 'ok' })
        await getHealthController({ query: {} }, buildRes())
        await getHealthController({ query: { db: '1' } }, buildRes())
        expect(getHealthUseCaseExecute).toHaveBeenNthCalledWith(1, { checkDatabase: false })
        expect(getHealthUseCaseExecute).toHaveBeenNthCalledWith(2, { checkDatabase: true })
    })

    it('responde 503 sin el detalle del error', async () => {
        getHealthUseCaseExecute.mockRejectedValue(new Error('password authentication failed'))
        const res = buildRes()
        await getHealthController({ query: { db: '1' } }, res)
        expect(res.status).toHaveBeenCalledWith(503)
        expect(res.json).toHaveBeenCalledWith({ status: 'error' })
    })
})
