import { createClient } from '@/lib/supabase/server'

export default async function AdminStudentsPage() {
  const supabase = await createClient()
  const { data: students } = await supabase
    .from('profiles')
    .select('*')
    .eq('role', 'student')
    .order('created_at', { ascending: false })

  return (
    <div>
      <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 24 }}>Students</h1>

      <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, overflow: 'hidden' }}>
        <div className="table-scroll">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14, minWidth: 400 }}>
            <thead>
              <tr style={{ background: '#F1F5F9', textAlign: 'left' }}>
                <th style={thStyle}>Full Name</th>
                <th style={thStyle}>Joined</th>
                <th style={thStyle}>Role</th>
              </tr>
            </thead>
            <tbody>
              {students?.map((s) => (
                <tr key={s.id} style={{ borderTop: '1px solid var(--osc-border)' }}>
                  <td style={tdStyle}>{s.full_name || '—'}</td>
                  <td style={tdStyle}>{new Date(s.created_at).toLocaleDateString()}</td>
                  <td style={tdStyle}>
                    <span style={{ background: '#EFF6FF', color: 'var(--osc-blue)', padding: '2px 10px', borderRadius: 999, fontSize: 12, fontWeight: 600 }}>
                      {s.role}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {(!students || students.length === 0) && (
        <p style={{ color: 'var(--osc-gray)', textAlign: 'center', padding: 40 }}>No students registered yet.</p>
      )}
    </div>
  )
}

const thStyle = { padding: '12px 16px', fontWeight: 600, color: 'var(--osc-gray)', fontSize: 12, textTransform: 'uppercase' as const }
const tdStyle = { padding: '12px 16px' }