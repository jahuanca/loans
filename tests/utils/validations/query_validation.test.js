jest.mock('../../../src/utils/core/winston', () => ({
    logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn() },
}))

const Joi = require('joi')
const validateQuery = require('../../../src/utils/validations/query_validation')
const { logger } = require('../../../src/utils/core/winston')

const squema = Joi.object({ page: Joi.number().integer() })

const run = (query) => {
    const req = { query }
    const next = jest.fn()
    validateQuery(req, {}, next, squema)
    return { req, next }
}

describe('validateQuery', () => {
    beforeEach(() => jest.clearAllMocks())

    test('query valida: guarda los valores convertidos en req.valueQuery y llama next()', () => {
        const { req, next } = run({ page: '2' })

        expect(req.valueQuery).toEqual({ page: 2 })
        expect(next).toHaveBeenCalledWith()
    })

    test('no modifica req.query', () => {
        const { req } = run({ page: '2' })

        expect(req.query).toEqual({ page: '2' })
    })

    test('query invalida: llama next con ErrorServer 400 y no deja req.valueQuery', () => {
        const { req, next } = run({ page: 'abc' })

        const [err] = next.mock.calls[0]
        expect(err.statusCode).toBe(400)
        expect(err.message).toBe('Parametros de consulta invalidos')
        expect(req.valueQuery).toBeUndefined()
        expect(logger.warn).toHaveBeenCalled()
    })
})
