const { markNotificationSentRepository } = require('../repositories')

// Llamarlo otra vez sobre la misma notificacion = reenvio (actualiza channel y sentAt).
const markNotificationSentUseCaseExecute = async ({ id, channel }) => {
    return markNotificationSentRepository({ id, channel, sentAt: new Date() })
}

module.exports = markNotificationSentUseCaseExecute
