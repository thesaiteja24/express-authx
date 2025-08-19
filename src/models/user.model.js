import mongoose from 'mongoose'
import bcrypt from 'bcrypt'

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: { type: String, required: true },
    role: {
      type: String,
      enum: ['admin', 'faculty', 'student', 'parent'],
      default: 'student',
    },

    isEmailVerified: { type: Boolean, default: false },
    emailVerifiedAt: { type: Date },

    // For password reset
    passwordResetTokenHash: String,
    passwordResetTokenExpires: Date,

    // For email verify
    emailVerifyTokenHash: String,
    emailVerifyTokenExpires: Date,

    // optional: last password change time
    passwordChangedAt: Date,
  },
  { timestamps: true }
)

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next()
  const rounds = Number(process.env.BCRYPT_SALT_ROUNDS) || 12
  this.password = await bcrypt.hash(this.password, rounds)
  this.passwordChangedAt = new Date()
  next()
})

userSchema.methods.validatePassword = async function (candidate) {
  return bcrypt.compare(candidate, this.password)
}

userSchema.methods.toSafeObject = function () {
  const obj = this.toObject()
  delete obj.password
  delete obj.passwordResetTokenHash
  delete obj.passwordResetTokenExpires
  delete obj.emailVerifyTokenHash
  delete obj.emailVerifyTokenExpires
  delete obj.emailVerifiedAt
  delete obj.createdAt
  delete obj.updatedAt
  delete obj.__v

  return obj
}

export const User = mongoose.model('User', userSchema)
