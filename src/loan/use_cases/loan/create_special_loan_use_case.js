const { createSpecialLoanRepository } = require("./../../repositories");
const { createEventNotificationUseCaseExecute } = require("../../../notification/use_cases");
const { notificationTypeCodes } = require("../../../utils/core/default_values");

const createSpecialLoanUseCaseExecute = async ({
    idCustomer,
    idUser,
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
    const result = await createSpecialLoanRepository({
    idCustomer,
    idUser,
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

    if (result) {
        await createEventNotificationUseCaseExecute({ code: notificationTypeCodes.LOAN_CREATED, idLoan: result.id })
    }

    return result
}

module.exports = createSpecialLoanUseCaseExecute