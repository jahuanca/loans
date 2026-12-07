const { Router } = require("express");
const {
    getLoansController,
    validateLoanController,
    createLoanController,
    createSpecialLoanController,
    updateLoanController,
    deleteLoanController,
    getLoanController,
} = require("../controllers");
const { recoveryAgentQueryValidation } = require("../../utils/validations/recovery_agent_query_validation");

const loanRoutes = Router()

loanRoutes.get('/', recoveryAgentQueryValidation, getLoansController)
loanRoutes.get('/id/:id', getLoanController)
loanRoutes.post('/validate', validateLoanController)
loanRoutes.post('/create', createLoanController)
loanRoutes.post('/create-special', createSpecialLoanController)
loanRoutes.put('/update', updateLoanController)
loanRoutes.delete('/delete/:id', deleteLoanController)

module.exports = loanRoutes
