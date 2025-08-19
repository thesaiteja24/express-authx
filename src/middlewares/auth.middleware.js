import { verifyAccessToken } from '../utils/tokens.js'
import { ApiError } from '../utils/apiError.js'
import { User } from '../models/user.model.js'

export const authenticate = async (req, res, next) => {
  const auth = req.headers.authorization
  if (!auth || !auth.startsWith('Bearer ')) {
    return next(new ApiError(401, 'Missing Authorization header'))
  }
  const token = auth.split(' ')[1]

  try {
    const payload = verifyAccessToken(token)

    // attach minimal info
    req.user = {
      id: payload.sub,
      role: payload.role,
      isEmailVerified: payload.isEmailVerified,
    }

    // Optional (recommended): fetch fresh user on sensitive operations:
    // const user = await User.findById(payload.sub).select('-password -emailVerifyTokenHash -passwordResetTokenHash')
    // req.userFull = user

    next()
  } catch (err) {
    return next(new ApiError(401, 'Invalid or expired token'))
  }
}
