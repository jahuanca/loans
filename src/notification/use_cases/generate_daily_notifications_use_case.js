const {
    getPendingQuotasForNotificationRepository,
    getNotificationTypeByCodeRepository,
    getQuotaNotificationRepository,
    createNotificationRepository,
    updateNotificationRepository,
} = require('../repositories')
const {
    notificationTypeCodes,
    idNotificationStates,
    NOTIFICATION_OVERDUE_MAX_DAYS,
} = require('../../utils/core/default_values')
const { logger } = require('../../utils/core/winston')
const {
    renderTemplate,
    formatAmount,
    formatDate,
    todayInLima,
    addDaysToDateOnly,
    diffInDays,
} = require('../core/notification_text')

const generateDailyNotificationsUseCaseExecute = async ({ date } = {}) => {
    const today = date || todayInLima()
    const tomorrow = addDaysToDateOnly(today, 1)
    const fromDate = addDaysToDateOnly(today, -NOTIFICATION_OVERDUE_MAX_DAYS)

    const quotas = await getPendingQuotasForNotificationRepository({ fromDate, toDate: tomorrow })

    const types = {}
    for (const code of [
        notificationTypeCodes.QUOTA_DUE_TOMORROW,
        notificationTypeCodes.QUOTA_DUE_TODAY,
        notificationTypeCodes.QUOTA_OVERDUE,
    ]) {
        types[code] = await getNotificationTypeByCodeRepository({ code })
        if (!types[code]) logger.warn(`Notificacion: tipo ${code} no encontrado (seed faltante), se omiten sus avisos`)
    }

    const summary = { created: 0, updated: 0, skipped: 0, failed: 0 }

    for (const quota of quotas) {
        try {
            const dateToPay = String(quota.dateToPay).slice(0, 10)
            let code
            let days = null
            if (dateToPay === tomorrow) {
                code = notificationTypeCodes.QUOTA_DUE_TOMORROW
            } else if (dateToPay === today) {
                code = notificationTypeCodes.QUOTA_DUE_TODAY
            } else if (dateToPay < today) {
                days = diffInDays(dateToPay, today)
                if (days > NOTIFICATION_OVERDUE_MAX_DAYS) {
                    summary.skipped++
                    continue
                }
                code = notificationTypeCodes.QUOTA_OVERDUE
            } else {
                summary.skipped++
                continue
            }

            const type = types[code]
            const customer = quota.Loan && quota.Loan.Customer
            if (!type || !customer) {
                summary.skipped++
                continue
            }

            const existing = await getQuotaNotificationRepository({ idQuota: quota.id, idNotificationType: type.id })
            const isOverdue = code === notificationTypeCodes.QUOTA_OVERDUE
            if (existing && !(isOverdue && String(existing.referenceDate).slice(0, 10) < today)) {
                summary.skipped++
                continue
            }

            const values = {
                name: customer.name,
                amount: formatAmount(quota.amount),
                date: formatDate(dateToPay),
                days,
                paymentPhone: process.env.NOTIFICATION_PAYMENT_PHONE,
                paymentHolder: process.env.NOTIFICATION_PAYMENT_HOLDER,
            }
            const messageWhatsapp = renderTemplate(type.templateWhatsapp || '', values)
            const messageSms = renderTemplate(type.templateSms || '', values)
            const phone = customer.phone || null

            if (existing) {
                await updateNotificationRepository({
                    id: existing.id,
                    values: {
                        messageWhatsapp,
                        messageSms,
                        referenceDate: today,
                        phone,
                        idStateNotification: idNotificationStates.PENDING,
                    },
                })
                summary.updated++
            } else {
                await createNotificationRepository({
                    idNotificationType: type.id,
                    idCustomer: quota.Loan.idCustomer,
                    idLoan: null,
                    idQuota: quota.id,
                    messageWhatsapp,
                    messageSms,
                    phone,
                    referenceDate: today,
                })
                summary.created++
            }
        } catch (error) {
            summary.failed++
            logger.error(`Notificacion diaria: fallo la cuota ${quota.id}: ${error && error.message ? error.message : String(error)}`)
        }
    }

    logger.info(`Notificaciones diarias ${today}: creadas ${summary.created}, actualizadas ${summary.updated}, omitidas ${summary.skipped}, fallidas ${summary.failed}`)
    return summary
}

module.exports = generateDailyNotificationsUseCaseExecute
