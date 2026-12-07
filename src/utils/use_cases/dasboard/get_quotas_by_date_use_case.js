const { getQuotasByDateRepository } = require("./../../repositories/dashboard");

const getQuotasUseCaseExecute = ({
    idStateQuota,
    fromDate,
    untilDate,
    idAssignedRecoveryAgent,
})=> getQuotasByDateRepository({
    idStateQuota,
    fromDate,
    untilDate,
    idAssignedRecoveryAgent,
})

module.exports = getQuotasUseCaseExecute