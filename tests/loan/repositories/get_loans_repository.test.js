// Simulamos utils/db (no cargamos Sequelize) y la cache en memoria.
jest.mock('../../../src/utils/db', () => ({
    models: {
        Loan: { findAll: jest.fn() },
        PaymentFrequency: { name: 'PaymentFrequency' },
        PaymentMethod: { name: 'PaymentMethod' },
        Customer: { name: 'Customer' },
    },
}))
jest.mock('../../../src/utils/core/node_cache', () => ({ localNodeCache: { get: jest.fn() } }))
jest.mock('../../../src/loan/db/loan_model', () => ({}))
jest.mock('../../../src/user/db/user_model', () => ({}))
jest.mock('../../../src/utils/db/models/payment_frequency_model', () => ({}))
jest.mock('../../../src/utils/db/models/payment_method_model', () => ({}))
jest.mock('../../../src/customer/db/customer_model', () => ({}))

const { models } = require('../../../src/utils/db')
const { localNodeCache } = require('../../../src/utils/core/node_cache')
const getLoansRepository = require('../../../src/loan/repositories/loan/get_loans_repository')

describe('getLoansRepository', () => {
    afterEach(() => jest.clearAllMocks())

    test('sin filtro: misma consulta que antes (include de Customer sin where)', async () => {
        localNodeCache.get.mockReturnValue(undefined)
        models.Loan.findAll.mockResolvedValue([{ id: 1 }])

        const result = await getLoansRepository({})

        expect(result).toEqual([{ id: 1 }])
        expect(models.Loan.findAll).toHaveBeenCalledWith({
            include: [
                { model: models.PaymentFrequency },
                { model: models.PaymentMethod },
                { model: models.Customer },
            ],
            order: [['startDate', 'DESC']],
            where: {},
            raw: true,
            nest: true,
        })
    })

    test('sin filtro y con cache: devuelve la cache (comportamiento actual)', async () => {
        localNodeCache.get.mockReturnValue([{ id: 9 }])

        const result = await getLoansRepository({})

        expect(result).toEqual([{ id: 9 }])
        expect(models.Loan.findAll).not.toHaveBeenCalled()
    })

    test('con idAssignedRecoveryAgent: filtra por Customer y combina con idStateLoan', async () => {
        localNodeCache.get.mockReturnValue(undefined)
        models.Loan.findAll.mockResolvedValue([])

        await getLoansRepository({ idAssignedRecoveryAgent: 3, idStateLoan: '1' })

        const arg = models.Loan.findAll.mock.calls[0][0]
        expect(arg.where).toEqual({ idStateLoan: '1' })
        expect(arg.include[2]).toEqual({ model: models.Customer, where: { idAssignedRecoveryAgent: 3 } })
    })

    test('con idAssignedRecoveryAgent se salta la cache LOANS_KEY', async () => {
        localNodeCache.get.mockReturnValue([{ id: 9 }])
        models.Loan.findAll.mockResolvedValue([{ id: 2 }])

        const result = await getLoansRepository({ idAssignedRecoveryAgent: 3 })

        expect(result).toEqual([{ id: 2 }])
        expect(models.Loan.findAll).toHaveBeenCalledTimes(1)
    })
})
