import { ApiResponse } from '../utils/apiResponse.js'
import { ApiError } from '../utils/apiError.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { User } from '../models/user.model.js'
import { Session } from '../models/session.model.js'
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/tokens.js'
import { sha256 } from '../utils/hash.js'
import { sendMail } from '../utils/mailer.js'
import { v4 as uuidv4 } from 'uuid'
import mongoose from 'mongoose'
import {
  resetPasswordEmail,
  verificationEmail,
} from '../utils/emailTemplates.js'

/**
 * Helper: set cookie for refresh token
 */
const setRefreshCookie = (res, token, ms) => {
  const secure =
    process.env.NODE_ENV === 'production' &&
    (process.env.COOKIE_SECURE === 'true' || process.env.COOKIE_SECURE === '1')
  res.cookie('refreshToken', token, {
    httpOnly: true,
    secure,
    sameSite: process.env.COOKIE_SAME_SITE || 'strict',
    maxAge: ms,
    path: '/',
  })
}

/**
 * Helper: accept identifier (username or email) and find user
 */
const findByIdentifier = async (identifier, session) => {
  const q = identifier.includes('@')
    ? { email: identifier.toLowerCase() }
    : { username: identifier.toLowerCase() }
  return User.findOne(q, null, { session })
}

/**
 * Register
 */
export const register = asyncHandler(async (req, res) => {
  const { username, name, email, password, countryCode, mobile, role } =
    req.body

  // Start a MongoDB session
  const session = await mongoose.startSession() //
  req.session = session // Attach session to request for transaction
  session.startTransaction()

  // Check if user already exists
  const exists = await User.findOne(
    {
      $or: [
        { email: email.toLowerCase() },
        { username: username.toLowerCase() },
      ],
    },
    null,
    { session }
  )

  if (exists) {
    throw new ApiError(409, 'Username or email already exists')
  }

  // Create the user
  const user = await User.create(
    [
      {
        username: username.toLowerCase(),
        name,
        email: email.toLowerCase(),
        password,
        countryCode,
        mobile,
        role,
      },
    ],
    { session }
  )

  // Issue tokens & session
  const accessToken = signAccessToken(user[0])
  const { refreshToken, session: sessionData } = signRefreshToken(user[0]._id)

  await Session.create(
    [
      {
        ...sessionData,
        userAgent: req.get('User-Agent') || '',
        ip: req.ip,
      },
    ],
    { session }
  )

  // Set email verification token
  const verifyToken = uuidv4()
  const verifyHash = sha256(verifyToken)
  user[0].emailVerifyTokenHash = verifyHash
  user[0].emailVerifyTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24h
  await user[0].save({ validateBeforeSave: false, session })

  const verifyUrl = `${process.env.APP_BASE_URL}/verify-email?token=${verifyToken}&id=${user[0]._id}`
  await sendMail({
    to: user[0].email,
    subject: 'Verify your email',
    html: verificationEmail(verifyUrl),
  })

  // Set refresh token cookie
  setRefreshCookie(res, refreshToken, sessionData.expiresAt - Date.now())

  // Commit the transaction
  await session.commitTransaction()
  await session.endSession()

  // Send response
  return res
    .status(201)
    .json(
      new ApiResponse(
        201,
        { user: user[0].toSafeObject(), accessToken },
        'Registered - verification email sent'
      )
    )
})

/**
 * Login (username or email)
 */
export const login = asyncHandler(async (req, res) => {
  const { identifier, password } = req.body

  const session = await mongoose.startSession()
  req.session = session // Attach session to request for transaction
  session.startTransaction()

  const user = await findByIdentifier(identifier, session)
  if (!user) throw new ApiError(404, 'User not found')

  const ok = await user.validatePassword(password)
  if (!ok) throw new ApiError(401, 'Invalid credentials')

  const accessToken = signAccessToken(user)
  const { refreshToken, session: sessionData } = signRefreshToken(user._id)

  await Session.create(
    [
      {
        ...sessionData,
        userAgent: req.get('User-Agent') || '',
        ip: req.ip,
      },
    ],
    { session }
  )

  setRefreshCookie(res, refreshToken, sessionData.expiresAt - Date.now())

  await session.commitTransaction()
  await session.endSession()

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { user: user.toSafeObject(), accessToken },
        'Logged in'
      )
    )
})

