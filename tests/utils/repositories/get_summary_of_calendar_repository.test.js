jest.mock('../../../src/quota/db/quota_model', () => ({
    count: jest.fn(),
}))
jest.mock('../../../src/utils/db/index', () => ({
    models: { Loan: 'LoanModel', Customer: 'CustomerModel' },
}))

const { Op } = require('sequelize')
const Quota = require('../../../src/quota/db/quota_model')
const { idOfPendingQuota } = require('../../../src/utils/core/constants')
const getSummaryOfCalendarRepository = require('../../../src/utils/repositories/dashboard/get_summary_of_calendar_repository')

const countOptions = (call) => Quota.count.mock.calls[call][0]

describe('Get Summary Of Calendar repository', () => {
    beforeEach(() => {
        Quota.count
            .mockResolvedValueOnce(4) // overduePayments
            .mockResolvedValueOnce(9) // paymentsOfToday
    })
    afterEach(() => jest.resetAllMocks())

    test('Sin agente, ningun conteo lleva include (misma consulta que PROD)', async () => {
        const summary = await getSummaryOfCalendarRepository()

        expect(summary).toEqual({ overduePayments: 4, paymentsOfToday: 9 })
        expect(Quota.count).toHaveBeenCalledTimes(2)
        expect(countOptions(0).include).toEqual([])
        expect(countOptions(1).include).toEqual([])
    })

    test('Con agente, ambos conteos filtran Customer.idAssignedRecoveryAgent con Loan required', async () => {
        await getSummaryOfCalendarRepository({ idAssignedRecoveryAgent: 3 })

        const expectedInclude = [{
            model: 'LoanModel',
            attributes: [],
            required: true,
            include: [{ model: 'CustomerModel', attributes: [], where: { idAssignedRecoveryAgent: 3 } }],
        }]
        expect(countOptions(0).include).toEqual(expectedInclude)
        expect(countOptions(1).include).toEqual(expectedInclude)
    })

    test('El filtro por agente no altera los where de cada conteo', async () => {
        await getSummaryOfCalendarRepository({ idAssignedRecoveryAgent: 3 })

        const overdueWhere = countOptions(0).where
        expect(overdueWhere.idStateQuota).toBe(idOfPendingQuota)
        expect(overdueWhere.dateToPay).toHaveProperty([Op.lte])
        expect(overdueWhere).not.toHaveProperty('idAssignedRecoveryAgent')

        const weekWhere = countOptions(1).where
        expect(weekWhere.dateToPay).toHaveProperty([Op.between])
        expect(weekWhere).not.toHaveProperty('idStateQuota')
        expect(weekWhere).not.toHaveProperty('idAssignedRecoveryAgent')
    })
})
