const { Sequelize, Op } = require("sequelize");
const Quota = require("../../../quota/db/quota_model");
const { models } = require("../../db/index");

const getQuotasByDateRepository = ({
    idStateQuota,
    fromDate,
    untilDate,
    idAssignedRecoveryAgent,
}) => {

    const where = {}
    if (fromDate && untilDate) {
        where.dateToPay = {
            [Op.between]: [
                fromDate, untilDate
            ]
        }
    } else {
        if (untilDate) {
            where.dateToPay = {
                [Op.lte]: untilDate
            }
        }
    }

    if (idStateQuota) {
        where.idStateQuota = idStateQuota
    }

    const customerInclude = { model: models.Customer, attributes: [] }
    const loanInclude = { model: models.Loan, include: [customerInclude], attributes: [] }

    // Filtro opcional por el agente asignado HOY al cliente del prestamo.
    // Sin el parametro el include queda igual que antes (misma respuesta que PROD).
    // required en Loan evita que Sequelize arme un LEFT JOIN externo que
    // devolveria cuotas de otros agentes con Loan en null.
    if (idAssignedRecoveryAgent) {
        customerInclude.where = { idAssignedRecoveryAgent }
        loanInclude.required = true
    }

    return Quota.findAll({
        raw: true,
        nest: true,
        where: where,
        include: [loanInclude],
        attributes: [
            'id',
            'name',
            'isLast',
            [Sequelize.col('Loan.id_payment_frequency'), 'idPaymentFrequency'],
            [
                Sequelize.literal(
                    'CASE WHEN id_payment_frequency = 5 THEN true ELSE false END'
                ),
                'isSpecial'
            ],
            [
                Sequelize.fn('CONCAT',
                    Sequelize.col('Loan.Customer.name'),
                    ' ',
                    Sequelize.col('Loan.Customer.last_name')
                ),
                'customerName'
            ],
            'Loan.Customer.alias',
            'idLoan',
            'amount',
            'ganancy',
            'idStateQuota',
            'dateToPay',
            'paidDate',
        ],
        order: [
            ['dateToPay', 'ASC']
        ]
    })
}

module.exports = getQuotasByDateRepository