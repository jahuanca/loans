jest.mock('../../../src/utils/db/connection', () => ({
    sequelize: { authenticate: jest.fn() },
}))

const { sequelize } = require('../../../src/utils/db/connection')
const { checkDatabaseRepository } = require('../../../src/utils/repositories/health')

describe('checkDatabaseRepository', () => {
    beforeEach(() => jest.clearAllMocks())

    it('devuelve true si la BD responde', async () => {
        sequelize.authenticate.mockResolvedValue()
        await expect(checkDatabaseRepository()).resolves.toBe(true)
    })

    it('propaga el error si la BD no responde', async () => {
        sequelize.authenticate.mockRejectedValue(new Error('ECONNREFUSED'))
        await expect(checkDatabaseRepository()).rejects.toThrow('ECONNREFUSED')
    })
})
