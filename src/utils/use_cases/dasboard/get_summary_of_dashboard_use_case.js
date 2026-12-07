const { getSummaryOfDashboardRepository } = require("../../repositories/dashboard");

const getSummaryOfDashboardUseCaseExecute = ({ idAssignedRecoveryAgent } = {}) =>
    getSummaryOfDashboardRepository({ idAssignedRecoveryAgent })

module.exports = getSummaryOfDashboardUseCaseExecute