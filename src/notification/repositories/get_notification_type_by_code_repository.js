const NotificationType = require('../db/notification_type_model')

const getNotificationTypeByCodeRepository = async ({ code }) => {
    return NotificationType.findOne({ where: { code } })
}

module.exports = getNotificationTypeByCodeRepository
