const { CronJob } = require('cron')
const { generateDailyNotificationsUseCaseExecute } = require('../use_cases')
const { logger } = require('../../utils/core/winston')

const runDailyNotifications = async () => {
    try {
        await generateDailyNotificationsUseCaseExecute({})
    } catch (error) {
        logger.error(`Job diario de notificaciones fallo: ${error && error.message ? error.message : String(error)}`)
    }
}

const startNotificationJob = () => CronJob.from({
    cronTime: '0 7 * * *',
    onTick: runDailyNotifications,
    start: true,
    timeZone: 'America/Lima',
})

module.exports = { startNotificationJob, runDailyNotifications }
