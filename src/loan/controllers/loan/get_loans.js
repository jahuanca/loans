const { getPromise } = require("./../../../utils/core/helpers")
const {
    getLoansUseCaseExecute
} = require("./../../use_cases/")

const getLoansController = async (req, res, next)=> {
    const {
        idCustomer,
        idStateLoan,
    } = req.query
    // Ya validado por recoveryAgentQueryValidation: numero o undefined.
    const { idAssignedRecoveryAgent } = req.valueQuery || {}
    const [err, loans] = await getPromise(getLoansUseCaseExecute({
        idCustomer,
        idStateLoan,
        idAssignedRecoveryAgent,
    }))
    if (err) {
        return next(err)
    }
    return res.status(200).json(loans)
}

module.exports = getLoansController
