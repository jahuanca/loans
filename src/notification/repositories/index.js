const getNotificationTypeByCodeRepository = require('./get_notification_type_by_code_repository')
const createNotificationRepository = require('./create_notification_repository')
const updateNotificationRepository = require('./update_notification_repository')
const getQuotaNotificationRepository = require('./get_quota_notification_repository')
const getNotificationsRepository = require('./get_notifications_repository')
const getNotificationRepository = require('./get_notification_repository')
const markNotificationSentRepository = require('./mark_notification_sent_repository')
const getLoanForNotificationRepository = require('./get_loan_for_notification_repository')
const getQuotaForNotificationRepository = require('./get_quota_for_notification_repository')
const getPendingQuotasForNotificationRepository = require('./get_pending_quotas_for_notification_repository')
const deletePendingQuotaRemindersRepository = require('./delete_pending_quota_reminders_repository')

module.exports = {
    getNotificationTypeByCodeRepository,
    createNotificationRepository,
    updateNotificationRepository,
    getQuotaNotificationRepository,
    getNotificationsRepository,
    getNotificationRepository,
    markNotificationSentRepository,
    getLoanForNotificationRepository,
    getQuotaForNotificationRepository,
    getPendingQuotasForNotificationRepository,
    deletePendingQuotaRemindersRepository,
}
