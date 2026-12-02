jest.mock('../../../src/notification/db/notification_model', () => ({ findByPk: jest.fn() }))
jest.mock('../../../src/notification/db/notification_type_model', () => ({ name: 'NotificationType' }))
jest.mock('../../../src/customer/db/customer_model', () => ({ name: 'Customer' }))
const Notification = require('../../../src/notification/db/notification_model')
const NotificationType = require('../../../src/notification/db/notification_type_model')
const Customer = require('../../../src/customer/db/customer_model')
const getNotificationRepository = require('../../../src/notification/repositories/get_notification_repository')

describe('getNotificationRepository', () => {
    afterEach(() => jest.clearAllMocks())
    test('busca por pk con includes', async () => {
        Notification.findByPk.mockResolvedValue({ id: 2 })
        expect(await getNotificationRepository({ id: 2 })).toEqual({ id: 2 })
        expect(Notification.findByPk).toHaveBeenCalledWith(2, {
            include: [
                { model: NotificationType, attributes: ['code', 'name'] },
                { model: Customer, attributes: ['name', 'lastName'] },
            ],
        })
    })
    test('null si no existe', async () => {
        Notification.findByPk.mockResolvedValue(null)
        expect(await getNotificationRepository({ id: 9 })).toBeNull()
    })
})
