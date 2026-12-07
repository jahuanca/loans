const { getLoansRepository } = require("./../../repositories");

const getLoansUseCaseExecute = ({
        idCustomer,
        idStateLoan,
        idAssignedRecoveryAgent,
    })=> getLoansRepository({
        idCustomer,
        idStateLoan,
        idAssignedRecoveryAgent,
    })

module.exports = getLoansUseCaseExecute
