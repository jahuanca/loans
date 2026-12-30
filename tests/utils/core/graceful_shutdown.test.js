jest.mock('../../../src/utils/core/winston', () => ({
    logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn() },
}))

const { setGracefulShutdown } = require('../../../src/utils/core/graceful_shutdown')

describe('setGracefulShutdown', () => {
    let on

    beforeEach(() => {
        jest.useFakeTimers()
        on = jest.spyOn(process, 'on').mockImplementation(() => process)
    })
    afterEach(() => {
        on.mockRestore()
        jest.useRealTimers()
    })

    it('cierra el servidor y la BD una sola vez y sale con 0', async () => {
        const server = { close: jest.fn((callback) => callback()) }
        const closeConnection = jest.fn().mockResolvedValue()
        const exit = jest.fn()
        const shutdown = setGracefulShutdown({ server, closeConnection, exit })

        shutdown('SIGTERM')
        shutdown('SIGTERM')
        await Promise.resolve()
        await Promise.resolve()

        expect(on.mock.calls.map(([signal]) => signal)).toEqual(['SIGTERM', 'SIGINT'])
        expect(server.close).toHaveBeenCalledTimes(1)
        expect(closeConnection).toHaveBeenCalledTimes(1)
        expect(exit).toHaveBeenCalledWith(0)
    })

    it('sale con 1 si el cierre se cuelga', () => {
        const exit = jest.fn()
        setGracefulShutdown({ server: { close: jest.fn() }, closeConnection: jest.fn(), exit })('SIGTERM')
        jest.advanceTimersByTime(8000)
        expect(exit).toHaveBeenCalledWith(1)
    })
})
