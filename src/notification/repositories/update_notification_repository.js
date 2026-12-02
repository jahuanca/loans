const Notification = require('../db/notification_model')

const updateNotificationRepository = async ({ id, values }) => {
    const notification = await Notification.findByPk(id)
    return notification.update(values)
}

module.exports = updateNotificationRepository
