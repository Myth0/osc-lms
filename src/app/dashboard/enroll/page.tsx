import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { submitPayment } from '@/app/actions/enrollments'
import type { BatchRef, PaymentRow } from '@/lib/db-types'

export default async function EnrollPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; submitted?: string }>
}) {
  const params = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: settings } = await supabase.from('payment_settings').select('*').limit(1).single()
  const { data: batches } = await supabase.from('batches').select('*, courses(title, fee)').eq('status', 'active')

  const { data: myEnrollments } = await supabase.from('enrollments').select('batch_id').eq('student_id', user.id)
  const enrolledBatchIds = new Set(myEnrollments?.map((e) => e.batch_id))
  const availableBatches = batches?.filter((b) => !enrolledBatchIds.has(b.id)) ?? []

  const { data: myPayments } = await supabase
    .from('payments')
    .select('*, batches(batch_name)')
    .eq('student_id', user.id)
    .order('submitted_at', { ascending: false })

  return (
    <div style={{ maxWidth: 700, margin: '0 auto', padding: '32px 16px' }}>
      <h1 style={{ fontSize: 'clamp(20px, 5vw, 26px)', fontWeight: 800, marginBottom: 24 }}>Enroll in a Batch</h1>

      <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: 12, padding: 20, marginBottom: 32 }}>
        <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Payment Details</h2>
        <div style={{ fontSize: 14, lineHeight: 1.8, wordBreak: 'break-word' }}>
          <div>📱 JazzCash: <strong>{settings?.jazzcash_number}</strong></div>
          <div>📱 EasyPaisa: <strong>{settings?.easypaisa_number}</strong></div>
          <div>🏦 Bank: <strong>{settings?.bank_name}</strong> — {settings?.bank_account_title} — {settings?.bank_account_number}</div>
        </div>
        <p style={{ fontSize: 13, color: 'var(--osc-gray)', marginTop: 12 }}>
          Transfer the course fee to any of the above, then submit your payment details below. Admin will verify and activate your access.
        </p>
      </div>

      <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, padding: 24, marginBottom: 32 }}>
        <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Submit Payment Proof</h2>

        {params.error && (
          <p style={{ color: '#DC2626', background: '#FEF2F2', padding: 10, borderRadius: 8, fontSize: 13, marginBottom: 16 }}>
            {params.error}
          </p>
        )}
        {params.submitted && (
          <p style={{ color: '#16A34A', background: '#F0FDF4', padding: 10, borderRadius: 8, fontSize: 13, marginBottom: 16 }}>
            Payment submitted. It is now pending verification, and you will be enrolled once the admin approves it.
          </p>
        )}

        {availableBatches.length === 0 ? (
          <p style={{ color: 'var(--osc-gray)', fontSize: 14, lineHeight: 1.6 }}>
            There is no batch open for enrollment right now. Either you are already enrolled in every available batch,
            or new batches have not been announced yet. Please check back soon.
          </p>
        ) : (
          <form action={submitPayment} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <select name="batch_id" required style={inputStyle}>
              <option value="">Select Batch</option>
              {availableBatches.map((b: BatchRef) => (
                <option key={b.id} value={b.id}>{b.courses?.title} — {b.batch_name} (Rs. {b.courses?.fee})</option>
              ))}
            </select>
            <input name="amount" type="number" placeholder="Amount Paid (Rs.)" required style={inputStyle} />
            <select name="method" required style={inputStyle}>
              <option value="">Payment Method</option>
              <option value="JazzCash">JazzCash</option>
              <option value="EasyPaisa">EasyPaisa</option>
              <option value="Bank Transfer">Bank Transfer</option>
            </select>
            <input name="receipt_url" placeholder="Transaction ID or receipt link (Google Drive, etc.)" required style={inputStyle} />
            <button type="submit" style={{
              background: 'var(--osc-blue)', color: 'white', padding: 12, borderRadius: 8, fontWeight: 700, border: 'none',
            }}>
              Submit Payment
            </button>
          </form>
        )}
      </div>

      <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>My Payment History</h2>
      <div style={{ display: 'grid', gap: 10 }}>
        {myPayments?.map((p: PaymentRow) => (
          <div key={p.id} style={{
            background: 'white', border: '1px solid var(--osc-border)', borderRadius: 10, padding: 16,
            display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8,
          }}>
            <div>
              <p style={{ fontWeight: 600, fontSize: 14 }}>{p.batches?.batch_name} &middot; Rs. {p.amount}</p>
              <p style={{ color: 'var(--osc-gray)', fontSize: 13 }}>{p.method} &middot; {p.submitted_at ? new Date(p.submitted_at).toLocaleDateString() : ''}</p>
            </div>
            <span style={{
              fontSize: 12, fontWeight: 700, padding: '4px 12px', borderRadius: 999,
              background: p.status === 'verified' ? '#F0FDF4' : p.status === 'rejected' ? '#FEF2F2' : '#FFFBEB',
              color: p.status === 'verified' ? '#16A34A' : p.status === 'rejected' ? '#DC2626' : '#D97706',
            }}>
              {p.status.toUpperCase()}
            </span>
          </div>
        ))}
        {(!myPayments || myPayments.length === 0) && (
          <p style={{ color: 'var(--osc-gray)', fontSize: 14 }}>No payments submitted yet.</p>
        )}
      </div>
    </div>
  )
}

const inputStyle = { width: '100%', padding: 10, border: '1px solid var(--osc-border)', borderRadius: 8, fontSize: 14, boxSizing: 'border-box' } as const