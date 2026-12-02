'use strict';

/**
 * Seed de las acciones (permisos) del módulo de notificaciones.
 *
 * IMPORTANTE: debe ejecutarse (junto con las migraciones y el seed de tipos)
 * ANTES de levantar el servidor: actionUser falla si la fila de la acción
 * no existe en `actions`.
 *
 * - Inserta en `actions` los nombres NOTIFICATION.* si no existen.
 * - Los vincula en `type_user_actions` por nombre de type_user, igual que
 *   syncTypeUserCustomer (sync_models.js): 'Super-Admin' recibe las 3 acciones,
 *   'Administrador' solo get y update, el resto de tipos nada. Si el vínculo
 *   ya existe no se repite.
 * - `down` borra solo esas filas.
 *
 * Los nombres deben coincidir con defaultActions.NOTIFICATION_* de default_values.js.
 */

const actionNames = ['NOTIFICATION.get', 'NOTIFICATION.update', 'NOTIFICATION.generate'];

// Nombres de defaultTypeUsers (default_values.js) -> acciones que reciben.
const actionsByTypeUser = {
  'Super-Admin': actionNames,
  Administrador: ['NOTIFICATION.get', 'NOTIFICATION.update'],
};

const select = (queryInterface, sql, replacements) =>
  queryInterface.sequelize.query(sql, {
    replacements,
    type: queryInterface.sequelize.QueryTypes.SELECT,
  });

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  actionNames,

  async up(queryInterface) {
    const now = new Date();

    const existing = await select(
      queryInterface,
      'SELECT name FROM actions WHERE name IN (:names) AND deleted_at IS NULL',
      { names: actionNames },
    );
    const existingNames = existing.map(a => a.name);
    const missing = actionNames.filter(n => !existingNames.includes(n));

    if (missing.length > 0) {
      await queryInterface.bulkInsert('actions', missing.map(name => ({
        name,
        description: null,
        created_at: now,
        updated_at: now,
      })));
    }

    const actions = await select(
      queryInterface,
      'SELECT id, name FROM actions WHERE name IN (:names) AND deleted_at IS NULL',
      { names: actionNames },
    );
    const typeUsers = await select(
      queryInterface,
      'SELECT id, name FROM type_users WHERE name IN (:names) AND deleted_at IS NULL',
      { names: Object.keys(actionsByTypeUser) },
    );
    const links = await select(
      queryInterface,
      'SELECT id_type_user, id_action FROM type_user_actions WHERE id_action IN (:ids) AND deleted_at IS NULL',
      { ids: actions.map(a => a.id) },
    );
    const linked = new Set(links.map(l => `${l.id_type_user}-${l.id_action}`));

    const rows = [];
    for (const { id: idTypeUser, name: typeUserName } of typeUsers) {
      const granted = actionsByTypeUser[typeUserName] || [];
      for (const { id: idAction, name: actionName } of actions) {
        if (!granted.includes(actionName)) continue;
        if (linked.has(`${idTypeUser}-${idAction}`)) continue;
        rows.push({
          id_type_user: idTypeUser,
          id_action: idAction,
          created_at: now,
          updated_at: now,
        });
      }
    }
    if (rows.length > 0) {
      await queryInterface.bulkInsert('type_user_actions', rows);
    }
  },

  async down(queryInterface) {
    const actions = await select(
      queryInterface,
      'SELECT id FROM actions WHERE name IN (:names)',
      { names: actionNames },
    );
    const ids = actions.map(a => a.id);
    if (ids.length === 0) return;

    await queryInterface.sequelize.query(
      'DELETE FROM type_user_actions WHERE id_action IN (:ids)',
      { replacements: { ids } },
    );
    await queryInterface.sequelize.query(
      'DELETE FROM actions WHERE id IN (:ids)',
      { replacements: { ids } },
    );
  },
};
