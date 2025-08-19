import { signRefreshToken } from './tokens.js'
import { Session } from '../models/session.model.js'

export const createUserSession = async (res, userId, req, mongoSession) => {
  const { refreshToken, session: sessionData } = signRefreshToken(userId)

  await Session.create(
    [
      {
        ...sessionData,
        userAgent: req.get('User-Agent') || '',
        ip: req.ip,
      },
    ],
    mongoSession ? { session: mongoSession } : {}
  )

  const secure =
    process.env.NODE_ENV === 'production' &&
    (process.env.COOKIE_SECURE === 'true' || process.env.COOKIE_SECURE === '1')

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure,
    sameSite: process.env.COOKIE_SAME_SITE || 'strict',
    maxAge: sessionData.expiresAt - Date.now(),
    path: '/api/auth/refresh',
  })

  return refreshToken
}
