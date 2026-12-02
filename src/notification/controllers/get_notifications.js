const { getPromise } = require('../../utils/core/helpers')
const getNotificationsUseCaseExecute = require('../use_cases/get_notifications_use_case')

const getNotificationsController = async (req, res, next) => {
    const { value } = req
    const [err, data] = await getPromise(getNotificationsUseCaseExecute(value))
    if (err) {
        return next(err)
    }
    return res.status(200).json(data)
}

module.exports = getNotificationsController
