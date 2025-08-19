import { ApiError } from '../utils/apiError.js'

export const authorizeRoles = (...allowed) => {
  return (req, res, next) => {
    const role = req.user?.role
    if (!role) return next(new ApiError(403, 'Forbidden'))
    if (!allowed.includes(role)) return next(new ApiError(403, 'Insufficient role privileges'))
    next()
  }
}
