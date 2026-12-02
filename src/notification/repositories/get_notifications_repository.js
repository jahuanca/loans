const { Op } = require('sequelize')
const Notification = require('../db/notification_model')
const NotificationType = require('../db/notification_type_model')
const Customer = require('../../customer/db/customer_model')

const getNotificationsRepository = async ({ idStateNotification, code, idCustomer, dateFrom, dateTo }) => {
    const where = {}
    if (idStateNotification) where.idStateNotification = idStateNotification
    if (idCustomer) where.idCustomer = idCustomer
    if (dateFrom || dateTo) {
        where.referenceDate = {}
        if (dateFrom) where.referenceDate[Op.gte] = dateFrom
        if (dateTo) where.referenceDate[Op.lte] = dateTo
    }

    const typeInclude = { model: NotificationType, attributes: ['code', 'name'] }
    if (code) {
        typeInclude.where = { code }
        typeInclude.required = true
    }

    return Notification.findAll({
        where,
        include: [typeInclude, { model: Customer, attributes: ['name', 'lastName'] }],
        order: [['referenceDate', 'DESC'], ['id', 'DESC']],
    })
}

module.exports = getNotificationsRepository
