jest.mock('../../../src/utils/core/winston', () => ({ logger: { info: jest.fn(), error: jest.fn() } }))
jest.mock('../../../src/utils/db/connection', () => ({
    sequelize: {
        fn: (name, ...args) => ({ fn: name, args }),
        col: (name) => ({ col: name }),
        literal: (value) => ({ literal: value }),
        escape: (value) => `'${value}'`,
    },
}))
jest.mock('../../../src/loan/db/loan_model', () => ({ count: jest.fn(), findAll: jest.fn() }))
jest.mock('../../../src/quota/db/quota_model', () => ({ findAll: jest.fn() }))
jest.mock('../../../src/customer/db/customer_model', () => ({ count: jest.fn() }))
jest.mock('../../../src/loan/db/renewal_model', () => ({ findAll: jest.fn() }))
jest.mock('../../../src/utils/db/index', () => ({
    models: { Loan: 'LoanModel', Customer: 'CustomerModel' },
}))

const { Op } = require('sequelize')
const Loan = require('../../../src/loan/db/loan_model')
const Quota = require('../../../src/quota/db/quota_model')
const Customer = require('../../../src/customer/db/customer_model')
const Renewal = require('../../../src/loan/db/renewal_model')
const getSummaryOfDashboardRepository = require('../../../src/utils/repositories/dashboard/get_summary_of_dashboard_repository')

const customerOfAgent = { model: 'CustomerModel', attributes: [], where: { idAssignedRecoveryAgent: 3 } }
// Llamadas a Quota.findAll: 0 = amounts, 1 = ganancy
const quotaOptions = (i) => Quota.findAll.mock.calls[i][0]

describe('Get Summary Of Dashboard repository', () => {
    beforeEach(() => {
        Loan.count.mockResolvedValue(4)
        Loan.findAll.mockResolvedValue([
            { dataValues: { quotaCount: '1' } },
            { dataValues: { quotaCount: '3' } },
        ])
        Quota.findAll
            .mockResolvedValueOnce([{ amountPending: 150.5 }])
            .mockResolvedValueOnce([{ ganacyPending: 20 }])
        Renewal.findAll.mockResolvedValue([{ dataValues: { inversion: 300 } }])
        Customer.count.mockResolvedValue(2)
    })
    afterEach(() => jest.resetAllMocks())

    test('Arma la respuesta con las 6 metricas en el mismo formato', async () => {
        const summary = await getSummaryOfDashboardRepository({ idAssignedRecoveryAgent: 3 })

        expect(summary).toEqual({
            amounts: '150.50',
            ganancy: '20.00',
            loans: '4',
            renovar: '1',
            injection: 300,
            cesaron: 2,
        })
    })

    test('Sin agente, ninguna consulta agrega include ni filtro (igual que PROD)', async () => {
        await getSummaryOfDashboardRepository()

        expect(Loan.count.mock.calls[0][0]).toEqual({ where: { idStateLoan: 1 } })
        expect(Loan.findAll.mock.calls[0][0]).not.toHaveProperty('include')
        expect(quotaOptions(0)).not.toHaveProperty('include')
        expect(quotaOptions(1)).not.toHaveProperty('include')
        expect(Object.keys(Renewal.findAll.mock.calls[0][0].where)).toEqual(['date'])
        expect(Customer.count.mock.calls[0][0].where).toEqual({ '$Loans.id$': null })
    })

    test('loans y renovar filtran Loan por Customer.idAssignedRecoveryAgent', async () => {
        await getSummaryOfDashboardRepository({ idAssignedRecoveryAgent: 3 })

        expect(Loan.count.mock.calls[0][0]).toEqual({
            where: { idStateLoan: 1 },
            include: [customerOfAgent],
        })
        const renovarOptions = Loan.findAll.mock.calls[0][0]
        expect(renovarOptions.where).toEqual({ idStateLoan: 1 })
        expect(renovarOptions.include).toEqual([customerOfAgent])
    })

    test('amounts y ganancy filtran las cuotas con Loan required (INNER JOIN)', async () => {
        await getSummaryOfDashboardRepository({ idAssignedRecoveryAgent: 3 })

        const expectedInclude = [
            { model: 'LoanModel', attributes: [], required: true, include: [customerOfAgent] },
        ]
        expect(quotaOptions(0).include).toEqual(expectedInclude)
        expect(quotaOptions(1).include).toEqual(expectedInclude)
        expect(quotaOptions(0).where).toEqual({ idStateQuota: 1 })
    })

    test('amounts y ganancy usan columnas de Quota para no chocar con loans', async () => {
        await getSummaryOfDashboardRepository({ idAssignedRecoveryAgent: 3 })

        expect(quotaOptions(0).attributes[0][0].args[0].literal).toBe(
            'COALESCE("Quota"."amount", 0) - COALESCE("Quota"."ganancy", 0)'
        )
        expect(quotaOptions(1).attributes[0][0]).toEqual({ fn: 'SUM', args: [{ col: 'Quota.ganancy' }] })
    })

    test('injection filtra Renewal.idCustomer con los clientes del agente', async () => {
        await getSummaryOfDashboardRepository({ idAssignedRecoveryAgent: 3 })

        const { where } = Renewal.findAll.mock.calls[0][0]
        expect(where).toHaveProperty('date')
        const subquery = where.idCustomer[Op.in].val
        expect(subquery).toContain('FROM "customers"')
        expect(subquery).toContain(`"id_assigned_recovery_agent" = '3'`)
    })

    test('cesaron cuenta solo clientes del agente', async () => {
        await getSummaryOfDashboardRepository({ idAssignedRecoveryAgent: 3 })

        expect(Customer.count.mock.calls[0][0].where).toEqual({
            '$Loans.id$': null,
            idAssignedRecoveryAgent: 3,
        })
    })

    test('Sin cuotas pendientes ni inyeccion devuelve ceros', async () => {
        Quota.findAll.mockReset()
        Quota.findAll
            .mockResolvedValueOnce([{ amountPending: null }])
            .mockResolvedValueOnce([{ ganacyPending: null }])
        Renewal.findAll.mockResolvedValue([])

        const summary = await getSummaryOfDashboardRepository({ idAssignedRecoveryAgent: 3 })

        expect(summary.amounts).toBe('0.00')
        expect(summary.ganancy).toBe('0.00')
        expect(summary.injection).toBe(0)
    })
})
