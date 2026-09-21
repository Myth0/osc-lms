import { createClient } from '@/lib/supabase/server'

export default async function AdminHomePage() {
  const supabase = await createClient()

  const { count: studentCount } = await supabase
    .from('profiles')
    .select('*', { count: 'exact', head: true })
    .eq('role', 'student')

  const { count: courseCount } = await supabase
    .from('courses')
    .select('*', { count: 'exact', head: true })

  const stats = [
    { label: 'Total Students', value: studentCount ?? 0 },
    { label: 'Active Courses', value: courseCount ?? 0 },
    { label: 'Active Batches', value: 0 },
    { label: 'Revenue', value: 'Rs. 0' },
  ]

  return (
    <div>
      <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 24 }}>Dashboard</h1>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
        {stats.map((s) => (
          <div key={s.label} style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, padding: 20 }}>
            <p style={{ color: 'var(--osc-gray)', fontSize: 13, marginBottom: 8 }}>{s.label}</p>
            <p style={{ fontSize: 28, fontWeight: 800, color: 'var(--osc-blue)' }}>{s.value}</p>
          </div>
        ))}
      </div>
    </div>
  )
}