/**
 * Refresh (rotation)
 */
export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken || req.body?.refreshToken
  if (!token) throw new ApiError(401, 'No refresh token provided')

  let payload
  try {
    payload = verifyRefreshToken(token)
  } catch (err) {
    throw new ApiError(401, 'Invalid refresh token')
  }

  const { sub: userId, jti } = payload
  const jtiHash = sha256(jti)

  const session = await mongoose.startSession()
  req.session = session // Attach session to request for transaction
  session.startTransaction()

  // find session
  const userSession = await Session.findById(jti, null, { session })
  if (!userSession || userSession.jtiHash !== jtiHash) {
    // possible reuse -> revoke all
    await Session.deleteMany({ userId })
    throw new ApiError(401, 'Refresh token not recognized')
  }

  // rotate: delete old session
  await Session.findByIdAndDelete({ _id: jti }, { session })

  const user = await User.findById(userId, null, { session })
  if (!user) throw new ApiError(404, 'User not found')

  // create new session and tokens
  const accessToken = signAccessToken(user)
  const { refreshToken: newRefreshToken, session: sessionData } =
    signRefreshToken(user._id)

  await Session.create({
    ...sessionData,
    userAgent: req.get('User-Agent') || '',
    ip: req.ip,
  })

  setRefreshCookie(res, newRefreshToken, sessionData.expiresAt - Date.now())

  await session.commitTransaction()
  await session.endSession()

  return res
    .status(200)
    .json(new ApiResponse(200, { accessToken }, 'Token rotated'))
})

/**
 * Logout (current session)
 */
export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken || req.body?.refreshToken

  if (token) {
    try {
      const payload = verifyRefreshToken(token)
      const { jti } = payload
      await Session.findByIdAndDelete(jti)
    } catch (e) {
      console.log('Error deleting session:', e)
    }
  }

  const cookieOpts = {
    path: '/',
    httpOnly: true,
    secure:
      process.env.NODE_ENV === 'production' &&
      (process.env.COOKIE_SECURE === 'true' ||
        process.env.COOKIE_SECURE === '1'),
    sameSite: process.env.COOKIE_SAME_SITE || 'strict',
  }

  res.clearCookie('refreshToken', cookieOpts)

  return res.status(200).json(new ApiResponse(200, {}, 'Logged out'))
})

/**
 * Logout all (authenticated)
 */
export const logoutAll = asyncHandler(async (req, res) => {
  const userId = req.user?.id

  const session = await mongoose.startSession()
  req.session = session // Attach session to request for transaction
  session.startTransaction()

  if (!userId) throw new ApiError(401, 'Unauthorized')

  await Session.deleteMany({ userId }, { session })

  res.clearCookie('refreshToken', { path: '/' })

  await session.commitTransaction()
  await session.endSession()

  return res
    .status(200)
    .json(new ApiResponse(200, {}, 'Logged out from all devices'))
})

/**
 * Request email verification resend
 */
export const resendVerification = asyncHandler(async (req, res) => {
  const { email } = req.body

  const session = await mongoose.startSession()
  req.session = session // Attach session to request for transaction
  session.startTransaction()

  const user = await User.findOne({ email: email.toLowerCase() }, null, {
    session,
  })
  if (!user) throw new ApiError(404, 'User not found')
  if (user.isEmailVerified) {
    session.abortTransaction() // No need to resend if already verified
    return res.status(200).json(new ApiResponse(200, {}, 'Already verified'))
  }

  const verifyToken = uuidv4()
  user.emailVerifyTokenHash = sha256(verifyToken)
  user.emailVerifyTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000)
  await user.save({ validateBeforeSave: false, session })

  const verifyUrl = `${process.env.APP_BASE_URL}/verify-email?token=${verifyToken}&id=${user._id}`
  await sendMail({
    to: user.email,
    subject: 'Verify your email',
    html: `<p>Click <a href="${verifyUrl}">here</a> to verify your email.</p>`,
    text: `Verify at ${verifyUrl}`,
  })

  session.commitTransaction()
  session.endSession()

  return res
    .status(200)
    .json(new ApiResponse(200, {}, 'Verification email sent'))
})

