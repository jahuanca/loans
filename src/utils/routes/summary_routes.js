
const express = require('express')
const summaryRoutes = express.Router()
const { 
    getSummaryOfDashboardController, 
    getSummaryOfCalendarController,
    getSummaryMonthsController,
    getQuotasByDateController,
    getNextRenewalController,
    getInjectionsController,
    getCustomersWithoutLoanController,
} = require('../controllers/dashboard')
const { recoveryAgentQueryValidation } = require('../validations/recovery_agent_query_validation')


summaryRoutes.get('/summary-of-dashboard', recoveryAgentQueryValidation, getSummaryOfDashboardController)
summaryRoutes.get('/summary-of-calendar', recoveryAgentQueryValidation, getSummaryOfCalendarController)
summaryRoutes.get('/quotasOfDate', recoveryAgentQueryValidation, getQuotasByDateController)
summaryRoutes.get('/summary-months', getSummaryMonthsController)
summaryRoutes.get('/injections', getInjectionsController)
summaryRoutes.get('/customers-without-loan', getCustomersWithoutLoanController)
summaryRoutes.get('/next-renewal', getNextRenewalController)
summaryRoutes.get('/customer-without-loan', getCustomersWithoutLoanController)

module.exports = summaryRoutes