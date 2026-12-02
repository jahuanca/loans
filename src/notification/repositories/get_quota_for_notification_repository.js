const Quota = require('../../quota/db/quota_model')
const Loan = require('../../loan/db/loan_model')
const Customer = require('../../customer/db/customer_model')

const getQuotaForNotificationRepository = async ({ idQuota }) => {
    return Quota.findByPk(idQuota, {
        include: [{ model: Loan, include: [{ model: Customer }] }],
    })
}

module.exports = getQuotaForNotificationRepository
