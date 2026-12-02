const Notification = require('../db/notification_model')
const { idNotificationStates } = require('../../utils/core/default_values')

const createNotificationRepository = async ({ idNotificationType, idCustomer, idLoan, idQuota, messageWhatsapp, messageSms, phone, referenceDate }) => {
    return Notification.create({
        idNotificationType,
        idCustomer,
        idLoan,
        idQuota,
        messageWhatsapp,
        messageSms,
        phone,
        referenceDate,
        idStateNotification: idNotificationStates.PENDING,
    })
}

module.exports = createNotificationRepository
