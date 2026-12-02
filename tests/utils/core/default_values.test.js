const { getDefaultUsers } = require('../../../src/utils/core/default_values')
const { ErrorServer } = require('../../../src/utils/core/error/errors')

describe('getDefaultUsers', () => {
    const keys = ['defaultUserEmail', 'defaultUserPassword', 'defaultUserPhone']
    const original = {}

    beforeEach(() => {
        keys.forEach((key) => { original[key] = process.env[key] })
        process.env.defaultUserEmail = 'admin@example.com'
        process.env.defaultUserPassword = 'clave-de-prueba'
        process.env.defaultUserPhone = '999999999'
    })

    afterEach(() => {
        keys.forEach((key) => {
            if (original[key] === undefined) delete process.env[key]
            else process.env[key] = original[key]
        })
    })

    test('arma el usuario por defecto con los valores de process.env', () => {
        const [user] = getDefaultUsers()

        expect(user).toMatchObject({
            email: 'admin@example.com',
            password: 'clave-de-prueba',
            phoneNumber: '999999999',
            idTypeUser: 1,
        })
    })

    test('lanza ErrorServer indicando las variables que faltan', () => {
        delete process.env.defaultUserPassword
        delete process.env.defaultUserPhone

        expect(() => getDefaultUsers()).toThrow(ErrorServer)
        expect(() => getDefaultUsers()).toThrow(/defaultUserPassword, defaultUserPhone/)
    })
})
