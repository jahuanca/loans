const Notification = require('../db/notification_model')
const NotificationType = require('../db/notification_type_model')
const Customer = require('../../customer/db/customer_model')

const getNotificationRepository = async ({ id }) => {
    return Notification.findByPk(id, {
        include: [
            { model: NotificationType, attributes: ['code', 'name'] },
            { model: Customer, attributes: ['name', 'lastName'] },
        ],
    })
}

module.exports = getNotificationRepository
