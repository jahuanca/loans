jest.mock('../../../src/notification/use_cases/get_notifications_use_case', () => jest.fn())
jest.mock('../../../src/utils/core/winston', () => ({ logger: { info: jest.fn(), error: jest.fn() } }))

const useCase = require('../../../src/notification/use_cases/get_notifications_use_case')
const controller = require('../../../src/notification/controllers/get_notifications')

const mockResponse = () => ({ status: jest.fn().mockReturnThis(), json: jest.fn() })

describe('get_notifications controller', () => {
    beforeEach(() => jest.spyOn(console, 'log').mockImplementation(() => {}))
    afterEach(() => { jest.restoreAllMocks(); jest.clearAllMocks() })

    test('Debe llamar al use case y responder 200', async () => {
        useCase.mockResolvedValue({ ok: true })
        const res = mockResponse()
        const next = jest.fn()
        await controller({ value: { code: 'X' } }, res, next)
        expect(useCase).toHaveBeenCalledWith({ code: 'X' })
        expect(res.status).toHaveBeenCalledWith(200)
        expect(res.json).toHaveBeenCalledWith({ ok: true })
    })

    test('Si el use case falla, llama a next con error 500', async () => {
        useCase.mockRejectedValue(new Error('boom'))
        const res = mockResponse()
        const next = jest.fn()
        await controller({ value: { code: 'X' } }, res, next)
        expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 500 }))
        expect(res.status).not.toHaveBeenCalled()
    })

    test('Si el use case devuelve null, llama a next con 404', async () => {
        useCase.mockResolvedValue(null)
        const res = mockResponse()
        const next = jest.fn()
        await controller({ value: { code: 'X' } }, res, next)
        expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 404 }))
    })
})
