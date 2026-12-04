const { ErrorServer } = require("./error/errors")
const { logger } = require("./winston")

const getPromise = (promise) =>
  promise.then(data => {
    if (data == null) {
      return [new ErrorServer(404, 'Datos nulos.')]
    }
    return [null, data]
  }).catch(err => {
    console.log(err)
    return [new ErrorServer(500, err.toString())]
  })

const addDays = (date, numberDays) => {
  const resultado = new Date(date);
  resultado.setDate(resultado.getDate() + numberDays);
  return resultado;
}

const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})/

// Fecha de calendario 'YYYY-MM-DD' tal como la eligió el cliente, sin pasar por
// la zona horaria del servidor. Si llega un string ISO ('2026-12-03T00:00:00.000Z',
// '2026-12-03T00:00:00.000' o '2026-12-03') se toma el día escrito en él.
const toDateOnly = (value) => {
  if (typeof value === 'string') {
    const match = value.match(DATE_ONLY_REGEX)
    if (match) return `${match[1]}-${match[2]}-${match[3]}`
  }
  const date = new Date(value)
  if (value == null || isNaN(date.getTime())) {
    throw new ErrorServer(400, `Fecha inválida: ${value}`)
  }
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

// Suma días a una fecha de calendario y devuelve 'YYYY-MM-DD'.
// Se calcula en UTC puro para que el resultado no dependa de la zona horaria
// del servidor (Lima UTC-5, UTC en la nube, etc.).
const addDaysToDateOnly = (value, numberDays) => {
  const [year, month, day] = toDateOnly(value).split('-').map(Number)
  const result = new Date(Date.UTC(year, month - 1, day + numberDays))
  return result.toISOString().slice(0, 10)
}

const timeInUnix =(date = new Date()) => Math.floor(date.getTime() / 1000)

const initialOfDay = (date = Date.now()) => new Date(date).setHours(0, 0, 0)
const finalOfDay = (date = Date.now()) => new Date(date).setHours(23, 59, 59)

const startOfTheWeek = (date = new Date()) => {
  const diff = date.getDate() - date.getDay() + (date.getDay() === 0 ? -6 : 1);
  return new Date(date.setDate(diff));
}

const initialDayOfMonth = (date = new Date()) => {
  const value = new Date(date.getFullYear(), date.getMonth(), 1)
  return initialOfDay(value)
}

const finalDayOfMonth = (date = new Date()) => {
  const value = new Date(date.getFullYear(), date.getMonth() + 1, 0)
  return finalOfDay(value)
}

module.exports = {
  getPromise,
  addDays,
  toDateOnly,
  addDaysToDateOnly,
  initialOfDay,
  finalOfDay,
  startOfTheWeek,
  timeInUnix,
  initialDayOfMonth,
  finalDayOfMonth,
}