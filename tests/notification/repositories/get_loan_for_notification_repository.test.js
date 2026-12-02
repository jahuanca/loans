jest.mock('../../../src/loan/db/loan_model', () => ({ findByPk: jest.fn() }))
jest.mock('../../../src/quota/db/quota_model', () => ({ name: 'Quota' }))
jest.mock('../../../src/customer/db/customer_model', () => ({ name: 'Customer' }))
jest.mock('../../../src/utils/db/models/payment_frequency_model', () => ({ name: 'PaymentFrequency' }))
const Loan = require('../../../src/loan/db/loan_model')
const Quota = require('../../../src/quota/db/quota_model')
const Customer = require('../../../src/customer/db/customer_model')
const PaymentFrequency = require('../../../src/utils/db/models/payment_frequency_model')
const getLoanForNotificationRepository = require('../../../src/notification/repositories/get_loan_for_notification_repository')

describe('getLoanForNotificationRepository', () => {
    afterEach(() => jest.clearAllMocks())
    test('incluye cliente, frecuencia y cuotas ordenadas', async () => {
        Loan.findByPk.mockResolvedValue({ id: 3 })
        expect(await getLoanForNotificationRepository({ idLoan: 3 })).toEqual({ id: 3 })
        expect(Loan.findByPk).toHaveBeenCalledWith(3, {
            include: [
                { model: Customer, attributes: ['name', 'lastName', 'phone'] },
                { model: PaymentFrequency, attributes: ['name'] },
                { model: Quota },
            ],
            order: [[Quota, 'dateToPay', 'ASC']],
        })
    })
    test('null si no existe', async () => {
        Loan.findByPk.mockResolvedValue(null)
        expect(await getLoanForNotificationRepository({ idLoan: 1 })).toBeNull()
    })
})
