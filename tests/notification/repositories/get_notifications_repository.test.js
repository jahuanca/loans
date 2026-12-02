jest.mock('../../../src/notification/db/notification_model', () => ({ findAll: jest.fn() }))
jest.mock('../../../src/notification/db/notification_type_model', () => ({ name: 'NotificationType' }))
jest.mock('../../../src/customer/db/customer_model', () => ({ name: 'Customer' }))
const { Op } = require('sequelize')
const Notification = require('../../../src/notification/db/notification_model')
const NotificationType = require('../../../src/notification/db/notification_type_model')
const Customer = require('../../../src/customer/db/customer_model')
const getNotificationsRepository = require('../../../src/notification/repositories/get_notifications_repository')

describe('getNotificationsRepository', () => {
    afterEach(() => jest.clearAllMocks())
    test('sin filtros', async () => {
        Notification.findAll.mockResolvedValue([])
        await getNotificationsRepository({})
        const arg = Notification.findAll.mock.calls[0][0]
        expect(arg.where).toEqual({})
        expect(arg.order).toEqual([['referenceDate', 'DESC'], ['id', 'DESC']])
        expect(arg.include[0].model).toBe(NotificationType)
        expect(arg.include[0].attributes).toEqual(['code', 'name'])
        expect(arg.include[1]).toEqual({ model: Customer, attributes: ['name', 'lastName'] })
    })
    test('con todos los filtros', async () => {
        Notification.findAll.mockResolvedValue([{ id: 1 }])
        const result = await getNotificationsRepository({ idStateNotification: 1, code: 'LOAN_CREATED', idCustomer: 3, dateFrom: '2026-12-01', dateTo: '2026-12-31' })
        const arg = Notification.findAll.mock.calls[0][0]
        expect(result).toEqual([{ id: 1 }])
        expect(arg.where).toEqual({
            idStateNotification: 1,
            idCustomer: 3,
            referenceDate: { [Op.gte]: '2026-12-01', [Op.lte]: '2026-12-31' },
        })
        expect(arg.include[0].where).toEqual({ code: 'LOAN_CREATED' })
        expect(arg.include[0].required).toBe(true)
    })
    test('solo dateFrom', async () => {
        Notification.findAll.mockResolvedValue([])
        await getNotificationsRepository({ dateFrom: '2026-12-01' })
        expect(Notification.findAll.mock.calls[0][0].where).toEqual({ referenceDate: { [Op.gte]: '2026-12-01' } })
    })
})
