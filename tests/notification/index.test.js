jest.mock('../../src/notification/core/notification_job', () => ({
    startNotificationJob: jest.fn(),
    runDailyNotifications: jest.fn(),
}))
jest.mock('../../src/notification/routes/notification_routes', () => (req, res, next) => next())

const { startNotificationJob, runDailyNotifications } = require('../../src/notification/core/notification_job')
const setModuleNotification = require('../../src/notification')

describe('setModuleNotification', () => {
    const originalEnv = process.env.NODE_ENV
    afterEach(() => {
        process.env.NODE_ENV = originalEnv
        jest.clearAllMocks()
    })

    test('monta las rutas y en NODE_ENV test no arranca el cron ni el catch-up', () => {
        process.env.NODE_ENV = 'test'
        const server = { use: jest.fn() }
        setModuleNotification(server)
        expect(server.use).toHaveBeenCalledWith('/notification', expect.any(Function))
        expect(startNotificationJob).not.toHaveBeenCalled()
        expect(runDailyNotifications).not.toHaveBeenCalled()
    })

    test('fuera de test arranca el cron y ejecuta el catch-up una vez', () => {
        process.env.NODE_ENV = 'production'
        const server = { use: jest.fn() }
        setModuleNotification(server)
        expect(startNotificationJob).toHaveBeenCalledTimes(1)
        expect(runDailyNotifications).toHaveBeenCalledTimes(1)
    })
})
