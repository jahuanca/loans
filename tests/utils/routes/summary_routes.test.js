// Se monta SOLO summaryRoutes (no setModuleUtils, que carga Sequelize).
jest.mock('../../../src/utils/repositories/dashboard', () => ({
    getSummaryOfDashboardRepository: jest.fn(),
    getSummaryOfCalendarRepository: jest.fn(),
    getSummaryMonthsRepository: jest.fn(),
    getQuotasByDateRepository: jest.fn(),
    getNextRenewalRepository: jest.fn(),
    getInjectionsRepository: jest.fn(),
    getCustomersWithoutLoanRepository: jest.fn(),
}))
jest.mock('../../../src/utils/core/winston', () => ({
    logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn() },
    requestLogger: (req, res, next) => {
        req.id = 'test-request-id'
        next()
    },
}))

const express = require('express')
const request = require('supertest')
const repositories = require('../../../src/utils/repositories/dashboard')
const summaryRoutes = require('../../../src/utils/routes/summary_routes')
const setModuleError = require('../../../src/utils/error')
const { requestLogger } = require('../../../src/utils/core/winston')

const buildApp = () => {
    const app = express()
    app.use(express.json())
    app.use(requestLogger)
    app.use('/utils', summaryRoutes)
    setModuleError(app)
    return app
}

describe('GET /utils/quotasOfDate', () => {
    let app

    beforeAll(() => { app = buildApp() })
    beforeEach(() => {
        jest.clearAllMocks()
        jest.spyOn(console, 'log').mockImplementation(() => {})
        repositories.getQuotasByDateRepository.mockResolvedValue([{ id: 1 }])
    })
    afterEach(() => jest.restoreAllMocks())

    test('Sin agente, pasa los params como antes e idAssignedRecoveryAgent undefined', async () => {
        const res = await request(app)
            .get('/utils/quotasOfDate')
            .query({ idStateQuota: '1', fromDate: '2026-12-01', untilDate: '2026-12-07' })

        expect(res.status).toBe(200)
        expect(res.body).toEqual([{ id: 1 }])
        expect(repositories.getQuotasByDateRepository).toHaveBeenCalledWith({
            idStateQuota: '1',
            fromDate: '2026-12-01',
            untilDate: '2026-12-07',
            idAssignedRecoveryAgent: undefined,
        })
    })

    test('Con agente valido, llega convertido a numero al repositorio', async () => {
        const res = await request(app).get('/utils/quotasOfDate?untilDate=2026-12-07&idAssignedRecoveryAgent=3')

        expect(res.status).toBe(200)
        expect(repositories.getQuotasByDateRepository).toHaveBeenCalledWith(
            expect.objectContaining({ untilDate: '2026-12-07', idAssignedRecoveryAgent: 3 })
        )
    })

    test('Agente vacio se trata como si no llegara', async () => {
        const res = await request(app).get('/utils/quotasOfDate?untilDate=2026-12-07&idAssignedRecoveryAgent=')

        expect(res.status).toBe(200)
        expect(repositories.getQuotasByDateRepository).toHaveBeenCalledWith(
            expect.objectContaining({ idAssignedRecoveryAgent: undefined })
        )
    })

    test.each([
        ['texto', 'abc'],
        ['varios ids', '3,5'],
        ['cero', '0'],
        ['negativo', '-2'],
    ])('Agente invalido (%s) responde 400 y no consulta la base', async (_, value) => {
        const res = await request(app).get(`/utils/quotasOfDate?idAssignedRecoveryAgent=${value}`)

        expect(res.status).toBe(400)
        expect(repositories.getQuotasByDateRepository).not.toHaveBeenCalled()
    })

    test('Agente repetido responde 400', async () => {
        const res = await request(app).get('/utils/quotasOfDate?idAssignedRecoveryAgent=3&idAssignedRecoveryAgent=5')

        expect(res.status).toBe(400)
        expect(repositories.getQuotasByDateRepository).not.toHaveBeenCalled()
    })

    test('Si falla la base responde 500', async () => {
        repositories.getQuotasByDateRepository.mockRejectedValue(new Error('db caida'))

        const res = await request(app).get('/utils/quotasOfDate?idAssignedRecoveryAgent=3')

        expect(res.status).toBe(500)
    })
})

