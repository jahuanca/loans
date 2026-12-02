jest.mock('../../../src/notification/db/notification_model', () => ({ findOne: jest.fn() }))
const Notification = require('../../../src/notification/db/notification_model')
const getQuotaNotificationRepository = require('../../../src/notification/repositories/get_quota_notification_repository')

describe('getQuotaNotificationRepository', () => {
    afterEach(() => jest.clearAllMocks())
    test('busca por cuota y tipo', async () => {
        Notification.findOne.mockResolvedValue(null)
        expect(await getQuotaNotificationRepository({ idQuota: 7, idNotificationType: 2 })).toBeNull()
        expect(Notification.findOne).toHaveBeenCalledWith({ where: { idQuota: 7, idNotificationType: 2 } })
    })
})
