jest.mock('../../../src/notification/db/notification_model', () => ({ create: jest.fn() }))
const Notification = require('../../../src/notification/db/notification_model')
const createNotificationRepository = require('../../../src/notification/repositories/create_notification_repository')

describe('createNotificationRepository', () => {
    afterEach(() => jest.clearAllMocks())
    test('crea siempre en estado PENDING', async () => {
        Notification.create.mockResolvedValue({ id: 5 })
        const data = { idNotificationType: 1, idCustomer: 2, idLoan: 3, idQuota: null, messageWhatsapp: 'w', messageSms: 's', phone: '987654321', referenceDate: '2026-12-02' }
        expect(await createNotificationRepository({ ...data, idStateNotification: 2 })).toEqual({ id: 5 })
        expect(Notification.create).toHaveBeenCalledWith({ ...data, idStateNotification: 1 })
    })
})
