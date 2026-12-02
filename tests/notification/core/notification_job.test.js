jest.mock('cron', () => ({ CronJob: { from: jest.fn(() => ({ stop: jest.fn() })) } }))
jest.mock('../../../src/notification/use_cases', () => ({
    generateDailyNotificationsUseCaseExecute: jest.fn(),
}))
jest.mock('../../../src/utils/core/winston', () => ({
    logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn() },
}))

const { CronJob } = require('cron')
const { logger } = require('../../../src/utils/core/winston')
const { generateDailyNotificationsUseCaseExecute } = require('../../../src/notification/use_cases')
const { startNotificationJob, runDailyNotifications } = require('../../../src/notification/core/notification_job')

describe('notification_job', () => {
    beforeEach(() => jest.clearAllMocks())

    it('startNotificationJob crea el cron a las 7:00 America/Lima', () => {
        const job = startNotificationJob()
        expect(CronJob.from).toHaveBeenCalledWith(
            expect.objectContaining({
                cronTime: '0 7 * * *',
                timeZone: 'America/Lima',
                start: true,
                onTick: runDailyNotifications,
            })
        )
        expect(job).toBeDefined()
    })

    it('runDailyNotifications llama al use case', async () => {
        generateDailyNotificationsUseCaseExecute.mockResolvedValue({ created: 0, updated: 0, skipped: 0, failed: 0 })
        await runDailyNotifications()
        expect(generateDailyNotificationsUseCaseExecute).toHaveBeenCalledWith({})
    })

    it('runDailyNotifications no rechaza si el use case falla y loguea el error', async () => {
        generateDailyNotificationsUseCaseExecute.mockRejectedValue(new Error('boom'))
        await expect(runDailyNotifications()).resolves.toBeUndefined()
        expect(logger.error).toHaveBeenCalled()
    })
})
