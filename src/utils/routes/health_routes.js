const { Router } = require('express')
const { getHealthController } = require('../controllers/health')

const healthRoutes = Router()

// GET /health: el proceso responde. GET /health?db=1: ademas, la BD responde.
healthRoutes.get('/health', getHealthController)

module.exports = healthRoutes
