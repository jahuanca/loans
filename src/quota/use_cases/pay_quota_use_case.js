const { payQuotaRepository } = require("../repositories");
const { createEventNotificationUseCaseExecute, closeQuotaRemindersUseCaseExecute } = require("../../notification/use_cases");
const { notificationTypeCodes } = require("../../utils/core/default_values");

const payQuotaUseCaseExecute = async ({
    idOfQuota,
    paidDate,
    idUser,
}) => {
    const result = await payQuotaRepository({
    idOfQuota,
    paidDate,
    idUser,
})

    if (result) {
        await closeQuotaRemindersUseCaseExecute({ idQuota: result.id })
        await createEventNotificationUseCaseExecute({ code: notificationTypeCodes.QUOTA_PAID, idQuota: result.id })
    }

    return result
}

module.exports = payQuotaUseCaseExecute