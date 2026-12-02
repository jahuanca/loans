jest.mock('../../../src/notification/repositories', () => ({ getNotificationsRepository: jest.fn() }))
const { getNotificationsRepository } = require('../../../src/notification/repositories')
const getNotificationsUseCaseExecute = require('../../../src/notification/use_cases/get_notifications_use_case')

describe('Get notifications use case', () => {
    afterEach(() => jest.clearAllMocks())

    test('Debe pasar solo los filtros permitidos al repositorio', async () => {
        getNotificationsRepository.mockResolvedValue([{ id: 1 }])
        const result = await getNotificationsUseCaseExecute({
            idStateNotification: 1, code: 'QUOTA_PAID', idCustomer: 3, dateFrom: 'a', dateTo: 'b', idUser: 9,
        })
        expect(result).toEqual([{ id: 1 }])
        expect(getNotificationsRepository).toHaveBeenCalledWith({
            idStateNotification: 1, code: 'QUOTA_PAID', idCustomer: 3, dateFrom: 'a', dateTo: 'b',
        })
    })

    test('Sin filtros llama al repositorio con valores undefined', async () => {
        getNotificationsRepository.mockResolvedValue([])
        await getNotificationsUseCaseExecute({})
        expect(getNotificationsRepository).toHaveBeenCalledWith({
            idStateNotification: undefined, code: undefined, idCustomer: undefined, dateFrom: undefined, dateTo: undefined,
        })
    })
})
