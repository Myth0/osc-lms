import { createClient } from '@/lib/supabase/server'
import { createBatch, deleteBatch } from '@/app/actions/batches'
import type { BatchRef } from '@/lib/db-types'

export default async function AdminBatchesPage() {
  const supabase = await createClient()

  const { data: batches } = await supabase
    .from('batches')
    .select('*, courses(title)')
    .order('created_at', { ascending: false })

  const { data: courses } = await supabase.from('courses').select('id, title')

  return (
    <div>
      <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 24 }}>Batches</h1>

      <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, padding: 24, marginBottom: 32 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Create New Batch</h2>
        <form action={createBatch} className="responsive-2col" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <select name="course_id" required style={inputStyle}>
            <option value="">Select Course</option>
            {courses?.map((c) => (
              <option key={c.id} value={c.id}>{c.title}</option>
            ))}
          </select>
          <input name="batch_name" placeholder="Batch Name (e.g. Batch 03)" required style={inputStyle} />
          <input name="start_date" type="date" required style={inputStyle} />
          <input name="end_date" type="date" required style={inputStyle} />
          <input name="instructor" placeholder="Instructor" required style={inputStyle} />
          <input name="schedule" placeholder="Schedule (e.g. Mon/Wed/Fri 7PM)" required style={inputStyle} />
          <input name="max_students" type="number" placeholder="Max Students" defaultValue={30} required style={inputStyle} />
          <button type="submit" style={{
            background: 'var(--osc-blue)', color: 'white', padding: 12, borderRadius: 8, fontWeight: 700, border: 'none',
          }}>
            Create Batch
          </button>
        </form>
      </div>

      <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, overflow: 'hidden' }}>
        <div className="table-scroll">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14, minWidth: 600 }}>
            <thead>
              <tr style={{ background: '#F1F5F9', textAlign: 'left' }}>
                <th style={thStyle}>Course</th>
                <th style={thStyle}>Batch</th>
                <th style={thStyle}>Instructor</th>
                <th style={thStyle}>Schedule</th>
                <th style={thStyle}>Status</th>
                <th style={thStyle}></th>
              </tr>
            </thead>
            <tbody>
              {batches?.map((b: BatchRef) => (
                <tr key={b.id} style={{ borderTop: '1px solid var(--osc-border)' }}>
                  <td style={tdStyle}>{b.courses?.title}</td>
                  <td style={tdStyle}>
                    <a href={`/admin/batches/${b.id}`} style={{ color: 'var(--osc-blue)', fontWeight: 600 }}>
                      {b.batch_name}
                    </a>
                  </td>
                  <td style={tdStyle}>{b.instructor}</td>
                  <td style={tdStyle}>{b.schedule}</td>
                  <td style={tdStyle}>{b.status}</td>
                  <td style={tdStyle}>
                    <form action={deleteBatch.bind(null, b.id)}>
                      <button type="submit" style={{ color: '#DC2626', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13 }}>
                        Delete
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

const inputStyle = { padding: 10, border: '1px solid var(--osc-border)', borderRadius: 8, fontSize: 14 }
const thStyle = { padding: '12px 16px', fontWeight: 600, color: 'var(--osc-gray)', fontSize: 12, textTransform: 'uppercase' as const }
const tdStyle = { padding: '12px 16px' }