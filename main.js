const app = require('./src/app.js')
const { successServerString } = require('./src/utils/core/strings.js')
const { logger } = require('./src/utils/core/winston.js')
const { closeConnection } = require('./src/utils/db/connection.js')
const { setGracefulShutdown } = require('./src/utils/core/graceful_shutdown.js')
const {
    port = 3000
} = process.env

const server = app.listen(port, () => {
    logger.info(successServerString.concat(port))
    console.log(successServerString.concat(port))
})

setGracefulShutdown({ server, closeConnection })
