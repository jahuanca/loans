const Customer = require("../../../customer/db/customer_model")
const Loan = require("../../../loan/db/loan_model")
const { sequelize } = require("../../db/connection")
const Quota = require("../../../quota/db/quota_model")
const { idLoanStates, idQuotaStates } = require("../../core/default_values")
const { Sequelize, Op } = require("sequelize")
const { col, fn } = sequelize
const Renewal = require("../../../loan/db/renewal_model")
const { initialDayOfMonth, finalDayOfMonth } = require("../../core/helpers")
const { models } = require("../../db/index")

// Filtro opcional por el agente asignado HOY al cliente (Loan.idCustomer -> Customer).
// Sin idAssignedRecoveryAgent cada consulta queda igual que antes (misma respuesta que PROD).
const getSummaryOfDashboardRepository = async ({ idAssignedRecoveryAgent } = {}) => {

    const loansInfo = await getLoansInfo({ idAssignedRecoveryAgent })
    const amountsInfo = await getAmountsInfo({ idAssignedRecoveryAgent })
    const ganancyInfo = await getGanancyInfo({ idAssignedRecoveryAgent })
    const renovar = await getRenovar({ idAssignedRecoveryAgent })
    const injection = await currentInjection({ idAssignedRecoveryAgent })
    const cesaron = await countCesaron({ idAssignedRecoveryAgent })

    return {
        'amounts': amountsInfo,
        'ganancy': ganancyInfo,
        'loans': loansInfo,
        'renovar': renovar,
        'injection': injection,
        'cesaron': cesaron,
    }
}

// Loan -> Customer del agente. Con where en el include Sequelize ya hace INNER JOIN.
const loanIncludesOfAgent = (idAssignedRecoveryAgent) => {
    if (!idAssignedRecoveryAgent) return {}
    return {
        include: [
            { model: models.Customer, attributes: [], where: { idAssignedRecoveryAgent } },
        ],
    }
}

// Quota -> Loan -> Customer del agente. required en Loan evita el LEFT JOIN externo
// que sumaria cuotas de otros agentes (igual que en quotasOfDate y summary-of-calendar).
const quotaIncludesOfAgent = (idAssignedRecoveryAgent) => {
    if (!idAssignedRecoveryAgent) return {}
    return {
        include: [
            {
                model: models.Loan,
                attributes: [],
                required: true,
                include: [
                    { model: models.Customer, attributes: [], where: { idAssignedRecoveryAgent } },
                ],
            },
        ],
    }
}

// Renewal no registra sus asociaciones en utils/db/index.js, por eso se filtra
// con una subconsulta sobre customers en vez de un include.
// El id ya viene validado como entero positivo y ademas se escapa.
const renewalWhereOfAgent = (idAssignedRecoveryAgent) => {
    if (!idAssignedRecoveryAgent) return {}
    return {
        idCustomer: {
            [Op.in]: Sequelize.literal(`(
          SELECT c."id"
          FROM "customers" AS c
          WHERE c."id_assigned_recovery_agent" = ${sequelize.escape(idAssignedRecoveryAgent)}
          AND c."deleted_at" IS NULL
        )`),
        },
    }
}

const getLoansInfo = async ({ idAssignedRecoveryAgent }) => {
    const pendings = await Loan.count({
        where: { idStateLoan: idLoanStates.PENDING },
        ...loanIncludesOfAgent(idAssignedRecoveryAgent),
    })

    return (pendings).toString()
}

const getRenovar = async ({ idAssignedRecoveryAgent }) => {
    const pendings = await Loan.findAll(
        {
            attributes: {

                include: [
                    [
                        Sequelize.literal(`(
          SELECT COUNT(*)
          FROM "quotas" AS q
          WHERE q."id_loan" = "Loan"."id" AND q."id_state_quota" = ${idQuotaStates.PENDING}
        )`),
                        'quotaCount'
                    ]
                ]
            },
            where: { idStateLoan: idLoanStates.PENDING },
            ...loanIncludesOfAgent(idAssignedRecoveryAgent),
        }
    )

    let count = 0
    pendings.forEach(e => {
        const { dataValues } = e
        const { quotaCount } = dataValues
        if (quotaCount == idQuotaStates.PENDING) count++
    });

    return (count).toString()
}

// Las columnas van con el alias "Quota" porque loans tambien tiene amount y ganancy:
// con el JOIN del filtro serian ambiguas. Sin filtro el resultado es el mismo.
const getAmountsInfo = async ({ idAssignedRecoveryAgent }) => {
    const { amountPending } = (await Quota.findAll({
        attributes: [
            [fn('SUM', sequelize.literal('COALESCE("Quota"."amount", 0) - COALESCE("Quota"."ganancy", 0)')), 'amountPending'],
        ],
        where: { idStateQuota: 1 },
        ...quotaIncludesOfAgent(idAssignedRecoveryAgent),
        raw: true,
    }))[0]

    return (amountPending ?? 0).toFixed(2)

}

const getGanancyInfo = async ({ idAssignedRecoveryAgent }) => {
    const { ganacyPending } = (await Quota.findAll({
        attributes: [
            [fn('SUM', col('Quota.ganancy')), 'ganacyPending'],
        ],
        where: { idStateQuota: 1 },
        ...quotaIncludesOfAgent(idAssignedRecoveryAgent),
        raw: true,
    }))[0]

    return (ganacyPending ?? 0).toFixed(2)

}

const currentInjection = async ({ idAssignedRecoveryAgent }) => {
    const data = await Renewal.findAll({
        attributes: [
            [fn('SUM', col('variation_in_amount')), 'inversion'],
            [fn('DATE_TRUNC', 'month', col('date')), 'periodo'],
        ],
        group: [
            fn('DATE_TRUNC', 'month', col('date')),
        ],
        order: [
            [fn('DATE_TRUNC', 'month', col('date')), 'DESC']
        ],
        where: {
            date: {
                [Op.between]: [initialDayOfMonth(), finalDayOfMonth()],
            },
            ...renewalWhereOfAgent(idAssignedRecoveryAgent),
        }
    })

    if (data.length == 0) { return 0 }
    const { dataValues } = data[0]
    const { inversion } = dataValues
    return inversion
}

const countCesaron = async ({ idAssignedRecoveryAgent }) => {
    const where = { '$Loans.id$': null }
    if (idAssignedRecoveryAgent) {
        where.idAssignedRecoveryAgent = idAssignedRecoveryAgent
    }

    return await Customer.count({
        include: [
            {
                model: Loan,
                attributes: [],
                where: {
                    idStateLoan: 1
                },
                required: false
            }
        ],
        where,
        order: [
            [col("id"), "DESC"]
        ]
    })
}

/*
const getInjections = async () => {
    const data = await Renewal.findAll({
        attributes: [
            [ fn('SUM', col('variation_in_amount')), 'inversion' ],
            [ fn('DATE_TRUNC', 'month', col('date')), 'periodo' ],
        ],
        group: [
            fn('DATE_TRUNC', 'month', col('date')),
        ],
        order: [
            [ fn('DATE_TRUNC', 'month', col('date')), 'DESC']
        ]
    })
    return data
}
*/
module.exports = getSummaryOfDashboardRepository