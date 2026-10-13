import { createClient } from '@/lib/supabase/server'

export default async function WorkshopsPage() {
  const supabase = await createClient()
  const { data: workshops } = await supabase
    .from('workshops')
    .select('*')
    .order('workshop_date', { ascending: true })

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '40px 16px' }}>
      <h1 style={{ fontSize: 'clamp(24px, 6vw, 32px)', fontWeight: 800, marginBottom: 8 }}>Workshops</h1>
      <p style={{ color: 'var(--osc-gray)', marginBottom: 40 }}>
        Short, focused sessions — some free, some paid.
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: 24 }}>
        {workshops?.map((w) => (
          <div key={w.id} style={{
            background: 'white',
            border: '1px solid var(--osc-border)',
            borderRadius: 12,
            padding: 24,
          }}>
            <span style={{
              fontSize: 12,
              fontWeight: 700,
              padding: '4px 10px',
              borderRadius: 999,
              background: w.is_free ? '#F0FDF4' : '#EFF6FF',
              color: w.is_free ? '#16A34A' : 'var(--osc-blue)',
            }}>
              {w.is_free ? 'FREE' : `Rs. ${w.fee}`}
            </span>
            <h3 style={{ fontSize: 18, fontWeight: 700, marginTop: 12, marginBottom: 6 }}>{w.title}</h3>
            <p style={{ color: 'var(--osc-gray)', fontSize: 14, marginBottom: 16, lineHeight: 1.5 }}>
              {w.description}
            </p>
            <div style={{ fontSize: 13, color: 'var(--osc-gray)', marginBottom: 16, display: 'flex', flexWrap: 'wrap', gap: '4px 14px' }}>
              <span>📅 {w.workshop_date}</span>
              <span>🕒 {w.workshop_time}</span>
              <span>👤 {w.instructor}</span>
            </div>
            <button style={{
              width: '100%',
              background: 'var(--osc-blue)',
              color: 'white',
              padding: 12,
              borderRadius: 8,
              fontWeight: 700,
              border: 'none',
            }}>
              Register
            </button>
          </div>
        ))}
      </div>

      {(!workshops || workshops.length === 0) && (
        <p style={{ color: 'var(--osc-gray)', textAlign: 'center', padding: 40 }}>
          No workshops scheduled right now. Check back soon!
        </p>
      )}
    </div>
  )
}