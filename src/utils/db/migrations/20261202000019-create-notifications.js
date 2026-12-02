'use strict';

/** Migración generada a partir de notification_model.js */
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('notifications', {
      id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      id_notification_type: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'notification_types', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      id_customer: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'customers', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      id_loan: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'loans', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      id_quota: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'quotas', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      message_whatsapp: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      message_sms: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      phone: {
        type: Sequelize.STRING(9),
        allowNull: true,
      },
      reference_date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      id_state_notification: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      channel: {
        type: Sequelize.STRING(20),
        allowNull: true,
      },
      sent_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      deleted_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
    });

    // Un aviso por tipo y por cuota (el job no duplica si corre dos veces)
    await queryInterface.addIndex('notifications', ['id_quota', 'id_notification_type'], {
      unique: true,
      name: 'notifications_quota_type_unique',
      where: { id_quota: { [Sequelize.Op.ne]: null }, deleted_at: null },
    });

    await queryInterface.addIndex('notifications', ['id_state_notification'], {
      name: 'ix_notifications_id_state_notification',
    });

    await queryInterface.addIndex('notifications', ['reference_date'], {
      name: 'ix_notifications_reference_date',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('notifications');
  },
};
