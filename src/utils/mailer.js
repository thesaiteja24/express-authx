import { configDotenv } from 'dotenv'
import nodemailer from 'nodemailer'
configDotenv({
  quiet: true
})

const transport = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
})

export const sendMail = async ({ to, subject, html, text }) => {
  const from = process.env.FROM_EMAIL
  await transport.sendMail({ from, to, subject, html, text })
}
