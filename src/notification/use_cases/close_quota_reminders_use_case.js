const { deletePendingQuotaRemindersRepository } = require('../repositories')
const { logger } = require('../../utils/core/winston')

// Se llama tras pagar una cuota: nunca rechaza para no romper el pago ya registrado.
const closeQuotaRemindersUseCaseExecute = async ({ idQuota }) => {
    try {
        return await deletePendingQuotaRemindersRepository({ idQuota })
    } catch (error) {
        logger.error(`Error cerrando recordatorios de la cuota ${idQuota}: ${error && error.message ? error.message : String(error)}`)
        return null
    }
}

module.exports = closeQuotaRemindersUseCaseExecute
