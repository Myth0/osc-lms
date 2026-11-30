import nodemailer from 'nodemailer'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://osc-lms.vercel.app'

// Gmail allows up to 100 recipients per message; stay safely below that
const MAX_RECIPIENTS_PER_MESSAGE = 90

export type EmailContent = {
  subject: string
  heading: string
  paragraphs: string[]
  buttonLabel?: string
  buttonPath?: string
}

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function renderHtml(content: EmailContent) {
  const paragraphs = content.paragraphs
    .map((p) => `<p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#0F172A;">${escapeHtml(p)}</p>`)
    .join('')

  const button =
    content.buttonLabel && content.buttonPath
      ? `<p style="margin:24px 0 0;"><a href="${SITE_URL}${content.buttonPath}" style="background:#1E40AF;color:#ffffff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:700;font-size:14px;display:inline-block;">${escapeHtml(content.buttonLabel)}</a></p>`
      : ''

  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#F8FAFC;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;">
      <div style="background:#1E3A8A;padding:20px 24px;color:#ffffff;font-size:18px;font-weight:800;">
        OSC <span style="font-weight:400;font-size:13px;">Online Skill Center</span>
      </div>
      <div style="padding:24px;">
        <h1 style="margin:0 0 16px;font-size:20px;color:#0F172A;">${escapeHtml(content.heading)}</h1>
        ${paragraphs}
        ${button}
      </div>
      <div style="padding:16px 24px;border-top:1px solid #E2E8F0;font-size:12px;color:#64748B;">
        This is an automated message from Online Skill Center.
      </div>
    </div>
  </body>
</html>`
}

export function renderText(content: EmailContent) {
  const lines = [content.heading, '', ...content.paragraphs]
  if (content.buttonLabel && content.buttonPath) {
    lines.push('', `${content.buttonLabel}: ${SITE_URL}${content.buttonPath}`)
  }
  return lines.join('\n')
}

// Sends one email (or one per 90 recipients, using BCC so students never see each other's address).
// It never throws: a mail problem must not break the real action.
export async function sendEmail(
  content: EmailContent & { to: string[] }
): Promise<{ ok: boolean; error?: string }> {
  const user = process.env.EMAIL_USER
  const pass = process.env.EMAIL_APP_PASSWORD

  if (!user || !pass) {
    return { ok: false, error: 'Email is not configured (EMAIL_USER or EMAIL_APP_PASSWORD is missing).' }
  }

  const recipients = Array.from(
    new Set(content.to.map((e) => e.trim().toLowerCase()).filter(Boolean))
  )
  if (recipients.length === 0) return { ok: true }

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user, pass },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
  })

  const fromName = (process.env.EMAIL_FROM_NAME || 'Online Skill Center').replace(/"/g, '')

  try {
    for (let i = 0; i < recipients.length; i += MAX_RECIPIENTS_PER_MESSAGE) {
      const chunk = recipients.slice(i, i + MAX_RECIPIENTS_PER_MESSAGE)
      await transporter.sendMail({
        from: `"${fromName}" <${user}>`,
        to: chunk.length === 1 ? chunk[0] : user,
        bcc: chunk.length === 1 ? undefined : chunk,
        subject: content.subject,
        text: renderText(content),
        html: renderHtml(content),
      })
    }
    return { ok: true }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    console.error('sendEmail failed:', message)
    return { ok: false, error: message }
  }
}