describe('GET /utils/summary-of-calendar', () => {
    let app
    const summary = { overduePayments: 4, paymentsOfToday: 9 }

    beforeAll(() => { app = buildApp() })
    beforeEach(() => {
        jest.clearAllMocks()
        jest.spyOn(console, 'log').mockImplementation(() => {})
        repositories.getSummaryOfCalendarRepository.mockResolvedValue(summary)
    })
    afterEach(() => jest.restoreAllMocks())

    test('Sin agente, responde igual que antes e idAssignedRecoveryAgent undefined', async () => {
        const res = await request(app).get('/utils/summary-of-calendar')

        expect(res.status).toBe(200)
        expect(res.body).toEqual(summary)
        expect(repositories.getSummaryOfCalendarRepository).toHaveBeenCalledWith({ idAssignedRecoveryAgent: undefined })
    })

    test('Con agente valido, llega convertido a numero al repositorio', async () => {
        const res = await request(app).get('/utils/summary-of-calendar?idAssignedRecoveryAgent=3')

        expect(res.status).toBe(200)
        expect(repositories.getSummaryOfCalendarRepository).toHaveBeenCalledWith({ idAssignedRecoveryAgent: 3 })
    })

    test('Agente vacio se trata como si no llegara', async () => {
        const res = await request(app).get('/utils/summary-of-calendar?idAssignedRecoveryAgent=')

        expect(res.status).toBe(200)
        expect(repositories.getSummaryOfCalendarRepository).toHaveBeenCalledWith({ idAssignedRecoveryAgent: undefined })
    })

    test.each([
        ['texto', 'abc'],
        ['varios ids', '3,5'],
        ['cero', '0'],
        ['negativo', '-2'],
    ])('Agente invalido (%s) responde 400 y no consulta la base', async (_, value) => {
        const res = await request(app).get(`/utils/summary-of-calendar?idAssignedRecoveryAgent=${value}`)

        expect(res.status).toBe(400)
        expect(repositories.getSummaryOfCalendarRepository).not.toHaveBeenCalled()
    })

    test('Agente repetido responde 400', async () => {
        const res = await request(app).get('/utils/summary-of-calendar?idAssignedRecoveryAgent=3&idAssignedRecoveryAgent=5')

        expect(res.status).toBe(400)
        expect(repositories.getSummaryOfCalendarRepository).not.toHaveBeenCalled()
    })

    test('Si falla la base responde 500', async () => {
        repositories.getSummaryOfCalendarRepository.mockRejectedValue(new Error('db caida'))

        const res = await request(app).get('/utils/summary-of-calendar?idAssignedRecoveryAgent=3')

        expect(res.status).toBe(500)
    })
})

describe('GET /utils/summary-of-dashboard', () => {
    let app
    const summary = { amounts: '10.00', ganancy: '2.00', loans: '1', renovar: '0', injection: 0, cesaron: 0 }

    beforeAll(() => { app = buildApp() })
    beforeEach(() => {
        jest.clearAllMocks()
        jest.spyOn(console, 'log').mockImplementation(() => {})
        repositories.getSummaryOfDashboardRepository.mockResolvedValue(summary)
    })
    afterEach(() => jest.restoreAllMocks())

    test('Sin agente, responde el resumen e idAssignedRecoveryAgent llega undefined', async () => {
        const res = await request(app).get('/utils/summary-of-dashboard')

        expect(res.status).toBe(200)
        expect(res.body).toEqual(summary)
        expect(repositories.getSummaryOfDashboardRepository).toHaveBeenCalledWith({ idAssignedRecoveryAgent: undefined })
    })

    test('Con agente valido, llega convertido a numero al repositorio', async () => {
        const res = await request(app).get('/utils/summary-of-dashboard?idAssignedRecoveryAgent=3')

        expect(res.status).toBe(200)
        expect(repositories.getSummaryOfDashboardRepository).toHaveBeenCalledWith({ idAssignedRecoveryAgent: 3 })
    })

    test('Agente vacio se trata como si no llegara', async () => {
        const res = await request(app).get('/utils/summary-of-dashboard?idAssignedRecoveryAgent=')

        expect(res.status).toBe(200)
        expect(repositories.getSummaryOfDashboardRepository).toHaveBeenCalledWith({ idAssignedRecoveryAgent: undefined })
    })

    test.each([
        ['texto', 'idAssignedRecoveryAgent=abc'],
        ['varios ids', 'idAssignedRecoveryAgent=3,5'],
        ['cero', 'idAssignedRecoveryAgent=0'],
        ['repetido', 'idAssignedRecoveryAgent=3&idAssignedRecoveryAgent=5'],
    ])('Agente invalido (%s) responde 400 y no consulta la base', async (_, query) => {
        const res = await request(app).get(`/utils/summary-of-dashboard?${query}`)

        expect(res.status).toBe(400)
        expect(repositories.getSummaryOfDashboardRepository).not.toHaveBeenCalled()
    })

    test('Si falla la base responde 500', async () => {
        repositories.getSummaryOfDashboardRepository.mockRejectedValue(new Error('db caida'))

        const res = await request(app).get('/utils/summary-of-dashboard?idAssignedRecoveryAgent=3')

        expect(res.status).toBe(500)
    })
})
