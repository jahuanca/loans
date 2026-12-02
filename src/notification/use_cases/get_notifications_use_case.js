const { getNotificationsRepository } = require('../repositories')

const getNotificationsUseCaseExecute = async ({ idStateNotification, code, idCustomer, dateFrom, dateTo } = {}) => {
    return getNotificationsRepository({ idStateNotification, code, idCustomer, dateFrom, dateTo })
}

module.exports = getNotificationsUseCaseExecute
