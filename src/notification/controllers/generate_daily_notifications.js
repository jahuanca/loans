const { getPromise } = require('../../utils/core/helpers')
const generateDailyNotificationsUseCaseExecute = require('../use_cases/generate_daily_notifications_use_case')

const generateDailyNotificationsController = async (req, res, next) => {
    const { value } = req
    const [err, data] = await getPromise(generateDailyNotificationsUseCaseExecute({ date: value.date }))
    if (err) {
        return next(err)
    }
    return res.status(200).json(data)
}

module.exports = generateDailyNotificationsController
