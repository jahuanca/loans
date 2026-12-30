const { logger } = require('./winston')

const SHUTDOWN_TIMEOUT_MS = 8000

/**
 * Docker manda SIGTERM al detener el contenedor. Se terminan las peticiones en curso,
 * se cierra la BD y se sale. Si algo se cuelga, se sale igual a los 8 s
 * (Docker mata el proceso a los 10 s).
 */
const setGracefulShutdown = ({ server, closeConnection, exit = process.exit }) => {
    let closing = false

    const shutdown = (signal) => {
        if (closing) return
        closing = true
        logger.info(`${signal} recibido, cerrando el servidor`)

        setTimeout(() => exit(1), SHUTDOWN_TIMEOUT_MS).unref()

        server.close(async () => {
            try {
                await closeConnection()
            } catch (error) {
                logger.error(`No se pudo cerrar la BD: ${error.message}`)
            }
            exit(0)
        })
    }

    process.on('SIGTERM', shutdown)
    process.on('SIGINT', shutdown)
    return shutdown
}

module.exports = { setGracefulShutdown }
