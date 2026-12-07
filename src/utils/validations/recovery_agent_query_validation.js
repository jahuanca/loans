const Joi = require("joi")
const { joiId } = require("./joi_values")
const validateQuery = require("./query_validation")

// Filtro opcional por agente recaudador asignado al cliente.
// - Un solo id entero positivo: '3,5' o un id repetido responden 400.
// - Vacio ('?idAssignedRecoveryAgent=') se trata como si no llegara.
// - unknown(true): los demas query params de cada endpoint pasan sin cambios.
const squemaRecoveryAgentQuery = Joi.object({
    idAssignedRecoveryAgent: joiId.positive().empty(''),
}).unknown(true)

const recoveryAgentQueryValidation = (req, res, next) => validateQuery(req, res, next, squemaRecoveryAgentQuery)

module.exports = {
    squemaRecoveryAgentQuery,
    recoveryAgentQueryValidation,
}
