jest.mock('../../../src/quota/db/quota_model', () => ({ findByPk: jest.fn() }))
jest.mock('../../../src/loan/db/loan_model', () => ({ name: 'Loan' }))
jest.mock('../../../src/customer/db/customer_model', () => ({ name: 'Customer' }))
const Quota = require('../../../src/quota/db/quota_model')
const Loan = require('../../../src/loan/db/loan_model')
const Customer = require('../../../src/customer/db/customer_model')
const getQuotaForNotificationRepository = require('../../../src/notification/repositories/get_quota_for_notification_repository')

describe('getQuotaForNotificationRepository', () => {
    afterEach(() => jest.clearAllMocks())
    test('incluye Loan -> Customer', async () => {
        Quota.findByPk.mockResolvedValue({ id: 8 })
        expect(await getQuotaForNotificationRepository({ idQuota: 8 })).toEqual({ id: 8 })
        expect(Quota.findByPk).toHaveBeenCalledWith(8, {
            include: [{ model: Loan, include: [{ model: Customer }] }],
        })
    })
    test('null si no existe', async () => {
        Quota.findByPk.mockResolvedValue(null)
        expect(await getQuotaForNotificationRepository({ idQuota: 1 })).toBeNull()
    })
})
