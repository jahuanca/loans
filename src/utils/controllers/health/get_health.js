const { getPromise } = require('../../core/helpers')
const getHealthUseCaseExecute = require('../../use_cases/health/get_health_use_case')

// Ruta publica: ante un fallo solo responde el estado, nunca el detalle del error.
const getHealthController = async (req, res) => {
    const [err, health] = await getPromise(getHealthUseCaseExecute({
        checkDatabase: req.query.db === '1',
    }))
    if (err) return res.status(503).json({ status: 'error' })
    return res.status(200).json(health)
}

module.exports = getHealthController
