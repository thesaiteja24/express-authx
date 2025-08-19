import express from 'express'
import * as ctrl from '../controllers/auth.controller.js'
import { validate } from '../middlewares/validate.middleware.js'
import {
  registerSchema,
  loginSchema,
  refreshSchema,
  emailSchema,
  resetPasswordSchema,
} from '../schemas/auth.schema.js'
import { authenticate } from '../middlewares/auth.middleware.js'

const router = express.Router()

router.post('/register', validate(registerSchema), ctrl.register)
router.post('/login', validate(loginSchema), ctrl.login)
router.post('/refresh', validate(refreshSchema), ctrl.refresh)
router.post('/logout', ctrl.logout)
router.post('/logout-all', authenticate, ctrl.logoutAll)

router.post(
  '/resend-verification',
  validate(emailSchema),
  ctrl.resendVerification
)
router.post('/verify-email', ctrl.verifyEmail)

router.post('/forgot-password', validate(emailSchema), ctrl.forgotPassword)
router.post(
  '/reset-password',
  validate(resetPasswordSchema),
  ctrl.resetPassword
)

router.get('/sessions', authenticate, ctrl.getSessions)
router.delete('/sessions/:sessionId', authenticate, ctrl.revokeSession)

export const authRoutes = router
