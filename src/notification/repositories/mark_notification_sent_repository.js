const Notification = require('../db/notification_model')
const { idNotificationStates } = require('../../utils/core/default_values')

const markNotificationSentRepository = async ({ id, channel, sentAt }) => {
    const notification = await Notification.findByPk(id)
    if (!notification) return null
    return notification.update({ idStateNotification: idNotificationStates.SENT, channel, sentAt })
}

module.exports = markNotificationSentRepository
