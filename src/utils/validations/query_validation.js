const { ErrorServer } = require("../core/error/errors")
const { logger } = require("../core/winston")

// Valida req.query (validateSquema solo mira req.body).
// Si falla responde 400 por el handler global; si pasa, deja los valores
// convertidos por Joi (p. ej. '3' -> 3) en req.valueQuery.
const validateQuery = (req, res, next, squema) => {
    const { value, error } = squema.validate(req.query)
    if (error) {
        const { details } = error
        logger.warn({ message: 'Error al validar query', details })
        return next(new ErrorServer(400, 'Parametros de consulta invalidos'))
    }

    req.valueQuery = value
    next()
}

module.exports = validateQuery
