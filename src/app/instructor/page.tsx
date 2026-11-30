import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import type { BatchRef } from '@/lib/db-types'

export default async function InstructorHomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Row Level Security already restricts this to batches where instructor_id = this user's id,
  // but we filter explicitly here too for clarity.
  const { data: batches } = await supabase
    .from('batches')
    .select('*, courses(title)')
    .eq('instructor_id', user?.id)

  return (
    <div>
      <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 24 }}>My Batches</h1>

      <div style={{ display: 'grid', gap: 16 }}>
        {batches?.map((b: BatchRef) => (
          <Link
            key={b.id}
            href={`/instructor/batches/${b.id}`}
            style={{
              display: 'block',
              background: 'white',
              border: '1px solid var(--osc-border)',
              borderRadius: 12,
              padding: 24,
            }}
          >
            <span style={{
              fontSize: 12, fontWeight: 700, background: '#EFF6FF', color: 'var(--osc-blue)',
              padding: '4px 10px', borderRadius: 999,
            }}>
              {b.batch_name}
            </span>
            <h3 style={{ fontSize: 20, fontWeight: 700, margin: '12px 0 6px' }}>
              {b.courses?.title}
            </h3>
            <p style={{ color: 'var(--osc-gray)', fontSize: 14 }}>🕒 {b.schedule}</p>
          </Link>
        ))}
      </div>

      {(!batches || batches.length === 0) && (
        <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, padding: 40, textAlign: 'center' }}>
          <p style={{ color: 'var(--osc-gray)' }}>You have not been assigned to any batch yet.</p>
        </div>
      )}
    </div>
  )
}