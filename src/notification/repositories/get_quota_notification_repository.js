const Notification = require('../db/notification_model')

const getQuotaNotificationRepository = async ({ idQuota, idNotificationType }) => {
    return Notification.findOne({ where: { idQuota, idNotificationType } })
}

module.exports = getQuotaNotificationRepository
