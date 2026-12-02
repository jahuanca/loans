const { DataTypes, Model } = require('sequelize');
const { sequelize } = require('../../utils/db/connection');

class NotificationType extends Model {
    static associate(models) {
        NotificationType.hasMany(models.Notification, {
            foreignKey: {
                name: 'idNotificationType',
                allowNull: false,
            }
        })
    }
}

NotificationType.init(
    {
        // LOAN_CREATED, LOAN_RENEWED, QUOTA_PAID, QUOTA_DUE_TOMORROW, QUOTA_DUE_TODAY, QUOTA_OVERDUE
        code: {
            type: DataTypes.STRING(40),
            allowNull: false,
            unique: true,
        },
        name: {
            type: DataTypes.STRING(100),
            allowNull: false,
        },
        // Version larga para WhatsApp. Placeholders {name}, {amount}, {date}...
        templateWhatsapp: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        // Version corta para SMS (guia: <= 160 caracteres armado, sin tildes)
        templateSms: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
    },
    {
        paranoid: true,
        sequelize,
        modelName: 'NotificationType',
        tableName: 'notification_types',
        underscored: true,
    },
)

module.exports = NotificationType
