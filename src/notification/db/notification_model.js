const { DataTypes, Model } = require('sequelize');
const { sequelize } = require('../../utils/db/connection');
const { idNotificationStates } = require('../../utils/core/default_values');

class Notification extends Model {
    static associate(models) {
        Notification.belongsTo(models.NotificationType, {
            foreignKey: { name: 'idNotificationType', allowNull: false },
        })
        Notification.belongsTo(models.Customer, {
            foreignKey: { name: 'idCustomer', allowNull: false },
        })
        // Solo en LOAN_CREATED / LOAN_RENEWED
        Notification.belongsTo(models.Loan, {
            foreignKey: { name: 'idLoan', allowNull: true },
        })
        // Solo en los tipos de cuota (alias por defecto de Sequelize: 'Quotum')
        Notification.belongsTo(models.Quota, {
            foreignKey: { name: 'idQuota', allowNull: true },
        })
    }
}

Notification.init(
    {
        idNotificationType: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        idCustomer: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        idLoan: {
            type: DataTypes.INTEGER,
            allowNull: true,
        },
        idQuota: {
            type: DataTypes.INTEGER,
            allowNull: true,
        },
        messageWhatsapp: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        messageSms: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        // Copia del telefono del cliente al crear el aviso
        phone: {
            type: DataTypes.STRING(9),
            allowNull: true,
        },
        // Dia al que corresponde el aviso
        referenceDate: {
            type: DataTypes.DATEONLY,
            allowNull: false,
        },
        // PENDING = 1, SENT = 2 (ver idNotificationStates)
        idStateNotification: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: idNotificationStates.PENDING,
        },
        // WHATSAPP o SMS, el del ultimo envio
        channel: {
            type: DataTypes.STRING(20),
            allowNull: true,
        },
        sentAt: {
            type: DataTypes.DATE,
            allowNull: true,
        },
    },
    {
        paranoid: true,
        sequelize,
        modelName: 'Notification',
        tableName: 'notifications',
        underscored: true,
    },
)

module.exports = Notification
