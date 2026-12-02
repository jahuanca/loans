jest.mock('../../../src/notification/use_cases/mark_notification_sent_use_case', () => jest.fn())
jest.mock('../../../src/utils/core/winston', () => ({ logger: { info: jest.fn(), error: jest.fn() } }))

const useCase = require('../../../src/notification/use_cases/mark_notification_sent_use_case')
const controller = require('../../../src/notification/controllers/mark_notification_sent')

const mockResponse = () => ({ status: jest.fn().mockReturnThis(), json: jest.fn() })

describe('mark_notification_sent controller', () => {
    beforeEach(() => jest.spyOn(console, 'log').mockImplementation(() => {}))
    afterEach(() => { jest.restoreAllMocks(); jest.clearAllMocks() })

    test('Debe llamar al use case y responder 200', async () => {
        useCase.mockResolvedValue({ ok: true })
        const res = mockResponse()
        const next = jest.fn()
        await controller({ value: { id: 1, channel: 'SMS' }, idUser: 3 }, res, next)
        expect(useCase).toHaveBeenCalledWith({ id: 1, channel: 'SMS', idUser: 3 })
        expect(res.status).toHaveBeenCalledWith(200)
        expect(res.json).toHaveBeenCalledWith({ ok: true })
    })

    test('Si el use case falla, llama a next con error 500', async () => {
        useCase.mockRejectedValue(new Error('boom'))
        const res = mockResponse()
        const next = jest.fn()
        await controller({ value: { id: 1, channel: 'SMS' }, idUser: 3 }, res, next)
        expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 500 }))
        expect(res.status).not.toHaveBeenCalled()
    })

    test('Si el use case devuelve null, llama a next con 404', async () => {
        useCase.mockResolvedValue(null)
        const res = mockResponse()
        const next = jest.fn()
        await controller({ value: { id: 1, channel: 'SMS' }, idUser: 3 }, res, next)
        expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 404 }))
    })
})
