const notificationRoutes = require('./routes/notification_routes')
const { startNotificationJob, runDailyNotifications } = require('./core/notification_job')

const setModuleNotification = (server) => {
    server.use('/notification', notificationRoutes)
    if (process.env.NODE_ENV !== 'test') {
        startNotificationJob()
        // Catch-up: si el servidor estaba apagado a las 7:00, genera los avisos del dia al arrancar.
        // runDailyNotifications nunca rechaza; es idempotente (no duplica avisos ya creados).
        runDailyNotifications()
    }
}

module.exports = setModuleNotification
