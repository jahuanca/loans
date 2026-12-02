jest.mock('../../../src/notification/repositories', () => ({
    getNotificationsRepository: jest.fn(),
    getNotificationRepository: jest.fn(),
    markNotificationSentRepository: jest.fn(),
    getNotificationTypeByCodeRepository: jest.fn(),
    createNotificationRepository: jest.fn(),
    updateNotificationRepository: jest.fn(),
    getQuotaNotificationRepository: jest.fn(),
    getLoanForNotificationRepository: jest.fn(),
    getQuotaForNotificationRepository: jest.fn(),
    getPendingQuotasForNotificationRepository: jest.fn(),
}))
jest.mock('../../../src/utils/core/action_user_middleware', () => ({
    actionUser: () => (req, res, next) => next(),
}))
jest.mock('../../../src/utils/core/winston', () => ({
    logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn() },
    requestLogger: (req, res, next) => {
        req.id = 'test-request-id'
        next()
    },
}))

const express = require('express')
const request = require('supertest')
const repositories = require('../../../src/notification/repositories')
const notificationRoutes = require('../../../src/notification/routes/notification_routes')
const setModuleError = require('../../../src/utils/error')
const { requestLogger } = require('../../../src/utils/core/winston')
const { todayInLima, addDaysToDateOnly } = require('../../../src/notification/core/notification_text')

const BASE = '/notification'

const buildApp = () => {
    const app = express()
    app.use(express.json())
    app.use(requestLogger)
    app.use((req, res, next) => {
        req.idUser = 42
        next()
    })
    app.use(BASE, notificationRoutes)
    setModuleError(app)
    return app
}

