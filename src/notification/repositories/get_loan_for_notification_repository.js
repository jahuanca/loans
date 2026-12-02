const Loan = require('../../loan/db/loan_model')
const Quota = require('../../quota/db/quota_model')
const Customer = require('../../customer/db/customer_model')
const PaymentFrequency = require('../../utils/db/models/payment_frequency_model')

const getLoanForNotificationRepository = async ({ idLoan }) => {
    return Loan.findByPk(idLoan, {
        include: [
            { model: Customer, attributes: ['name', 'lastName', 'phone'] },
            { model: PaymentFrequency, attributes: ['name'] },
            { model: Quota },
        ],
        order: [[Quota, 'dateToPay', 'ASC']],
    })
}

module.exports = getLoanForNotificationRepository
