const getNotificationsController = require('./get_notifications')
const getNotificationController = require('./get_notification')
const markNotificationSentController = require('./mark_notification_sent')
const generateDailyNotificationsController = require('./generate_daily_notifications')

module.exports = {
    getNotificationsController,
    getNotificationController,
    markNotificationSentController,
    generateDailyNotificationsController,
}
