const Joi = require('joi')
const { logger } = require('../../utils/core/winston')
const { joiId } = require('../../utils/validations/joi_values')
const validateSquema = require('../../utils/validations/validation')
const { todayInLima } = require('../core/notification_text')
const {
    notificationTypeCodes,
    idNotificationStates,
    notificationChannels,
} = require('../../utils/core/default_values')

const squemaGetAll = Joi.object({
    idStateNotification: Joi.number().valid(...Object.values(idNotificationStates)),
    code: Joi.string().valid(...Object.values(notificationTypeCodes)),
    idCustomer: joiId,
    // Cadenas YYYY-MM-DD sin convertir a Date: la columna es DATEONLY y un Date dependeria de la zona horaria del servidor.
    dateFrom: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/),
    dateTo: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/),
})

const squemaMarkSent = Joi.object({
    id: joiId.required(),
    channel: Joi.string().valid(...Object.values(notificationChannels)).required(),
})

// Fecha de calendario real (rechaza 2026-13-45 o 2026-02-30) y no posterior a hoy en Lima.
const joiPastOrTodayDate = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).custom((value, helpers) => {
    const [year, month, day] = value.split('-').map(Number)
    const parsed = new Date(Date.UTC(year, month - 1, day))
    const isRealDate = parsed.getUTCFullYear() === year
        && parsed.getUTCMonth() === month - 1
        && parsed.getUTCDate() === day
    if (!isRealDate) return helpers.error('any.invalid')
    if (value > todayInLima()) return helpers.error('any.invalid')
    return value
})

const squemaGenerateDaily = Joi.object({
    date: joiPastOrTodayDate,
})

// validateSquema solo valida req.body; este es el equivalente para req.query,
// con el mismo comportamiento ante errores (500 'Error in validation').
const validateQuerySquema = (req, res, next, squema) => {
    const { value, error } = squema.validate(req.query)
    if (error) {
        logger.warn('Error al validar query de notification', { details: error.details })
        return res.status(500).json({ message: 'Error in validation' })
    }
    value.idUser = req.idUser
    req.value = value
    next()
}

const getNotificationsValidation = (req, res, next) => validateQuerySquema(req, res, next, squemaGetAll)
const markNotificationSentValidation = (req, res, next) => validateSquema(req, res, next, squemaMarkSent)
const generateDailyNotificationsValidation = (req, res, next) => validateSquema(req, res, next, squemaGenerateDaily)

module.exports = {
    getNotificationsValidation,
    markNotificationSentValidation,
    generateDailyNotificationsValidation,
}
