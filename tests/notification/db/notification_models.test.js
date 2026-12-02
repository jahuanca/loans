jest.mock('../../../src/utils/db/connection', () => {
    const { Sequelize } = require('sequelize')
    return {
        sequelize: new Sequelize('postgres://user:pass@localhost:5432/test', { logging: false }),
        startConnection: jest.fn(),
        closeConnection: jest.fn(),
    }
})
jest.mock('../../../src/utils/core/winston', () => ({
    info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn(),
}))

const { models } = require('../../../src/utils/db')

test('modelos registrados con sus atributos', () => {
    expect(Object.keys(models.Notification.rawAttributes)).toEqual(expect.arrayContaining([
        'idNotificationType', 'idCustomer', 'idLoan', 'idQuota', 'messageWhatsapp',
        'messageSms', 'phone', 'referenceDate', 'idStateNotification', 'channel', 'sentAt']))
    expect(models.Notification.rawAttributes.idLoan.allowNull).toBe(true)
    expect(models.Notification.rawAttributes.idQuota.allowNull).toBe(true)
    expect(models.Notification.options.paranoid).toBe(true)
    expect(Object.keys(models.NotificationType.rawAttributes))
        .toEqual(expect.arrayContaining(['code', 'name', 'templateWhatsapp', 'templateSms']))
    expect(models.Notification.associations.Customer).toBeDefined()
    expect(models.Notification.associations.NotificationType).toBeDefined()
    expect(models.Notification.associations.Loan).toBeDefined()
    expect(models.Notification.associations.Quotum).toBeDefined()
    expect(models.NotificationType.associations.Notifications).toBeDefined()
})

test('seeder de tipos cubre los 6 códigos y LOAN_CREATED usa {schedule}', () => {
    const { notificationTypeCodes } = require('../../../src/utils/core/default_values')
    const { types } = require('../../../src/utils/db/seeders/20261202000002-seed-notification-types')
    expect(types.map(x => x.code).sort()).toEqual(Object.values(notificationTypeCodes).sort())
    const loan = types.find(x => x.code === 'LOAN_CREATED')
    expect(loan.template_whatsapp).toContain('{schedule}')
    expect(loan.template_whatsapp).not.toContain('**')
    types.forEach(x => expect(x.template_sms).not.toMatch(/[áéíóúñÁÉÍÓÚÑ]|\p{Extended_Pictographic}/u))
})

test('seeder de tipos: ids fijos 1..6 y sin datos personales', () => {
    const { types } = require('../../../src/utils/db/seeders/20261202000002-seed-notification-types')
    expect(types.map(x => x.id)).toEqual([1, 2, 3, 4, 5, 6])
    types.forEach(x => {
        if (x.code !== 'QUOTA_PAID') expect(x.template_whatsapp).toContain('{paymentPhone}')
        expect(x.template_whatsapp).not.toMatch(/\d{9}/)
        expect(x.template_sms).not.toMatch(/\d{9}/)
    })
})
