jest.mock('../../../src/notification/db/notification_model', () => ({ findByPk: jest.fn() }))
const Notification = require('../../../src/notification/db/notification_model')
const updateNotificationRepository = require('../../../src/notification/repositories/update_notification_repository')

describe('updateNotificationRepository', () => {
    afterEach(() => jest.clearAllMocks())
    test('busca por pk, actualiza y devuelve el registro', async () => {
        const row = { update: jest.fn().mockResolvedValue('updated') }
        Notification.findByPk.mockResolvedValue(row)
        const result = await updateNotificationRepository({ id: 4, values: { messageSms: 'n' } })
        expect(Notification.findByPk).toHaveBeenCalledWith(4)
        expect(row.update).toHaveBeenCalledWith({ messageSms: 'n' })
        expect(result).toBe('updated')
    })
})
