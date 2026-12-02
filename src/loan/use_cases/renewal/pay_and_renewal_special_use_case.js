const { payAndRenewalSpecialRepository } = require("../../repositories")
const { createEventNotificationUseCaseExecute, closeQuotaRemindersUseCaseExecute } = require("../../../notification/use_cases");
const { notificationTypeCodes } = require("../../../utils/core/default_values");

const payAndRenewalSpecialUseCaseExecute = async ({
    idLoanToRenew,

    idOfQuota,
    paidDate,
    idUser,

    idCustomer,
    idPaymentFrequency,
    idPaymentMethod,
    amount,
    percentage,
    startDate,
    ganancy,
    observation,
    idStateLoan,
    evidence,
    numberOfInstallments,
    daysBetweenInstallments,
}) => {
    const result = await payAndRenewalSpecialRepository({
    idLoanToRenew,

    idOfQuota,
    paidDate,
    idUser,

    idCustomer,
    idPaymentFrequency,
    idPaymentMethod,
    amount,
    percentage,
    startDate,
    ganancy,
    observation,
    idStateLoan,
    evidence,
    
    numberOfInstallments,
    daysBetweenInstallments,
})

    if (result && result.quota) {
        await closeQuotaRemindersUseCaseExecute({ idQuota: result.quota.id })
    }

    if (result && result.loan) {
        await createEventNotificationUseCaseExecute({ code: notificationTypeCodes.LOAN_RENEWED, idLoan: result.loan.id })
    }

    return result
}

module.exports = payAndRenewalSpecialUseCaseExecute