/**
 * Verify email
 */
export const verifyEmail = asyncHandler(async (req, res) => {
  const { token, id } = req.body

  if (!token || !id) throw new ApiError(400, 'Invalid request')

  const session = await mongoose.startSession()
  req.session = session // Attach session to request for transaction
  session.startTransaction()

  const user = await User.findById(id, null, { session })

  if (!user) throw new ApiError(404, 'User not found')

  if (!user.emailVerifyTokenHash || !user.emailVerifyTokenExpires)
    throw new ApiError(400, 'No verification pending')

  if (user.emailVerifyTokenExpires < new Date())
    throw new ApiError(400, 'Verification token expired')

  if (sha256(token) !== user.emailVerifyTokenHash)
    throw new ApiError(400, 'Invalid token please try again')

  user.isEmailVerified = true
  user.emailVerifiedAt = new Date()
  user.emailVerifyTokenHash = undefined
  user.emailVerifyTokenExpires = undefined
  await user.save({ validateBeforeSave: false, session })

  await session.commitTransaction()
  await session.endSession()

  return res.status(200).json(new ApiResponse(200, {}, 'Email verified'))
})

/**
 * Forgot password - send reset email
 */
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body

  const session = await mongoose.startSession()
  req.session = session // Attach session to request for transaction
  session.startTransaction()

  const user = await User.findOne({ email: email.toLowerCase() }, null, {
    session,
  })
  if (!user) throw new ApiError(404, 'User not found')

  const token = uuidv4()
  user.passwordResetTokenHash = sha256(token)
  user.passwordResetTokenExpires = new Date(Date.now() + 60 * 60 * 1000) // 1h
  await user.save({ validateBeforeSave: false, session })

  const resetUrl = `${process.env.APP_BASE_URL}/reset-password?token=${token}&id=${user._id}`
  await sendMail({
    to: user.email,
    subject: 'Reset your password',
    html: resetPasswordEmail(resetUrl),
  })

  session.commitTransaction()
  session.endSession()

  return res
    .status(200)
    .json(new ApiResponse(200, {}, 'Password reset email sent'))
})

/**
 * Reset password
 */
export const resetPassword = asyncHandler(async (req, res) => {
  const { token, newPassword } = req.body
  if (!token || !newPassword) throw new ApiError(400, 'Invalid request')

  const session = await mongoose.startSession()
  req.session = session // Attach session to request for transaction
  session.startTransaction()

  const hash = sha256(token)

  const user = await User.findOne({ passwordResetTokenHash: hash }, null, {
    session,
  })

  if (!user) throw new ApiError(400, 'Invalid token please try again')

  if (user.passwordResetTokenExpires < new Date())
    throw new ApiError(400, 'Token expired')

  user.password = newPassword
  user.passwordResetTokenHash = undefined
  user.passwordResetTokenExpires = undefined
  await user.save({ session })

  // Optionally revoke all sessions after reset
  await Session.deleteMany({ userId: user._id }, { session })

  session.commitTransaction()
  session.endSession()

  return res
    .status(200)
    .json(new ApiResponse(200, {}, 'Password has been reset'))
})

/**
 * List sessions (authenticated)
 */
export const getSessions = asyncHandler(async (req, res) => {
  const userId = req.user?.id
  if (!userId) throw new ApiError(401, 'Unauthorized')
  const sessions = await Session.find({ userId }).select('-jtiHash')
  return res
    .status(200)
    .json(new ApiResponse(200, { sessions }, 'Active sessions'))
})

/**
 * Revoke single session
 */
export const revokeSession = asyncHandler(async (req, res) => {
  const sessionId = req.params.sessionId
  const userId = req.user?.id

  if (!userId) throw new ApiError(401, 'Unauthorized')

  const session = await Session.findById(sessionId)
  if (!session) throw new ApiError(404, 'Session not found')

  if (!session.userId.equals(userId)) throw new ApiError(403, 'Forbidden')

  await Session.findByIdAndDelete(sessionId)
  return res.status(200).json(new ApiResponse(200, {}, 'Session revoked'))
})
