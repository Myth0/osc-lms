import { createClient } from '@/lib/supabase/server'
import { verifyPayment, rejectPayment } from '@/app/actions/payments'
import type { BatchRef, PaymentRow } from '@/lib/db-types'
import { asRows } from '@/lib/db-types'

export default async function AdminPaymentsPage() {
  const supabase = await createClient()

  const { data: rawBatches } = await supabase
    .from('batches')
    .select('id, batch_name, courses(title)')
    .eq('status', 'active')
  const allBatches = asRows<BatchRef>(rawBatches)

  const { data: payments } = await supabase
    .from('payments')
    .select('*, batches(batch_name, courses(title))')
    .order('submitted_at', { ascending: false })

  const { data: profiles } = await supabase.from('profiles').select('id, full_name')
  const nameMap = new Map(profiles?.map((p) => [p.id, p.full_name]))

  return (
    <div>
      <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 24 }}>Payments</h1>

      <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, overflow: 'hidden' }}>
        <div className="table-scroll">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14, minWidth: 900 }}>
            <thead>
              <tr style={{ background: '#F1F5F9', textAlign: 'left' }}>
                <th style={thStyle}>Student</th>
                <th style={thStyle}>Batch</th>
                <th style={thStyle}>Amount</th>
                <th style={thStyle}>Method</th>
                <th style={thStyle}>Receipt</th>
                <th style={thStyle}>Status</th>
                <th style={thStyle}></th>
              </tr>
            </thead>
            <tbody>
              {payments?.map((p: PaymentRow) => (
                <tr key={p.id} style={{ borderTop: '1px solid var(--osc-border)' }}>
                  <td style={tdStyle}>{nameMap.get(p.student_id) || p.student_id}</td>
                  <td style={tdStyle}>{p.batches?.courses?.title} — {p.batches?.batch_name}</td>
                  <td style={tdStyle}>Rs. {p.amount}</td>
                  <td style={tdStyle}>{p.method}</td>
                  <td style={tdStyle}>
                    <a href={p.receipt_url ?? undefined} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--osc-blue)' }}>View</a>
                  </td>
                  <td style={tdStyle}>
                    <span style={{
                      fontSize: 12, fontWeight: 700, padding: '2px 10px', borderRadius: 999,
                      background: p.status === 'verified' ? '#F0FDF4' : p.status === 'rejected' ? '#FEF2F2' : '#FFFBEB',
                      color: p.status === 'verified' ? '#16A34A' : p.status === 'rejected' ? '#DC2626' : '#D97706',
                    }}>
                      {p.status.toUpperCase()}
                    </span>
                  </td>
                  <td style={tdStyle}>
                    {p.status === 'pending' && (
                      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                        <form action={verifyPayment.bind(null, p.id)} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          <select name="batch_id" defaultValue={p.batch_id ?? ''} style={{ padding: 6, border: '1px solid var(--osc-border)', borderRadius: 6, fontSize: 12 }}>
                            {allBatches?.map((b: BatchRef) => (
                              <option key={b.id} value={b.id}>{b.courses?.title} — {b.batch_name}</option>
                            ))}
                          </select>
                          <button type="submit" style={{ color: '#16A34A', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                            Verify
                          </button>
                        </form>
                        <form action={rejectPayment.bind(null, p.id)}>
                          <button type="submit" style={{ color: '#DC2626', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13 }}>
                            Reject
                          </button>
                        </form>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {(!payments || payments.length === 0) && (
          <p style={{ color: 'var(--osc-gray)', textAlign: 'center', padding: 40 }}>No payments submitted yet.</p>
        )}
      </div>
    </div>
  )
}

const thStyle = { padding: '12px 16px', fontWeight: 600, color: 'var(--osc-gray)', fontSize: 12, textTransform: 'uppercase' as const }
const tdStyle = { padding: '12px 16px' }