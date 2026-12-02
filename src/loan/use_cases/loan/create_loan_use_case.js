const { createLoanRepository } = require("./../../repositories/index");
const { createEventNotificationUseCaseExecute } = require("../../../notification/use_cases");
const { notificationTypeCodes } = require("../../../utils/core/default_values");

const createLoanUseCaseExecute = async ({
    idCustomer,
    idLoanToRenew,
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
}) => {
    const result = await createLoanRepository({
    idCustomer,
    idLoanToRenew,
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
})

    if (result) {
        await createEventNotificationUseCaseExecute({
            code: idLoanToRenew ? notificationTypeCodes.LOAN_RENEWED : notificationTypeCodes.LOAN_CREATED,
            idLoan: result.id,
        })
    }

    return result
}

module.exports = createLoanUseCaseExecute