describe(`rutas ${BASE}`, () => {
    let app
    beforeAll(() => { app = buildApp() })
    beforeEach(() => {
        jest.clearAllMocks()
        jest.spyOn(console, 'log').mockImplementation(() => {})
    })
    afterEach(() => jest.restoreAllMocks())

    describe('GET /', () => {
        test('200 y pasa los filtros al repositorio', async () => {
            repositories.getNotificationsRepository.mockResolvedValue([{ id: 1 }])
            const res = await request(app).get(`${BASE}/`).query({
                idStateNotification: 1, code: 'QUOTA_PAID', idCustomer: 3,
                dateFrom: '2026-12-01', dateTo: '2026-12-31',
            })
            expect(res.status).toBe(200)
            expect(res.body).toEqual([{ id: 1 }])
            expect(repositories.getNotificationsRepository).toHaveBeenCalledWith({
                idStateNotification: 1, code: 'QUOTA_PAID', idCustomer: 3,
                dateFrom: '2026-12-01', dateTo: '2026-12-31',
            })
        })

        test('200 sin filtros', async () => {
            repositories.getNotificationsRepository.mockResolvedValue([{ id: 1 }])
            const res = await request(app).get(`${BASE}/`)
            expect(res.status).toBe(200)
        })

        test('error de validacion con idStateNotification 3 (500 como el resto del proyecto)', async () => {
            const res = await request(app).get(`${BASE}/`).query({ idStateNotification: 3 })
            expect(res.status).toBe(500)
            expect(res.body).toEqual({ message: 'Error in validation' })
            expect(repositories.getNotificationsRepository).not.toHaveBeenCalled()
        })

        test('error de validacion con dateFrom mal formada', async () => {
            const res = await request(app).get(`${BASE}/`).query({ dateFrom: '01/12/2026' })
            expect(res.status).toBe(500)
        })

        test('error de validacion con code desconocido', async () => {
            const res = await request(app).get(`${BASE}/`).query({ code: 'NOPE' })
            expect(res.status).toBe(500)
        })
    })

    describe('GET /id/:id', () => {
        test('200 con la notificacion', async () => {
            repositories.getNotificationRepository.mockResolvedValue({ id: 5 })
            const res = await request(app).get(`${BASE}/id/5`)
            expect(res.status).toBe(200)
            expect(res.body).toEqual({ id: 5 })
            expect(repositories.getNotificationRepository).toHaveBeenCalledWith({ id: 5 })
        })

        test('404 si no existe', async () => {
            repositories.getNotificationRepository.mockResolvedValue(null)
            const res = await request(app).get(`${BASE}/id/99`)
            expect(res.status).toBe(404)
        })
    })

    describe('PUT /sent', () => {
        test('200 llama al repo con channel y sentAt Date', async () => {
            repositories.markNotificationSentRepository.mockResolvedValue({ id: 2, channel: 'WHATSAPP' })
            const res = await request(app).put(`${BASE}/sent`).send({ id: 2, channel: 'WHATSAPP' })
            expect(res.status).toBe(200)
            expect(res.body).toEqual({ id: 2, channel: 'WHATSAPP' })
            expect(repositories.markNotificationSentRepository).toHaveBeenCalledWith({
                id: 2, channel: 'WHATSAPP', sentAt: expect.any(Date),
            })
        })

        test('error de validacion con channel EMAIL (500)', async () => {
            const res = await request(app).put(`${BASE}/sent`).send({ id: 2, channel: 'EMAIL' })
            expect(res.status).toBe(500)
            expect(res.body).toEqual({ message: 'Error in validation' })
            expect(repositories.markNotificationSentRepository).not.toHaveBeenCalled()
        })

        test('404 si el id no existe', async () => {
            repositories.markNotificationSentRepository.mockResolvedValue(null)
            const res = await request(app).put(`${BASE}/sent`).send({ id: 999, channel: 'SMS' })
            expect(res.status).toBe(404)
        })
    })

    describe('POST /generate-daily', () => {
        test('200 con el resumen', async () => {
            repositories.getNotificationTypeByCodeRepository.mockResolvedValue(null)
            repositories.getPendingQuotasForNotificationRepository.mockResolvedValue([])
            const res = await request(app).post(`${BASE}/generate-daily`).send({ date: todayInLima() })
            expect(res.status).toBe(200)
            expect(res.body).toEqual({ created: 0, updated: 0, skipped: 0, failed: 0 })
        })

        test('acepta la fecha de hoy en Lima', async () => {
            repositories.getNotificationTypeByCodeRepository.mockResolvedValue(null)
            repositories.getPendingQuotasForNotificationRepository.mockResolvedValue([])
            const res = await request(app).post(`${BASE}/generate-daily`).send({ date: todayInLima() })
            expect(res.status).toBe(200)
        })

        test('acepta una fecha pasada', async () => {
            repositories.getNotificationTypeByCodeRepository.mockResolvedValue(null)
            repositories.getPendingQuotasForNotificationRepository.mockResolvedValue([])
            const res = await request(app).post(`${BASE}/generate-daily`).send({ date: '2026-01-15' })
            expect(res.status).toBe(200)
        })

        test('rechaza una fecha futura (500 Error in validation)', async () => {
            const res = await request(app).post(`${BASE}/generate-daily`).send({ date: addDaysToDateOnly(todayInLima(), 1) })
            expect(res.status).toBe(500)
            expect(res.body).toEqual({ message: 'Error in validation' })
            expect(repositories.getPendingQuotasForNotificationRepository).not.toHaveBeenCalled()
        })

        test.each(['2026-13-45', '2026-02-30', '2025-02-29', '2026-00-10'])('rechaza la fecha imposible %s', async (date) => {
            const res = await request(app).post(`${BASE}/generate-daily`).send({ date })
            expect(res.status).toBe(500)
            expect(res.body).toEqual({ message: 'Error in validation' })
            expect(repositories.getPendingQuotasForNotificationRepository).not.toHaveBeenCalled()
        })

        test('error de validacion con fecha mal formada', async () => {
            const res = await request(app).post(`${BASE}/generate-daily`).send({ date: '01/12/2026' })
            expect(res.status).toBe(500)
        })
    })
})
