const { Op } = require('sequelize')
const Quota = require('../../quota/db/quota_model')
const Loan = require('../../loan/db/loan_model')
const Customer = require('../../customer/db/customer_model')
const { idQuotaStates, idLoanStates } = require('../../utils/core/default_values')

const getPendingQuotasForNotificationRepository = async ({ fromDate, toDate }) => {
    return Quota.findAll({
        where: {
            idStateQuota: idQuotaStates.PENDING,
            dateToPay: { [Op.between]: [fromDate, toDate] },
        },
        include: [{
            model: Loan,
            where: { idStateLoan: idLoanStates.PENDING },
            required: true,
            include: [{ model: Customer, required: true }],
        }],
    })
}

module.exports = getPendingQuotasForNotificationRepository
