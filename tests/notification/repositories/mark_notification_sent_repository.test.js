jest.mock('../../../src/notification/db/notification_model', () => ({ findByPk: jest.fn() }))
const Notification = require('../../../src/notification/db/notification_model')
const markNotificationSentRepository = require('../../../src/notification/repositories/mark_notification_sent_repository')

describe('markNotificationSentRepository', () => {
    afterEach(() => jest.clearAllMocks())
    test('devuelve null si no existe', async () => {
        Notification.findByPk.mockResolvedValue(null)
        expect(await markNotificationSentRepository({ id: 9, channel: 'SMS', sentAt: new Date() })).toBeNull()
    })
    test('marca como SENT con canal y fecha', async () => {
        const sentAt = new Date()
        const row = { update: jest.fn().mockResolvedValue('ok') }
        Notification.findByPk.mockResolvedValue(row)
        expect(await markNotificationSentRepository({ id: 1, channel: 'WHATSAPP', sentAt })).toBe('ok')
        expect(row.update).toHaveBeenCalledWith({ idStateNotification: 2, channel: 'WHATSAPP', sentAt })
    })
})
