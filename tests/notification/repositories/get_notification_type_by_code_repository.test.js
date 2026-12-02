jest.mock('../../../src/notification/db/notification_type_model', () => ({ findOne: jest.fn() }))
const NotificationType = require('../../../src/notification/db/notification_type_model')
const getNotificationTypeByCodeRepository = require('../../../src/notification/repositories/get_notification_type_by_code_repository')

describe('getNotificationTypeByCodeRepository', () => {
    afterEach(() => jest.clearAllMocks())
    test('busca por code y devuelve el tipo', async () => {
        NotificationType.findOne.mockResolvedValue({ id: 1 })
        expect(await getNotificationTypeByCodeRepository({ code: 'LOAN_CREATED' })).toEqual({ id: 1 })
        expect(NotificationType.findOne).toHaveBeenCalledWith({ where: { code: 'LOAN_CREATED' } })
    })
    test('devuelve null si no existe', async () => {
        NotificationType.findOne.mockResolvedValue(null)
        expect(await getNotificationTypeByCodeRepository({ code: 'X' })).toBeNull()
    })
})
