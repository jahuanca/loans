const { checkDatabaseRepository } = require('../../repositories/health')

const getHealthUseCaseExecute = async ({ checkDatabase = false } = {}) => {
    if (checkDatabase) await checkDatabaseRepository()
    return { status: 'ok' }
}

module.exports = getHealthUseCaseExecute
