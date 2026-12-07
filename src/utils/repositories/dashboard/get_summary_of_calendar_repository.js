const Quota = require("../../../quota/db/quota_model")
const { models } = require("../../db/index")
const { idOfPendingQuota } = require("../../core/constants")
const { Op } = require("sequelize")
const { finalOfDay } = require("../../core/helpers")
const { startOfWeek, endOfWeek } = require("date-fns")

// Sin agente devuelve [] para que Quota.count no lleve include (misma SQL que PROD).
// Con agente: Quota -> Loan -> Customer filtrando por el agente asignado HOY.
// required en Loan obliga al INNER JOIN; sin el, Sequelize contaria cuotas de otros agentes.
const includeByRecoveryAgent = (idAssignedRecoveryAgent) => {
    if (!idAssignedRecoveryAgent) {
        return []
    }
    return [{
        model: models.Loan,
        attributes: [],
        required: true,
        include: [{
            model: models.Customer,
            attributes: [],
            where: { idAssignedRecoveryAgent },
        }],
    }]
}

const getSummaryOfCalendarRepository = async ({ idAssignedRecoveryAgent } = {}) => {

    const overduePayments = await Quota.count({
        where: {
            idStateQuota: idOfPendingQuota,
            dateToPay: {
                [Op.lte]: finalOfDay()
            }
        },
        include: includeByRecoveryAgent(idAssignedRecoveryAgent),
    })

    const startWeek = startOfWeek(new Date(), { weekStartsOn: 1 })
    const endWeek = endOfWeek(new Date())
    const paymentsOfToday = await Quota.count({
        where: {
            dateToPay: {
                [Op.between]: [
                    startWeek,
                    endWeek,
                ]
            }
        },
        include: includeByRecoveryAgent(idAssignedRecoveryAgent),
    })

    return {
        'overduePayments': overduePayments,
        'paymentsOfToday': paymentsOfToday, 
    }
}

module.exports = getSummaryOfCalendarRepository
