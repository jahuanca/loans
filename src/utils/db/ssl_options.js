const fs = require('fs')

/**
 * Opciones SSL de PostgreSQL. Solo se activan con databaseSsl=true (p. ej. RDS).
 * databaseSslCa: ruta opcional al certificado de la CA; sin ella se usan las CA de Node.
 */
const getSslOptions = ({ databaseSsl, databaseSslCa } = process.env) => {
    if (databaseSsl !== 'true') return {}
    const ssl = { require: true, rejectUnauthorized: true }
    if (databaseSslCa) ssl.ca = fs.readFileSync(databaseSslCa, 'utf8')
    return { dialectOptions: { ssl } }
}

module.exports = { getSslOptions }
