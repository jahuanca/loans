jest.mock('../../../src/notification/db/notification_model', () => ({ destroy: jest.fn() }))
jest.mock('../../../src/notification/db/notification_type_model', () => ({ findAll: jest.fn() }))
const Notification = require('../../../src/notification/db/notification_model')
const NotificationType = require('../../../src/notification/db/notification_type_model')
const deletePendingQuotaRemindersRepository = require('../../../src/notification/repositories/delete_pending_quota_reminders_repository')

describe('deletePendingQuotaRemindersRepository', () => {
    afterEach(() => jest.clearAllMocks())

    test('busca los tipos de recordatorio de cuota y borra solo los PENDING de la cuota', async () => {
        NotificationType.findAll.mockResolvedValue([{ id: 4 }, { id: 5 }, { id: 6 }])
        Notification.destroy.mockResolvedValue(2)

        const result = await deletePendingQuotaRemindersRepository({ idQuota: 7 })

        expect(NotificationType.findAll).toHaveBeenCalledWith({
            where: { code: ['QUOTA_DUE_TOMORROW', 'QUOTA_DUE_TODAY', 'QUOTA_OVERDUE'] },
            attributes: ['id'],
        })
        expect(Notification.destroy).toHaveBeenCalledWith({
            where: { idQuota: 7, idStateNotification: 1, idNotificationType: [4, 5, 6] },
        })
        expect(result).toBe(2)
    })

    test('si no hay tipos sembrados no borra nada y devuelve 0', async () => {
        NotificationType.findAll.mockResolvedValue([])
        expect(await deletePendingQuotaRemindersRepository({ idQuota: 7 })).toBe(0)
        expect(Notification.destroy).not.toHaveBeenCalled()
    })
})
