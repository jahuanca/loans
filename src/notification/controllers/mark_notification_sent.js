const { getPromise } = require('../../utils/core/helpers')
const markNotificationSentUseCaseExecute = require('../use_cases/mark_notification_sent_use_case')

const markNotificationSentController = async (req, res, next) => {
    const { idUser, value } = req
    const [err, data] = await getPromise(markNotificationSentUseCaseExecute({ ...value, idUser }))
    if (err) {
        return next(err)
    }
    return res.status(200).json(data)
}

module.exports = markNotificationSentController
