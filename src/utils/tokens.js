import jwt from 'jsonwebtoken'
import { v4 as uuidv4 } from 'uuid'
import { sha256 } from './hash.js'

export const parseExpiryToMs = exp => {
  if (!exp) return 0
  const m = exp.match(/^(\d+)([smhd])$/)
  if (!m) return 0
  const n = Number(m[1])
  const u = m[2]
  switch (u) {
    case 's':
      return n * 1000
    case 'm':
      return n * 60 * 1000
    case 'h':
      return n * 60 * 60 * 1000
    case 'd':
      return n * 24 * 60 * 60 * 1000
    default:
      return 0
  }
}

export const signAccessToken = user => {
  const payload = {
    sub: user._id,
    role: user.role,
    isEmailVerified: user.isEmailVerified,
  }

  return jwt.sign(payload, process.env.ACCESS_TOKEN_SECRET, {
    expiresIn: process.env.ACCESS_TOKEN_EXPIRY,
  })
}

export const verifyAccessToken = token => {
  return jwt.verify(token, process.env.ACCESS_TOKEN_SECRET)
}

/**
 * Create refresh token + session object for DB
 */
export const signRefreshToken = userId => {
  const jti = uuidv4()
  const jtiHash = sha256(jti)

  // Create refresh token JWT
  const refreshToken = jwt.sign(
    { sub: userId, jti },
    process.env.REFRESH_TOKEN_SECRET,
    { expiresIn: process.env.REFRESH_TOKEN_EXPIRY }
  )

  const expiresAt = new Date(
    Date.now() + parseExpiryToMs(process.env.REFRESH_TOKEN_EXPIRY)
  )

  const session = {
    _id: jti,
    userId,
    jtiHash,
    expiresAt,
  }

  return { refreshToken, session }
}

export const verifyRefreshToken = token => {
  return jwt.verify(token, process.env.REFRESH_TOKEN_SECRET)
}

export const decodeRefreshToken = token => {
  try {
    return jwt.verify(token, process.env.REFRESH_TOKEN_SECRET)
  } catch (err) {
    throw new ApiError(401, 'Invalid or expired refresh token')
  }
}
