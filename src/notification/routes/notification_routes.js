const { Router } = require('express')
const {
    getNotificationsController,
    getNotificationController,
    markNotificationSentController,
    generateDailyNotificationsController,
} = require('../controllers')
const {
    getNotificationsValidation,
    markNotificationSentValidation,
    generateDailyNotificationsValidation,
} = require('../validations/notification_validation')
const { actionUser } = require('../../utils/core/action_user_middleware')
const { defaultActions } = require('../../utils/core/default_values')

const notificationRoutes = Router()

notificationRoutes.get('/', actionUser(defaultActions.NOTIFICATION_GET_ALL), getNotificationsValidation, getNotificationsController)
notificationRoutes.get('/id/:id', actionUser(defaultActions.NOTIFICATION_GET_ALL), getNotificationController)
notificationRoutes.put('/sent', actionUser(defaultActions.NOTIFICATION_UPDATE), markNotificationSentValidation, markNotificationSentController)
notificationRoutes.post('/generate-daily', actionUser(defaultActions.NOTIFICATION_GENERATE), generateDailyNotificationsValidation, generateDailyNotificationsController)

module.exports = notificationRoutes
