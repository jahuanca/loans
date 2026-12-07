jest.mock('../../../src/utils/repositories/dashboard', () => ({
    getQuotasByDateRepository: jest.fn(),
}))

const { getQuotasByDateRepository } = require('../../../src/utils/repositories/dashboard')
const getQuotasByDateUseCaseExecute = require('../../../src/utils/use_cases/dasboard/get_quotas_by_date_use_case')

describe('Get Quotas By Date use case', () => {
    afterEach(() => jest.clearAllMocks())

    test('Debe pasar todos los filtros, incluido el agente, al repositorio', async () => {
        const quotas = [{ id: 1 }]
        getQuotasByDateRepository.mockResolvedValue(quotas)
        const params = {
            idStateQuota: '1',
            fromDate: '2026-12-01',
            untilDate: '2026-12-07',
            idAssignedRecoveryAgent: 3,
        }

        await expect(getQuotasByDateUseCaseExecute(params)).resolves.toEqual(quotas)
        expect(getQuotasByDateRepository).toHaveBeenCalledWith(params)
    })
})
