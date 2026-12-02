const { getNotificationRepository } = require('../repositories')

const getNotificationUseCaseExecute = async ({ id }) => {
    return getNotificationRepository({ id })
}

module.exports = getNotificationUseCaseExecute
