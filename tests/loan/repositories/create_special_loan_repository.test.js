// Factories en jest.mock: evitan cargar Sequelize y la conexion real.
jest.mock('../../../src/loan/db/loan_model', () => ({ create: jest.fn() }))
jest.mock('../../../src/loan/db/capital_movements_model', () => ({ create: jest.fn() }))
jest.mock('../../../src/quota/db/quota_model', () => ({ create: jest.fn() }))
jest.mock('../../../src/utils/db/connection', () => ({
    sequelize: { transaction: jest.fn((callback) => callback('t')) },
}))
jest.mock('../../../src/utils/core/winston', () => ({ logger: { info: jest.fn(), error: jest.fn() } }))

const Loan = require('../../../src/loan/db/loan_model')
const Quota = require('../../../src/quota/db/quota_model')
const createSpecialLoanRepository = require('../../../src/loan/repositories/loan/create_special_loan_repository')

describe('Create Special Loan repository', () => {
    afterEach(() => jest.clearAllMocks())

    const baseParams = {
        idCustomer: 10,
        idUser: 1,
        idPaymentFrequency: 5,
        idPaymentMethod: 1,
        amount: 200,
        percentage: 10,
        ganancy: 20,
        numberOfInstallments: 1,
        daysBetweenInstallments: 10,
    }

    test('Inicio el 03 con 10 dias: la cuota vence el 13 (no el 12)', async () => {
        Loan.create.mockResolvedValue({ id: 51, dataValues: { id: 51 } })

        await createSpecialLoanRepository({ ...baseParams, startDate: '2026-12-03T00:00:00.000Z' })

        expect(Quota.create).toHaveBeenCalledTimes(1)
        expect(Quota.create.mock.calls[0][0]).toEqual(expect.objectContaining({
            dateToPay: '2026-12-13',
            isLast: true,
        }))
    })

    test('Varias cuotas: cada una suma daysBetweenInstallments', async () => {
        Loan.create.mockResolvedValue({ id: 52, dataValues: { id: 52 } })

        await createSpecialLoanRepository({
            ...baseParams,
            startDate: '2026-12-03T05:00:00.000Z',
            numberOfInstallments: 3,
            daysBetweenInstallments: 7,
        })

        const dates = Quota.create.mock.calls.map(([quota]) => quota.dateToPay)
        expect(dates).toEqual(['2026-12-10', '2026-12-17', '2026-12-24'])
    })

    test('Registra el usuario de la operacion para la auditoria', async () => {
        Loan.create.mockResolvedValue({ id: 53, dataValues: { id: 53 } })

        await createSpecialLoanRepository({ ...baseParams, startDate: '2026-12-03' })

        expect(Loan.create).toHaveBeenCalledWith(
            expect.objectContaining({ idUserOfOperation: 1, descriptionOperation: 'CREATE_SPECIAL_LOAN' }),
            { transaction: 't' },
        )
    })
})
