const { sequelize } = require('../../db/connection')

const checkDatabaseRepository = async () => {
    await sequelize.authenticate()
    return true
}

module.exports = checkDatabaseRepository
