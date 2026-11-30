import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import type { BatchRef } from '@/lib/db-types'
import { asRows } from '@/lib/db-types'

const FILTERS = ['payment', 'certificate', 'batch', 'enrollment', 'course', 'user', 'settings']

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const params = await searchParams
  const q = (params.q || '').replace(/[%_,()]/g, '').trim()

  const supabase = await createClient()

  let query = supabase
    .from('audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200)
  if (q) {
    query = query.ilike('action', `${q}%`)
  }
  const { data: logs } = await query

  // Turn ids into readable names (people, batches, courses)
  const { data: profiles } = await supabase.from('profiles').select('id, full_name')
  const { data: rawBatches } = await supabase.from('batches').select('id, batch_name, courses(title)')
  const batches = asRows<BatchRef>(rawBatches)
  const { data: courses } = await supabase.from('courses').select('id, title')

  const labelMap = new Map<string, string>()
  profiles?.forEach((p) => labelMap.set(p.id, p.full_name || 'Unnamed user'))
  courses?.forEach((c) => labelMap.set(c.id, c.title))
  batches?.forEach((b: BatchRef) => labelMap.set(b.id, `${b.courses?.title ?? 'Course'} — ${b.batch_name}`))

  function renderDetails(details: Record<string, unknown> | null) {
    return Object.entries(details || {})
      .map(([key, value]) => {
        const label = key.replace(/_/g, ' ')
        const text = typeof value === 'string' && labelMap.has(value) ? labelMap.get(value) : String(value)
        return `${label}: ${text}`
      })
      .join(' · ')
  }

  const chipStyle = (active: boolean) => ({
    padding: '6px 12px',
    borderRadius: 999,
    fontSize: 13,
    fontWeight: 600,
    border: '1px solid var(--osc-border)',
    background: active ? 'var(--osc-blue)' : 'white',
    color: active ? 'white' : 'var(--osc-text)',
  })

  return (
    <div>
      <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 8 }}>Audit Log</h1>
      <p style={{ color: 'var(--osc-gray)', marginBottom: 20, fontSize: 14 }}>
        A permanent record of important actions. Entries cannot be edited or deleted. Showing the latest 200. Times are Pakistan time.
      </p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
        <Link href="/admin/audit" style={chipStyle(!q)}>All</Link>
        {FILTERS.map((f) => (
          <Link key={f} href={`/admin/audit?q=${f}`} style={chipStyle(q === f)}>{f}</Link>
        ))}
      </div>

      <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, overflow: 'hidden' }}>
        <div className="table-scroll">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14, minWidth: 760 }}>
            <thead>
              <tr style={{ background: '#F1F5F9', textAlign: 'left' }}>
                <th style={thStyle}>When</th>
                <th style={thStyle}>Who</th>
                <th style={thStyle}>Action</th>
                <th style={thStyle}>Details</th>
              </tr>
            </thead>
            <tbody>
              {logs?.map((l) => (
                <tr key={l.id} style={{ borderTop: '1px solid var(--osc-border)', verticalAlign: 'top' }}>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                    {new Date(l.created_at).toLocaleString('en-GB', {
                      timeZone: 'Asia/Karachi',
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </td>
                  <td style={tdStyle}>{l.actor_id ? labelMap.get(l.actor_id) || 'Unknown user' : 'Unknown user'}</td>
                  <td style={tdStyle}>
                    <span style={{ fontFamily: 'monospace', fontSize: 13, background: '#EFF6FF', color: 'var(--osc-blue)', padding: '2px 8px', borderRadius: 6 }}>
                      {l.action}
                    </span>
                  </td>
                  <td style={{ ...tdStyle, color: 'var(--osc-gray)', fontSize: 13, wordBreak: 'break-word' }}>
                    {renderDetails(l.details)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {(!logs || logs.length === 0) && (
          <p style={{ color: 'var(--osc-gray)', textAlign: 'center', padding: 40 }}>
            {q ? 'No entries match this filter.' : 'Nothing has been logged yet. Entries appear as actions happen.'}
          </p>
        )}
      </div>
    </div>
  )
}

const thStyle = { padding: '12px 16px', fontWeight: 600, color: 'var(--osc-gray)', fontSize: 12, textTransform: 'uppercase' as const }
const tdStyle = { padding: '12px 16px' }