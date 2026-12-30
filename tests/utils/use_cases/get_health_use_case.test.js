jest.mock('../../../src/utils/repositories/health', () => ({
    checkDatabaseRepository: jest.fn(),
}))

const { checkDatabaseRepository } = require('../../../src/utils/repositories/health')
const getHealthUseCaseExecute = require('../../../src/utils/use_cases/health/get_health_use_case')

describe('getHealthUseCaseExecute', () => {
    beforeEach(() => jest.clearAllMocks())

    it('no consulta la BD por defecto', async () => {
        await expect(getHealthUseCaseExecute()).resolves.toEqual({ status: 'ok' })
        expect(checkDatabaseRepository).not.toHaveBeenCalled()
    })

    it('consulta la BD con checkDatabase', async () => {
        checkDatabaseRepository.mockResolvedValue(true)
        await expect(getHealthUseCaseExecute({ checkDatabase: true })).resolves.toEqual({ status: 'ok' })
        expect(checkDatabaseRepository).toHaveBeenCalledTimes(1)
    })
})
