const {
    getNotificationTypeByCodeRepository,
    getLoanForNotificationRepository,
    getQuotaForNotificationRepository,
    createNotificationRepository,
} = require('../repositories')
const { notificationTypeCodes, NOTIFICATION_START_DATE } = require('../../utils/core/default_values')
const { logger } = require('../../utils/core/winston')
const {
    renderTemplate,
    formatAmount,
    formatDate,
    buildSchedule,
    buildDuration,
    todayInLima,
    isCreatedSinceNotificationStart,
} = require('../core/notification_text')

const buildLoanValues = (loan) => {
    const quotas = loan.Quota || []
    const first = quotas[0]
    return {
        name: loan.Customer.name,
        amount: formatAmount(loan.amount),
        percentage: loan.percentage,
        installments: loan.numberOfInstallments,
        quotaAmount: first ? formatAmount(first.amount) : '',
        firstDate: first ? formatDate(first.dateToPay) : '',
        schedule: buildSchedule(quotas),
        duration: buildDuration({
            numberOfInstallments: loan.numberOfInstallments,
            paymentFrequencyName: loan.PaymentFrequency && loan.PaymentFrequency.name,
        }),
    }
}

const createEventNotificationUseCaseExecute = async ({ code, idLoan, idQuota }) => {
    try {
        const type = await getNotificationTypeByCodeRepository({ code })
        if (!type) {
            logger.error(`Notificacion: tipo ${code} no encontrado`)
            return null
        }

        let customer
        let idCustomer
        let values
        let savedLoan = null
        let savedQuota = null

        if (code === notificationTypeCodes.QUOTA_PAID) {
            const quota = await getQuotaForNotificationRepository({ idQuota })
            if (!quota || !quota.Loan || !quota.Loan.Customer) return null
            if (!isCreatedSinceNotificationStart(quota.createdAt, NOTIFICATION_START_DATE)) {
                logger.info(`Notificacion ${code}: cuota ${idQuota} creada antes del corte ${NOTIFICATION_START_DATE}, se omite`)
                return null
            }
            customer = quota.Loan.Customer
            idCustomer = quota.Loan.idCustomer
            savedQuota = idQuota
            values = {
                name: customer.name,
                amount: formatAmount(quota.amount),
                date: formatDate(quota.dateToPay),
            }
        } else {
            const loan = await getLoanForNotificationRepository({ idLoan })
            if (!loan || !loan.Customer) return null
            customer = loan.Customer
            idCustomer = loan.idCustomer
            savedLoan = idLoan
            values = buildLoanValues(loan)
        }

        values.paymentPhone = process.env.NOTIFICATION_PAYMENT_PHONE
        values.paymentHolder = process.env.NOTIFICATION_PAYMENT_HOLDER

        return await createNotificationRepository({
            idNotificationType: type.id,
            idCustomer,
            idLoan: savedLoan,
            idQuota: savedQuota,
            messageWhatsapp: renderTemplate(type.templateWhatsapp || '', values),
            messageSms: renderTemplate(type.templateSms || '', values),
            phone: customer.phone || null,
            referenceDate: todayInLima(),
        })
    } catch (error) {
        logger.error(`Error creando notificacion ${code}: ${error && error.message ? error.message : String(error)}`)
        return null
    }
}

module.exports = createEventNotificationUseCaseExecute
