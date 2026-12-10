const PLURAL_BY_FREQUENCY = Object.freeze({
    diaria: 'diarios',
    semanal: 'semanales',
    quincenal: 'quincenales',
    mensual: 'mensuales',
    especial: 'especiales',
})

const toUtcDate = (dateOnly) => new Date(`${dateOnly}T00:00:00Z`)

const renderTemplate = (template, values = {}) =>
    template.replace(/\{(\w+)\}/g, (_, key) => {
        const value = values[key]
        return value === null || value === undefined ? '' : String(value)
    })

const formatAmount = (n) => Number(n).toFixed(2)

const formatDate = (dateOnly) => {
    const iso = dateOnly instanceof Date
        ? dateOnly.toISOString().slice(0, 10)
        : String(dateOnly).slice(0, 10)
    const [year, month, day] = iso.split('-')
    return `${day}/${month}/${year}`
}

const buildSchedule = (quotas) => {
    const sameAmount = quotas.every((q) => Number(q.amount) === Number(quotas[0].amount))
    return quotas
        .map((q, i) => {
            const base = `🔹 Cuota ${i + 1}: ${formatDate(q.dateToPay)}`
            return sameAmount ? base : `${base} – S/ ${formatAmount(q.amount)}`
        })
        .join('\n')
}

const buildDuration = ({ numberOfInstallments, paymentFrequencyName }) => {
    const name = String(paymentFrequencyName).toLowerCase()
    const plural = PLURAL_BY_FREQUENCY[name] || name
    const noun = Number(numberOfInstallments) === 1 ? 'cuota' : 'cuotas'
    return `${numberOfInstallments} ${noun} con pagos ${plural}`
}

const todayInLima = (now = new Date()) =>
    new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(now)

const addDaysToDateOnly = (dateOnly, days) => {
    const date = toUtcDate(dateOnly)
    date.setUTCDate(date.getUTCDate() + days)
    return date.toISOString().slice(0, 10)
}

const diffInDays = (fromDateOnly, toDateOnly) =>
    Math.round((toUtcDate(toDateOnly) - toUtcDate(fromDateOnly)) / 86400000)

const isCreatedSinceNotificationStart = (createdAt, startDate) => {
    if (!createdAt) return false
    const created = new Date(createdAt)
    return !Number.isNaN(created.getTime()) && created >= new Date(startDate)
}

module.exports = {
    isCreatedSinceNotificationStart,
    renderTemplate,
    formatAmount,
    formatDate,
    buildSchedule,
    buildDuration,
    todayInLima,
    addDaysToDateOnly,
    diffInDays,
}
