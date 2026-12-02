jest.mock('../../../src/notification/repositories', () => ({ getNotificationRepository: jest.fn() }))
const { getNotificationRepository } = require('../../../src/notification/repositories')
const getNotificationUseCaseExecute = require('../../../src/notification/use_cases/get_notification_use_case')

describe('Get notification use case', () => {
    afterEach(() => jest.clearAllMocks())

    test('Debe consultar por id y devolver el resultado', async () => {
        getNotificationRepository.mockResolvedValue({ id: 4 })
        expect(await getNotificationUseCaseExecute({ id: 4 })).toEqual({ id: 4 })
        expect(getNotificationRepository).toHaveBeenCalledWith({ id: 4 })
    })

    test('Devuelve null si no existe', async () => {
        getNotificationRepository.mockResolvedValue(null)
        expect(await getNotificationUseCaseExecute({ id: 99 })).toBeNull()
    })
})
