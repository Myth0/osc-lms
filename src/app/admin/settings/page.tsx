import { createClient } from '@/lib/supabase/server'
import { updatePaymentSettings } from '@/app/actions/settings'

export default async function AdminSettingsPage() {
  const supabase = await createClient()
  const { data: settings } = await supabase.from('payment_settings').select('*').limit(1).single()

  return (
    <div>
      <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 24 }}>Payment Settings</h1>

      <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, padding: 24, maxWidth: 500 }}>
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
    </div>
  )
}

const labelStyle = { fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 6 } as const
const inputStyle = { width: '100%', padding: 10, border: '1px solid var(--osc-border)', borderRadius: 8, fontSize: 14, boxSizing: 'border-box' } as const