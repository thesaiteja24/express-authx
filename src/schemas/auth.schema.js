import { z } from 'zod'

const passwordStrengthRegex =
  /^(?=(?:.*[A-Z]){2,})(?=(?:.*[a-z]){3,})(?=(?:.*\d){2,})(?=(?:.*[!@#$&*]){1,}).{8,}$/

export const registerSchema = z.object({
  body: z.object({
    username: z
      .string({ required_error: 'Username is required' })
      .min(3, 'Username must be at least 3 characters'),
    name: z
      .string({ required_error: 'Name is required' })
      .min(1, 'Name is required'),
    email: z
      .string({ required_error: 'Email is required' })
      .email('Invalid email address'),
    password: z
      .string({ required_error: 'Password is required' })
      .regex(
        passwordStrengthRegex,
        'Password must be at least 8 characters, include 2 uppercase letters, 3 lowercase letters, 2 numbers, and 1 special character (!@#$&*)'
      ),
    countryCode: z
      .string({ required_error: 'Country code is required' })
      .regex(/^\d{1,4}$/, 'Country code must be 1 to 4 digits'),

    mobile: z
      .string({ required_error: 'Mobile number is required' })
      .regex(/^\d{6,15}$/, 'Mobile number must be 6 to 15 digits'),
    role: z
      .enum(['admin', 'faculty', 'student'], {
        required_error: 'Role is required',
        invalid_type_error: 'Invalid role selected',
      })
      .optional(),
  }),
})

export const loginSchema = z.object({
  body: z.object({
    identifier: z
      .string({ required_error: 'Username or email is required' })
      .min(3, 'Identifier must be at least 3 characters'),
    password: z
      .string({ required_error: 'Password is required' })
      .min(1, 'Password is required'),
  }),
})

export const refreshSchema = z.object({
  body: z
    .object({
      refreshToken: z.string({ required_error: 'Refresh token is required' }),
    })
    .optional(),
})

export const emailSchema = z.object({
  body: z.object({
    email: z
      .string({ required_error: 'Email is required' })
      .email('Invalid email address'),
  }),
})

export const resetPasswordSchema = z.object({
  body: z.object({
    token: z.string({ required_error: 'Token is required' }),
    newPassword: z
      .string({ required_error: 'New password is required' })
      .min(6, 'Password must be at least 6 characters'),
  }),
})
