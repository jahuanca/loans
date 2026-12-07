jest.mock('../../../src/utils/core/winston', () => ({
    logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn() },
    requestLogger: (req, res, next) => {
        req.id = 'test-request-id'
        next()
    },
}))

const express = require('express')
const request = require('supertest')
const { recoveryAgentQueryValidation } = require('../../../src/utils/validations/recovery_agent_query_validation')
const setModuleError = require('../../../src/utils/error')
const { requestLogger } = require('../../../src/utils/core/winston')

// App minima: una ruta que devuelve lo que el validador dejo en req.valueQuery.
const buildApp = () => {
    const app = express()
    app.use(requestLogger)
    app.get('/test', recoveryAgentQueryValidation, (req, res) => res.status(200).json(req.valueQuery))
    setModuleError(app)
    return app
}

describe('recoveryAgentQueryValidation', () => {
    let app

    beforeAll(() => { app = buildApp() })

    test('sin el parametro responde 200 y deja la query igual (comportamiento actual)', async () => {
        const res = await request(app).get('/test')

        expect(res.status).toBe(200)
        expect(res.body).toEqual({})
    })

    test('id valido: lo convierte a numero', async () => {
        const res = await request(app).get('/test?idAssignedRecoveryAgent=3')

        expect(res.status).toBe(200)
        expect(res.body).toEqual({ idAssignedRecoveryAgent: 3 })
    })

    test('vacio se trata como si no llegara', async () => {
        const res = await request(app).get('/test?idAssignedRecoveryAgent=')

        expect(res.status).toBe(200)
        expect(res.body).toEqual({})
    })

    test('deja pasar los demas query params sin tocarlos', async () => {
        const res = await request(app).get('/test?idStateQuota=1&untilDate=2026-12-07&idAssignedRecoveryAgent=3')

        expect(res.status).toBe(200)
        expect(res.body).toEqual({ idStateQuota: '1', untilDate: '2026-12-07', idAssignedRecoveryAgent: 3 })
    })

    test.each([
        ['texto', 'abc'],
        ['negativo', '-1'],
        ['cero', '0'],
        ['decimal', '2.5'],
        ['varios ids separados por coma', '3,5'],
    ])('%s responde 400', async (_, valor) => {
        const res = await request(app).get(`/test?idAssignedRecoveryAgent=${valor}`)

        expect(res.status).toBe(400)
        expect(res.body).toEqual({ code: 'ERROR_SERVIDOR', message: 'Parametros de consulta invalidos' })
    })

    test('id repetido en la query responde 400 (solo se acepta uno)', async () => {
        const res = await request(app).get('/test?idAssignedRecoveryAgent=3&idAssignedRecoveryAgent=5')

        expect(res.status).toBe(400)
    })
})
