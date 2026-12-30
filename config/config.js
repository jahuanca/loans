// Configuracion para sequelize-cli. Lee las mismas variables que src/utils/db/connection.js
const { getSslOptions } = require('../src/utils/db/ssl_options')
const {
    hostDatabase,
    databaseName,
    usernameDatabase,
    passwordDatabase,
    dialectDatabase,
} = process.env

const base = {
    host: hostDatabase,
    database: databaseName,
    username: usernameDatabase,
    password: passwordDatabase,
    dialect: dialectDatabase,
    logging: false,
    ...getSslOptions(),
}

module.exports = {
    development: base,
    test: base,
    production: base,
}
