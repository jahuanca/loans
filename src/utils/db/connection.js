const Sequelize = require('sequelize');
const { errorConnectionString } = require('../core/strings');
const { logger } = require('../core/winston');
const { getSslOptions } = require('./ssl_options');
const {
    hostDatabase,
    databaseName,
    usernameDatabase,
    passwordDatabase,
    dialectDatabase,
} = process.env

const sequelize = new Sequelize(databaseName, usernameDatabase, passwordDatabase, {
    host: hostDatabase,
    dialect: dialectDatabase,
    logging: false,
    ...getSslOptions(),
    define: {
        underscore: true,
    }
})

const startConnection = async () => {
    try {
        await sequelize.authenticate()
    } catch (error) {
        logger.error(`${errorConnectionString} ${error.message}`)
    }
};

const closeConnection = async () => await sequelize.close();

module.exports = {
    startConnection,
    closeConnection,
    sequelize,
}