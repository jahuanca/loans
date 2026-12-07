// Montamos SOLO el router de prestamos; se simula la capa de repositorios.
jest.mock('../../../src/loan/repositories', () => ({
    getLoansRepository: jest.fn(),
    getLoanRepository: jest.fn(),
    validateLoanRepository: jest.fn(),
    createLoanRepository: jest.fn(),
    createSpecialLoanRepository: jest.fn(),
    updateLoanRepository: jest.fn(),
    deleteLoanRepository: jest.fn(),
    getRenewalsRepository: jest.fn(),
    createRenewalRepository: jest.fn(),
    payAndRenewalRepository: jest.fn(),
    payAndRenewalSpecialRepository: jest.fn(),
}))
// Los use cases de prestamos importan notificaciones (Sequelize): se simulan.
jest.mock('../../../src/notification/use_cases', () => ({}))
jest.mock('../../../src/utils/core/winston', () => ({
    logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn() },
    requestLogger: (req, res, next) => {
        req.id = 'test-request-id'
        next()
    },
}))

const express = require('express')
const request = require('supertest')
const { getLoansRepository } = require('../../../src/loan/repositories')
const loanRoutes = require('../../../src/loan/routes/loan_routes')
const setModuleError = require('../../../src/utils/error')
const { requestLogger } = require('../../../src/utils/core/winston')

const buildApp = () => {
    const app = express()
    app.use(requestLogger)
    app.use('/loan', loanRoutes)
    setModuleError(app)
    return app
}

describe('GET /loan', () => {
    let app
    beforeAll(() => { app = buildApp() })
    afterEach(() => jest.clearAllMocks())

    test('sin el parametro: mismo contrato de siempre', async () => {
        getLoansRepository.mockResolvedValue([{ id: 1 }])

        const res = await request(app).get('/loan?idStateLoan=1')

        expect(res.status).toBe(200)
        expect(res.body).toEqual([{ id: 1 }])
        expect(getLoansRepository).toHaveBeenCalledWith({ idCustomer: undefined, idStateLoan: '1', idAssignedRecoveryAgent: undefined })
    })

    test('con idAssignedRecoveryAgent valido lo pasa como numero', async () => {
        getLoansRepository.mockResolvedValue([])

        const res = await request(app).get('/loan?idAssignedRecoveryAgent=3&idStateLoan=1')

        expect(res.status).toBe(200)
        expect(getLoansRepository).toHaveBeenCalledWith({ idCustomer: undefined, idStateLoan: '1', idAssignedRecoveryAgent: 3 })
    })

    test('vacio se trata como si no llegara', async () => {
        getLoansRepository.mockResolvedValue([])

        const res = await request(app).get('/loan?idAssignedRecoveryAgent=')

        expect(res.status).toBe(200)
        expect(getLoansRepository).toHaveBeenCalledWith(expect.objectContaining({ idAssignedRecoveryAgent: undefined }))
    })

    test.each([
        ['texto', 'idAssignedRecoveryAgent=abc'],
        ['cero', 'idAssignedRecoveryAgent=0'],
        ['varios ids', 'idAssignedRecoveryAgent=3,5'],
        ['id repetido', 'idAssignedRecoveryAgent=3&idAssignedRecoveryAgent=5'],
    ])('%s responde 400 sin consultar la BD', async (_, query) => {
        const res = await request(app).get(`/loan?${query}`)

        expect(res.status).toBe(400)
        expect(getLoansRepository).not.toHaveBeenCalled()
    })
})
