jest.mock('../../../src/quota/db/quota_model', () => ({ findAll: jest.fn() }))
jest.mock('../../../src/loan/db/loan_model', () => ({ name: 'Loan' }))
jest.mock('../../../src/customer/db/customer_model', () => ({ name: 'Customer' }))
const { Op } = require('sequelize')
const Quota = require('../../../src/quota/db/quota_model')
const Loan = require('../../../src/loan/db/loan_model')
const Customer = require('../../../src/customer/db/customer_model')
const getPendingQuotasForNotificationRepository = require('../../../src/notification/repositories/get_pending_quotas_for_notification_repository')

describe('getPendingQuotasForNotificationRepository', () => {
    afterEach(() => jest.clearAllMocks())
    test('filtra pendientes en rango y prestamos pendientes', async () => {
        Quota.findAll.mockResolvedValue([])
        await getPendingQuotasForNotificationRepository({ fromDate: '2026-11-01', toDate: '2026-12-02' })
        const arg = Quota.findAll.mock.calls[0][0]
        expect(arg.where.idStateQuota).toBe(1)
        expect(arg.where.dateToPay).toEqual({ [Op.between]: ['2026-11-01', '2026-12-02'] })
        expect(arg.include[0].model).toBe(Loan)
        expect(arg.include[0].where).toEqual({ idStateLoan: 1 })
        expect(arg.include[0].required).toBe(true)
        expect(arg.include[0].include).toEqual([{ model: Customer, required: true }])
    })
})
