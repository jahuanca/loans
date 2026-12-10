const t = require('../../../src/notification/core/notification_text')

test('renderTemplate reemplaza placeholders y deja vacío lo que falta', () => {
    expect(t.renderTemplate('Hola {name}, Plin {paymentPhone}.', { name: 'Ana' }))
        .toBe('Hola Ana, Plin .')
    expect(t.renderTemplate('{a}{a}', { a: 'x' })).toBe('xx')
    expect(t.renderTemplate('S/ {n}', { n: 0 })).toBe('S/ 0')
})
test('formatAmount usa 2 decimales', () => {
    expect(t.formatAmount(150)).toBe('150.00')
    expect(t.formatAmount(37.5)).toBe('37.50')
})
test('formatDate da dd/mm/aaaa sin corrimiento de zona horaria', () => {
    expect(t.formatDate('2026-12-05')).toBe('05/12/2026')
})
test('buildSchedule: montos iguales => sin monto por línea', () => {
    expect(t.buildSchedule([
        { dateToPay: '2026-12-05', amount: 50 },
        { dateToPay: '2026-12-12', amount: 50 },
    ])).toBe('🔹 Cuota 1: 05/12/2026\n🔹 Cuota 2: 12/12/2026')
})
test('buildSchedule: montos distintos => agrega monto', () => {
    expect(t.buildSchedule([
        { dateToPay: '2026-12-05', amount: 50 },
        { dateToPay: '2026-12-12', amount: 60 },
    ])).toBe('🔹 Cuota 1: 05/12/2026 – S/ 50.00\n🔹 Cuota 2: 12/12/2026 – S/ 60.00')
})
test('buildDuration', () => {
    expect(t.buildDuration({ numberOfInstallments: 4, paymentFrequencyName: 'Semanal' }))
        .toBe('4 cuotas con pagos semanales')
})
test('buildDuration usa singular con una sola cuota', () => {
    expect(t.buildDuration({ numberOfInstallments: 1, paymentFrequencyName: 'Mensual' }))
        .toBe('1 cuota con pagos mensuales')
})
test('todayInLima usa America/Lima', () => {
    // 2026-12-02 03:00 UTC = 2026-12-01 22:00 en Lima
    expect(t.todayInLima(new Date('2026-12-02T03:00:00Z'))).toBe('2026-12-01')
})
test('addDaysToDateOnly y diffInDays', () => {
    expect(t.addDaysToDateOnly('2026-12-31', 1)).toBe('2027-01-01')
    expect(t.diffInDays('2026-11-01', '2026-12-01')).toBe(30)
})

test('isCreatedSinceNotificationStart compara contra el inicio del corte en Lima', () => {
    const start = '2026-12-02T00:00:00-05:00'
    expect(t.isCreatedSinceNotificationStart('2026-12-02T05:00:00Z', start)).toBe(true)
    expect(t.isCreatedSinceNotificationStart(new Date('2026-12-10T12:00:00Z'), start)).toBe(true)
    expect(t.isCreatedSinceNotificationStart('2026-12-02T04:59:59Z', start)).toBe(false)
    expect(t.isCreatedSinceNotificationStart(null, start)).toBe(false)
    expect(t.isCreatedSinceNotificationStart('no-es-fecha', start)).toBe(false)
})
