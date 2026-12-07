const { keysCache } = require("../../../utils/core/default_values");
const { LOANS_KEY } = keysCache
const { localNodeCache } = require("../../../utils/core/node_cache");
const { models } = require("../../../utils/db");
const Loan = require("./../../db/loan_model");
const User = require("../../../user/db/user_model");
const PaymentFrequency = require("../../../utils/db/models/payment_frequency_model");
const PaymentMethod = require("../../../utils/db/models/payment_method_model");
const Customer = require("../../../customer/db/customer_model");

const getLoansRepository = async ({
    idCustomer,
    idStateLoan,
    idAssignedRecoveryAgent,
}) => {
    let where = {}
    if (idStateLoan != null) where.idStateLoan = idStateLoan
    if (idCustomer != null) where.idCustomer = idCustomer

    const valuesSaved = localNodeCache.get(LOANS_KEY)

    // Con filtro (cliente o agente) siempre se consulta la BD: la cache
    // LOANS_KEY es solo para el listado completo.
    if (!valuesSaved || idCustomer || idAssignedRecoveryAgent != null) {
        return await _getInDB(where, idAssignedRecoveryAgent)
    }
    return valuesSaved
}

// Filtra por el agente asignado HOY al cliente (Customer.idAssignedRecoveryAgent).
// El where dentro del include hace INNER JOIN; sin el filtro el include queda igual que antes.
const _customerInclude = (idAssignedRecoveryAgent) => (idAssignedRecoveryAgent != null)
    ? { model: models.Customer, where: { idAssignedRecoveryAgent } }
    : { model: models.Customer }

const _getInDB = async (where, idAssignedRecoveryAgent) => {
    const loans = await models.Loan.findAll({
        include: [
            { model: models.PaymentFrequency },
            { model: models.PaymentMethod },
            _customerInclude(idAssignedRecoveryAgent),
        ],
        order: [['startDate', 'DESC']],
        where: where,
        raw: true,
        nest: true,
    })
    //TODO: este servicio se usa para listar prestamos de uno solo o de todos
    // solo trabajar con cache aquellos que son de todos.
    // localNodeCache.set(LOANS_KEY, loans)
    return loans
}

module.exports = getLoansRepository