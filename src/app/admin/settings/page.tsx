import { createClient } from '@/lib/supabase/server'
import { updatePaymentSettings, sendTestEmail } from '@/app/actions/settings'

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>
}) {
  const params = await searchParams
  const supabase = await createClient()
  const { data: settings } = await supabase.from('payment_settings').select('*').limit(1).single()

  const emailConfigured = Boolean(process.env.EMAIL_USER && process.env.EMAIL_APP_PASSWORD)

  return (
    <div>
      <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 24 }}>Settings</h1>

      <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, padding: 24, maxWidth: 500, marginBottom: 32 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Payment Details</h2>
        <p style={{ color: 'var(--osc-gray)', fontSize: 13, marginBottom: 20 }}>
          These details are shown to students when they enroll. Update anytime — changes apply immediately.
        </p>
        <form action={updatePaymentSettings} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={labelStyle}>JazzCash Number</label>
            <input name="jazzcash_number" defaultValue={settings?.jazzcash_number} style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>EasyPaisa Number</label>
            <input name="easypaisa_number" defaultValue={settings?.easypaisa_number} style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>Bank Name</label>
            <input name="bank_name" defaultValue={settings?.bank_name} style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>Bank Account Title</label>
            <input name="bank_account_title" defaultValue={settings?.bank_account_title} style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>Bank Account Number</label>
            <input name="bank_account_number" defaultValue={settings?.bank_account_number} style={inputStyle} />
          </div>
          <button type="submit" style={{
            background: 'var(--osc-blue)', color: 'white', padding: 12, borderRadius: 8, fontWeight: 700, border: 'none', marginTop: 8,
          }}>
            Save Settings
          </button>
        </form>
      </div>

      <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, padding: 24, maxWidth: 500 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Email Notifications</h2>
        <p style={{ fontSize: 13, marginBottom: 12 }}>
          Status:{' '}
          <strong style={{ color: emailConfigured ? '#16A34A' : '#DC2626' }}>
            {emailConfigured ? 'configured' : 'not configured'}
          </strong>
        </p>

        {params.email === 'sent' && (
          <p style={{ color: '#16A34A', background: '#F0FDF4', padding: 10, borderRadius: 8, fontSize: 13, marginBottom: 12 }}>
            Test email sent. Check your inbox (and your spam folder).
          </p>
        )}
        {params.email === 'failed' && (
          <p style={{ color: '#DC2626', background: '#FEF2F2', padding: 10, borderRadius: 8, fontSize: 13, marginBottom: 12 }}>
            The test email could not be sent. Check the email settings in .env.local (locally) or in Vercel (live site), then try again.
          </p>
        )}

        <p style={{ color: 'var(--osc-gray)', fontSize: 13, marginBottom: 16 }}>
          Sends one test message to your own admin email address.
        </p>
        <form action={sendTestEmail}>
          <button type="submit" style={{
            background: '#EFF6FF', color: 'var(--osc-blue)', padding: '10px 20px', borderRadius: 8, fontWeight: 700, border: 'none',
          }}>
            Send test email to me
          </button>
        </form>
      </div>
    </div>
  )
}

const labelStyle = { fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 6 } as const
const inputStyle = { width: '100%', padding: 10, border: '1px solid var(--osc-border)', borderRadius: 8, fontSize: 14, boxSizing: 'border-box' } as const