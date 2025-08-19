export const baseEmailTemplate = ({
  title,
  message,
  actionText,
  actionUrl,
}) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>${title}</title>
</head>
<body style="margin:0; padding:0; background-color:#ffffff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color:#000000;">
  <table role="presentation" style="width:100%; border-collapse:collapse; background:#ffffff;">
    <tr>
      <td align="center" style="padding:40px 20px;">
        <table role="presentation" style="width:100%; max-width:600px; border:1px solid #eaeaea; border-radius:8px; padding:40px;">
          <tr>
            <td style="text-align:center; font-size:24px; font-weight:600; padding-bottom:20px;">
              ${title}
            </td>
          </tr>
          <tr>
            <td style="font-size:16px; line-height:24px; padding-bottom:30px; text-align:left;">
              ${message}
            </td>
          </tr>
          ${
            actionUrl
              ? `
          <tr>
            <td align="center" style="padding-bottom:30px;">
              <a href="${actionUrl}" style="display:inline-block; padding:12px 24px; border:1px solid #000000; border-radius:4px; font-size:16px; font-weight:500; color:#000000; text-decoration:none;">
                ${actionText}
              </a>
            </td>
          </tr>`
              : ''
          }
          <tr>
            <td style="font-size:12px; color:#555555; text-align:center; padding-top:30px;">
              If you did not request this, you can safely ignore this email.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`

export const verificationEmail = url =>
  baseEmailTemplate({
    title: 'Verify your email',
    message: `<p>Welcome! Please verify your email to activate your account.</p>`,
    actionText: 'Verify Email',
    actionUrl: url,
  })

export const resetPasswordEmail = url =>
  baseEmailTemplate({
    title: 'Reset your password',
    message: `<p>We received a request to reset your password. Click the button below to set a new one.</p>`,
    actionText: 'Reset Password',
    actionUrl: url,
  })

export const sessionAlertEmail = (ip, userAgent) =>
  baseEmailTemplate({
    title: 'New login detected',
    message: `<p>A new login to your account was detected.</p>
              <p><strong>IP:</strong> ${ip}<br/>
              <strong>Device:</strong> ${userAgent}</p>`,
    actionText: 'Review Sessions',
    actionUrl: `${process.env.APP_BASE_URL}/account/sessions`,
  })
