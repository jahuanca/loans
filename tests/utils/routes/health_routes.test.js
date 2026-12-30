jest.mock('../../../src/utils/repositories/health', () => ({
    checkDatabaseRepository: jest.fn(),
}))
jest.mock('../../../src/utils/core/winston', () => ({
    logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn() },
}))

const express = require('express')
const request = require('supertest')
const { checkDatabaseRepository } = require('../../../src/utils/repositories/health')
const healthRoutes = require('../../../src/utils/routes/health_routes')

describe('GET /health', () => {
    const app = express().use(healthRoutes)

    beforeEach(() => {
        jest.clearAllMocks()
        jest.spyOn(console, 'log').mockImplementation(() => {})
    })
    afterEach(() => console.log.mockRestore())

    it('responde 200 sin token y sin tocar la BD', async () => {
        const res = await request(app).get('/health')
        expect(res.status).toBe(200)
        expect(res.body).toEqual({ status: 'ok' })
        expect(checkDatabaseRepository).not.toHaveBeenCalled()
    })

    it('responde 503 con ?db=1 si la BD esta caida', async () => {
        checkDatabaseRepository.mockRejectedValue(new Error('ECONNREFUSED'))
        const res = await request(app).get('/health?db=1')
        expect(res.status).toBe(503)
        expect(res.body).toEqual({ status: 'error' })
    })
})
