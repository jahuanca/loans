'use_strict'

const { ErrorServer } = require('./error/errors')

const defaultTypeUsers = [
    {
        name: 'Super-Admin',
        description: 'Puede hacer casi el 100%',
    },
    {
        name: 'Administrador',
        description: 'Puede hacer casi el 80%',
    }
]

// Datos del usuario semilla: se leen de .env (LL-6). Nunca escribirlos aquí.
const requiredDefaultUserEnv = [
    'defaultUserEmail',
    'defaultUserPassword',
    'defaultUserPhone',
]

const getDefaultUsers = () => {
    const missing = requiredDefaultUserEnv.filter((key) => !process.env[key])
    if (missing.length > 0) {
        throw new ErrorServer(500, `Faltan variables de entorno para el usuario por defecto: ${missing.join(', ')}`)
    }
    const { defaultUserEmail, defaultUserPassword, defaultUserPhone } = process.env
    return [
        {
            name: 'José Antonio',
            lastName: 'Huanca Ancajima',
            email: defaultUserEmail,
            password: defaultUserPassword,
            phoneNumber: defaultUserPhone,
            idTypeUser: 1,
        }
    ]
}

const defaultCustomers = [
    {
        name: 'Nuevo',
        description: 'Cliente nuevo',
    },
    {
        name: 'Antiguo',
        description: 'Cliente rentable',
    },
]

const defaultTypesDocument = [
    {
        name: 'DNI',
        description: 'Documento nacional de identidad',
    },
    {
        name: 'CE',
        description: 'Carnet de extranjeria',
    }
]

const defaultPaymentFrequency = [
    {
        name: 'Diaria',
        description: '28 cobros.',
        recommendedPercentage: 10,
        monthlyInstallments: 28,
        daysInstallment: 1,
    },
    {
        name: 'Semanal',
        description: '4 cobros.',
        recommendedPercentage: 20,
        monthlyInstallments: 4,
        daysInstallment: 7,
    },
    {
        name: 'Quincenal',
        description: '2 cobros.',
        recommendedPercentage: 22,
        monthlyInstallments: 2,
        daysInstallment: 14,
    },
    {
        name: 'Mensual',
        description: '1 cobro.',
        recommendedPercentage: 25,
        monthlyInstallments: 1,
        daysInstallment: 28,
    },
    {
        name: 'Especial',
        description: 'Cuotas y porcentaje a definir.',
        recommendedPercentage: 30,
        monthlyInstallments: 1,
        daysInstallment: 30,
    },
]

const defaultPaymentMethod = [
    {
        name: 'Billetera digital',
        description: 'Plin, Yape, Agora, Falabella, Otro.',
    },
    {
        name: 'Deposito a cuenta',
        description: 'Deposito a una cuenta bancaria.',
    },
    {
        name: 'Efectivo',
        description: 'Se realizo el pago con dinero en efectivo.',
    },
]

const typeOperationLog = Object.freeze({
    INSERT: 'I',
    UPDATE: 'U',
    DELETE: 'D',
})

const typeRenewal = Object.freeze({
    SAME_AMOUNT: 'S',
    INCREASE: 'I',
    DECREASE: 'D',
})

const operationsOfLog = Object.freeze({
    CREATE_CUSTOMER: 'CREATE_CUSTOMER',
    UPDATE_CUSTOMER: 'UPDATE_CUSTOMER',
    UPDATE_CUSTOMER_PERSONAL_DATA: 'UPDATE_CUSTOMER_PERSONAL_DATA',
    UPDATE_CUSTOMER_MANAGE_DATA: 'UPDATE_CUSTOMER_MANAGE_DATA',
    CREATE_CUSTOMER_PAYMENT_ACCOUNT: 'CREATE_CUSTOMER_PAYMENT_ACCOUNT',
    UPDATE_CUSTOMER_PAYMENT_ACCOUNT: 'UPDATE_CUSTOMER_PAYMENT_ACCOUNT',
    CREATE_CUSTOMER_ADDRESS: 'CREATE_CUSTOMER_ADDRESS',
    UPDATE_CUSTOMER_ADDRESS: 'UPDATE_CUSTOMER_ADDRESS',
    CREATE_LOAN: 'CREATE_LOAN',
    CREATE_SPECIAL_LOAN: 'CREATE_SPECIAL_LOAN',
    PAY_QUOTA: 'PAY_QUOTA',
    COMPLETE_LOAN: 'COMPLETE_LOAN',
})

