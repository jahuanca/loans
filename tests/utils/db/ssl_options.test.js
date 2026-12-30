const fs = require('fs')
const { getSslOptions } = require('../../../src/utils/db/ssl_options')

describe('getSslOptions', () => {
    it.each([undefined, '', 'false'])('sin SSL cuando databaseSsl es %p', (databaseSsl) => {
        expect(getSslOptions({ databaseSsl })).toEqual({})
    })

    it('con true exige SSL y valida el certificado', () => {
        expect(getSslOptions({ databaseSsl: 'true' })).toEqual({
            dialectOptions: { ssl: { require: true, rejectUnauthorized: true } },
        })
    })

    it('lee la CA desde databaseSslCa', () => {
        const spy = jest.spyOn(fs, 'readFileSync').mockReturnValue('CERT')
        const options = getSslOptions({ databaseSsl: 'true', databaseSslCa: '/certs/rds.pem' })
        spy.mockRestore()
        expect(options.dialectOptions.ssl.ca).toBe('CERT')
    })
})
