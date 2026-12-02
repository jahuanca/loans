const { getPromise } = require('../../utils/core/helpers')
const getNotificationUseCaseExecute = require('../use_cases/get_notification_use_case')

const getNotificationController = async (req, res, next) => {
    const id = Number(req.params.id)
    const [err, data] = await getPromise(getNotificationUseCaseExecute({ id }))
    if (err) {
        return next(err)
    }
    return res.status(200).json(data)
}

module.exports = getNotificationController
