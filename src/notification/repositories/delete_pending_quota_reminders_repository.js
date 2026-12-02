const Notification = require('../db/notification_model')
const NotificationType = require('../db/notification_type_model')
const { notificationTypeCodes, idNotificationStates } = require('../../utils/core/default_values')

// Borrado logico (paranoid) de los recordatorios de cuota aun PENDING; los SENT se conservan.
const deletePendingQuotaRemindersRepository = async ({ idQuota }) => {
    const types = await NotificationType.findAll({
        where: {
            code: [
                notificationTypeCodes.QUOTA_DUE_TOMORROW,
                notificationTypeCodes.QUOTA_DUE_TODAY,
                notificationTypeCodes.QUOTA_OVERDUE,
            ],
        },
        attributes: ['id'],
    })
    const ids = types.map((type) => type.id)
    if (ids.length === 0) return 0
    return Notification.destroy({
        where: { idQuota, idStateNotification: idNotificationStates.PENDING, idNotificationType: ids },
    })
}

module.exports = deletePendingQuotaRemindersRepository
