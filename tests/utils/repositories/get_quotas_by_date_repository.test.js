jest.mock('../../../src/quota/db/quota_model', () => ({
    findAll: jest.fn(),
}))
jest.mock('../../../src/utils/db/index', () => ({
    models: { Loan: 'LoanModel', Customer: 'CustomerModel' },
}))

const { Op } = require('sequelize')
const Quota = require('../../../src/quota/db/quota_model')
const getQuotasByDateRepository = require('../../../src/utils/repositories/dashboard/get_quotas_by_date_repository')

const lastFindAllOptions = () => Quota.findAll.mock.calls[0][0]

describe('Get Quotas By Date repository', () => {
    beforeEach(() => Quota.findAll.mockResolvedValue([]))
    afterEach(() => jest.clearAllMocks())

    test('Sin agente, el include Loan -> Customer queda igual que en PROD', async () => {
        await getQuotasByDateRepository({ untilDate: '2026-12-07' })

        const options = lastFindAllOptions()
        expect(options.include).toEqual([
            { model: 'LoanModel', include: [{ model: 'CustomerModel', attributes: [] }], attributes: [] },
        ])
    })

    test('Con agente, filtra Customer.idAssignedRecoveryAgent y exige Loan (INNER JOIN)', async () => {
        await getQuotasByDateRepository({ untilDate: '2026-12-07', idAssignedRecoveryAgent: 3 })

        const options = lastFindAllOptions()
        expect(options.include).toEqual([
            {
                model: 'LoanModel',
                required: true,
                include: [{ model: 'CustomerModel', attributes: [], where: { idAssignedRecoveryAgent: 3 } }],
                attributes: [],
            },
        ])
    })

    test('El filtro por agente no altera los demas filtros de la cuota', async () => {
        await getQuotasByDateRepository({
            idStateQuota: '1',
            fromDate: '2026-12-01',
            untilDate: '2026-12-07',
            idAssignedRecoveryAgent: 3,
        })

        const { where } = lastFindAllOptions()
        expect(where.idStateQuota).toBe('1')
        expect(where.dateToPay).toEqual({ [Op.between]: ['2026-12-01', '2026-12-07'] })
        expect(where).not.toHaveProperty('idAssignedRecoveryAgent')
    })
})