const idLoanStates = Object.freeze({
    PENDING: 1,
    COMPLETE: 2,
})

const idQuotaStates = Object.freeze({
    PENDING: 1,
    COMPLETE: 2,
})

const keysCache = Object.freeze({
    CUSTOMER_KEY: 'customer_key',
    LOANS_KEY: 'loans_key',
})

const typeMovements = Object.freeze({
    INCOME: 'I',
    OUT: 'O',
})

const defaultActions = Object.freeze({
    CUSTOMER_GET_ALL: 'CUSTOMER.get',
    CUSTOMER_CREATE: 'CUSTOMER.create',
    CUSTOMER_UPDATE: 'CUSTOMER.update',
    CUSTOMER_DELETE: 'CUSTOMER.delete',

    LOAN_GET_ALL: 'LOAN.get',
    LOAN_CREATE: 'LOAN.create',
    LOAN_UPDATE: 'LOAN.update',
    LOAN_DELETE: 'LOAN.delete',

    NOTIFICATION_GET_ALL: 'NOTIFICATION.get',
    NOTIFICATION_UPDATE: 'NOTIFICATION.update',
    NOTIFICATION_GENERATE: 'NOTIFICATION.generate',
})

const nameOfModelsAI = Object.freeze({
    GEMINI: 'google:gemini-3.5-flash-lite',
})

const paymentProviderCategories = Object.freeze({
    BANK: 'BANK',
    WALLET: 'WALLET',
})

const customerAddressTypes = Object.freeze({
    HOME: 'HOME',
    BUSINESS: 'BUSINESS',
    FAMILY: 'FAMILY',
    OTHER: 'OTHER',
})

const notificationTypeCodes = Object.freeze({
    LOAN_CREATED: 'LOAN_CREATED',
    LOAN_RENEWED: 'LOAN_RENEWED',
    QUOTA_PAID: 'QUOTA_PAID',
    QUOTA_DUE_TOMORROW: 'QUOTA_DUE_TOMORROW',
    QUOTA_DUE_TODAY: 'QUOTA_DUE_TODAY',
    QUOTA_OVERDUE: 'QUOTA_OVERDUE',
})

const idNotificationStates = Object.freeze({
    PENDING: 1,
    SENT: 2,
})

const notificationChannels = Object.freeze({
    WHATSAPP: 'WHATSAPP',
    SMS: 'SMS',
})

const NOTIFICATION_OVERDUE_MAX_DAYS = 30

// Fecha de corte: solo se notifican cuotas creadas desde el inicio del 02/12/2026 (hora de Lima, UTC-5).
const NOTIFICATION_START_DATE = '2026-12-02T00:00:00-05:00'

module.exports = {
    notificationTypeCodes,
    idNotificationStates,
    notificationChannels,
    NOTIFICATION_OVERDUE_MAX_DAYS,
    NOTIFICATION_START_DATE,
    customerAddressTypes,
    paymentProviderCategories,
    defaultActions,
    defaultTypeUsers,
    defaultTypesDocument,
    defaultPaymentFrequency,
    defaultPaymentMethod,
    getDefaultUsers,
    defaultCustomers,
    typeOperationLog,
    operationsOfLog,
    typeRenewal,
    idLoanStates,
    idQuotaStates,
    keysCache,
    nameOfModelsAI,
    typeMovements,
}