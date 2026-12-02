jest.mock('../../../src/notification/repositories', () => ({ markNotificationSentRepository: jest.fn() }))
const { markNotificationSentRepository } = require('../../../src/notification/repositories')
const markNotificationSentUseCaseExecute = require('../../../src/notification/use_cases/mark_notification_sent_use_case')

describe('Mark notification sent use case', () => {
    afterEach(() => jest.clearAllMocks())

    test('Debe enviar id, channel y sentAt como Date al repositorio', async () => {
        markNotificationSentRepository.mockResolvedValue({ id: 2 })
        const result = await markNotificationSentUseCaseExecute({ id: 2, channel: 'SMS', idUser: 1 })
        expect(result).toEqual({ id: 2 })
        expect(markNotificationSentRepository).toHaveBeenCalledWith({ id: 2, channel: 'SMS', sentAt: expect.any(Date) })
    })

    test('Devuelve null si no existe', async () => {
        markNotificationSentRepository.mockResolvedValue(null)
        expect(await markNotificationSentUseCaseExecute({ id: 9, channel: 'SMS' })).toBeNull()
    })
})
