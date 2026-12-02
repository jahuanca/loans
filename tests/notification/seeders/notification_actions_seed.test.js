const seeder = require('../../../src/utils/db/seeders/20261202000003-seed-notification-actions')

// queryInterface falso: tablas en memoria, responde por el SQL que reconoce.
const buildQueryInterface = ({ actions = [], typeUsers, links = [] }) => {
    const inserted = {}
    const queries = []
    return {
        inserted,
        queries,
        sequelize: {
            QueryTypes: { SELECT: 'SELECT' },
            query: jest.fn(async (sql, opts = {}) => {
                queries.push(sql)
                if (/FROM actions/.test(sql)) return actions.filter(a => opts.replacements.names.includes(a.name))
                if (/FROM type_users/.test(sql)) return typeUsers
                if (/FROM type_user_actions/.test(sql)) return links
                return []
            }),
        },
        bulkInsert: jest.fn(async (table, rows) => {
            inserted[table] = (inserted[table] || []).concat(rows)
            if (table === 'actions') {
                rows.forEach((r, i) => actions.push({ id: 100 + actions.length + i, name: r.name }))
            }
        }),
    }
}

const typeUsers = [
    { id: 1, name: 'Super-Admin' },
    { id: 2, name: 'Administrador' },
    { id: 3, name: 'Cobrador' },
]

const pairs = (qi, idsByName) => qi.inserted.type_user_actions.map(r => `${r.id_type_user}:${idsByName[r.id_action]}`).sort()

describe('seed notification actions', () => {
    test('Super-Admin recibe las 3 acciones, Administrador get y update, otros nada', async () => {
        const actions = [
            { id: 10, name: 'NOTIFICATION.get' },
            { id: 11, name: 'NOTIFICATION.update' },
            { id: 12, name: 'NOTIFICATION.generate' },
        ]
        const qi = buildQueryInterface({ actions, typeUsers })
        await seeder.up(qi)
        expect(pairs(qi, { 10: 'get', 11: 'update', 12: 'generate' })).toEqual([
            '1:generate', '1:get', '1:update', '2:get', '2:update',
        ])
    })

    test('crea las acciones que faltan y no vincula tipos desconocidos', async () => {
        const qi = buildQueryInterface({ typeUsers: [{ id: 3, name: 'Cobrador' }] })
        await seeder.up(qi)
        expect(qi.inserted.actions.map(a => a.name)).toEqual(seeder.actionNames)
        expect(qi.inserted.type_user_actions).toBeUndefined()
    })

    test('es idempotente: no reinserta vinculos existentes', async () => {
        const actions = [
            { id: 10, name: 'NOTIFICATION.get' },
            { id: 11, name: 'NOTIFICATION.update' },
            { id: 12, name: 'NOTIFICATION.generate' },
        ]
        const links = [
            { id_type_user: 1, id_action: 10 }, { id_type_user: 1, id_action: 11 }, { id_type_user: 1, id_action: 12 },
            { id_type_user: 2, id_action: 10 }, { id_type_user: 2, id_action: 11 },
        ]
        const qi = buildQueryInterface({ actions, typeUsers, links })
        await seeder.up(qi)
        expect(qi.bulkInsert).not.toHaveBeenCalled()
    })
})
