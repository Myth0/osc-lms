import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const mockSendMail = vi.fn().mockResolvedValue({})

vi.mock('nodemailer', () => ({
  default: { createTransport: () => ({ sendMail: mockSendMail }) },
}))

import { escapeHtml, renderHtml, renderText, sendEmail } from './email'

describe('escapeHtml', () => {
  it('escapes &, <, >, " and \'', () => {
    expect(escapeHtml(`<a href="x">&'y'</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;&amp;&#39;y&#39;&lt;/a&gt;'
    )
  })

  it('leaves plain text unchanged', () => {
    expect(escapeHtml('Hello, student!')).toBe('Hello, student!')
  })

  it('escapes an already-escaped sequence again (no double-decode)', () => {
    expect(escapeHtml('&amp;')).toBe('&amp;amp;')
  })

  it('handles an empty string', () => {
    expect(escapeHtml('')).toBe('')
  })
})

describe('renderHtml', () => {
  const base = {
    subject: 'Test',
    heading: 'Hello <World>',
    paragraphs: ['First paragraph', 'Second & final'],
  }

  it('escapes the heading and paragraphs — no raw HTML gets through', () => {
    const html = renderHtml({
      ...base,
      heading: 'Congrats <script>alert(1)</script>',
      paragraphs: ['<b>bold</b> & "quoted"'],
    })
    expect(html).not.toContain('<script>')
    expect(html).not.toContain('<b>bold</b>')
    expect(html).toContain('Congrats &lt;script&gt;alert(1)&lt;/script&gt;')
    expect(html).toContain('&lt;b&gt;bold&lt;/b&gt; &amp; &quot;quoted&quot;')
  })

  it('includes a button linking to SITE_URL + path when label and path are given', () => {
    const html = renderHtml({
      ...base,
      buttonLabel: 'View on dashboard',
      buttonPath: '/dashboard',
    })
    expect(html).toContain('View on dashboard')
    expect(html).toContain('https://osc-lms.vercel.app/dashboard')
  })

  it('renders no button when label or path is missing', () => {
    expect(renderHtml(base)).not.toContain('View on dashboard')
    expect(renderHtml({ ...base, buttonLabel: 'Only a label' })).not.toContain(
      'Only a label'
    )
  })
})

describe('renderText', () => {
  it('joins heading and paragraphs with blank lines', () => {
    expect(
      renderText({
        subject: 'Test',
        heading: 'Hello',
        paragraphs: ['One', 'Two'],
      })
    ).toBe('Hello\n\nOne\nTwo')
  })

  it('appends the button line with the full URL when present', () => {
    const text = renderText({
      subject: 'Test',
      heading: 'Hello',
      paragraphs: ['One'],
      buttonLabel: 'View',
      buttonPath: '/dashboard',
    })
    expect(text).toContain('View: https://osc-lms.vercel.app/dashboard')
  })
})

describe('sendEmail', () => {
  const savedUser = process.env.EMAIL_USER
  const savedPass = process.env.EMAIL_APP_PASSWORD

  beforeEach(() => {
    mockSendMail.mockClear()
  })

  afterEach(() => {
    if (savedUser === undefined) delete process.env.EMAIL_USER
    else process.env.EMAIL_USER = savedUser
    if (savedPass === undefined) delete process.env.EMAIL_APP_PASSWORD
    else process.env.EMAIL_APP_PASSWORD = savedPass
  })

  it('fails without throwing when email is not configured', async () => {
    delete process.env.EMAIL_USER
    delete process.env.EMAIL_APP_PASSWORD
    const result = await sendEmail({
      subject: 'Hi',
      heading: 'Hi',
      paragraphs: ['Hello'],
      to: ['student@example.com'],
    })
    expect(result).toEqual({
      ok: false,
      error: 'Email is not configured (EMAIL_USER or EMAIL_APP_PASSWORD is missing).',
    })
    expect(mockSendMail).not.toHaveBeenCalled()
  })

  it('succeeds without sending anything when the recipient list is empty', async () => {
    process.env.EMAIL_USER = 'sender@gmail.com'
    process.env.EMAIL_APP_PASSWORD = 'app-password'
    const result = await sendEmail({
      subject: 'Hi',
      heading: 'Hi',
      paragraphs: ['Hello'],
      to: ['  ', ''],
    })
    expect(result).toEqual({ ok: true })
    expect(mockSendMail).not.toHaveBeenCalled()
  })

  it('sends a single recipient directly (no BCC)', async () => {
    process.env.EMAIL_USER = 'sender@gmail.com'
    process.env.EMAIL_APP_PASSWORD = 'app-password'
    const result = await sendEmail({
      subject: 'Hi',
      heading: 'Hi',
      paragraphs: ['Hello'],
      to: ['student@example.com'],
    })
    expect(result).toEqual({ ok: true })
    expect(mockSendMail).toHaveBeenCalledTimes(1)
    expect(mockSendMail.mock.calls[0][0].to).toBe('student@example.com')
    expect(mockSendMail.mock.calls[0][0].bcc).toBeUndefined()
  })

  it('dedupes recipients, and splits more than 90 into BCC chunks', async () => {
    process.env.EMAIL_USER = 'sender@gmail.com'
    process.env.EMAIL_APP_PASSWORD = 'app-password'
    const recipients = Array.from({ length: 95 }, (_, i) => `S${i}@example.com`)
    recipients.push('s0@example.com', 'S1@EXAMPLE.COM') // duplicates, different case
    const result = await sendEmail({
      subject: 'Hi',
      heading: 'Hi',
      paragraphs: ['Hello'],
      to: recipients,
    })
    expect(result).toEqual({ ok: true })
    // 95 unique recipients -> chunks of 90 + 5
    expect(mockSendMail).toHaveBeenCalledTimes(2)
    expect(mockSendMail.mock.calls[0][0].bcc).toHaveLength(90)
    expect(mockSendMail.mock.calls[1][0].bcc).toHaveLength(5)
    expect(mockSendMail.mock.calls[0][0].to).toBe('sender@gmail.com')
  })
})
