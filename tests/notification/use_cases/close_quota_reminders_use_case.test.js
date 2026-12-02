jest.mock('../../../src/notification/repositories', () => ({
    deletePendingQuotaRemindersRepository: jest.fn(),
}))
jest.mock('../../../src/utils/core/winston', () => ({
    logger: { error: jest.fn(), info: jest.fn(), warn: jest.fn() },
}))

const { deletePendingQuotaRemindersRepository } = require('../../../src/notification/repositories')
const { logger } = require('../../../src/utils/core/winston')
const execute = require('../../../src/notification/use_cases/close_quota_reminders_use_case')

describe('closeQuotaRemindersUseCaseExecute', () => {
    afterEach(() => jest.clearAllMocks())

    test('llama al repositorio con la cuota y devuelve la cantidad borrada', async () => {
        deletePendingQuotaRemindersRepository.mockResolvedValue(2)
        expect(await execute({ idQuota: 5 })).toBe(2)
        expect(deletePendingQuotaRemindersRepository).toHaveBeenCalledWith({ idQuota: 5 })
    })

    test('nunca rechaza: ante un error registra y devuelve null', async () => {
        deletePendingQuotaRemindersRepository.mockRejectedValue(new Error('db caida'))
        await expect(execute({ idQuota: 5 })).resolves.toBeNull()
        expect(logger.error).toHaveBeenCalledWith(expect.stringContaining('db caida'))
    })
})
