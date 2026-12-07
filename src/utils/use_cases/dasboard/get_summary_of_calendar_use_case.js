const { getSummaryOfCalendarRepository } = require("../../repositories/dashboard");

const getSummaryOfCalendarUseCaseExecute = ({ idAssignedRecoveryAgent } = {}) => getSummaryOfCalendarRepository({
    idAssignedRecoveryAgent,
})

module.exports = getSummaryOfCalendarUseCaseExecute
