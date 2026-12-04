jest.mock('../../../src/utils/core/winston', () => ({ logger: { info: jest.fn(), error: jest.fn() } }))

const { toDateOnly, addDaysToDateOnly } = require('../../../src/utils/core/helpers')

describe('toDateOnly', () => {
    test('Toma el dia escrito en el string, sin importar la zona horaria', () => {
        expect(toDateOnly('2026-12-03')).toBe('2026-12-03')
        expect(toDateOnly('2026-12-03T00:00:00.000Z')).toBe('2026-12-03')
        expect(toDateOnly('2026-12-03T00:00:00.000')).toBe('2026-12-03')
        expect(toDateOnly('2026-12-03T05:00:00.000Z')).toBe('2026-12-03')
    })

    test('Con un Date usa el dia local del servidor', () => {
        expect(toDateOnly(new Date(2026, 11, 3, 10, 30))).toBe('2026-12-03')
    })

    test('Rechaza fechas invalidas', () => {
        expect(() => toDateOnly('no es fecha')).toThrow('Fecha inválida')
        expect(() => toDateOnly(undefined)).toThrow('Fecha inválida')
    })
})

describe('addDaysToDateOnly', () => {
    test('Inicio el 03 + 10 dias termina el 13 (caso del bug)', () => {
        expect(addDaysToDateOnly('2026-12-03T00:00:00.000Z', 10)).toBe('2026-12-13')
    })

    test('Cruza fin de mes y fin de anio', () => {
        expect(addDaysToDateOnly('2026-12-25', 10)).toBe('2027-01-04')
        expect(addDaysToDateOnly('2028-02-25', 5)).toBe('2028-03-01')
    })
})
