import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import type { AttendanceRow, EnrollmentRow } from '@/lib/db-types'
import { asRows } from '@/lib/db-types'

export default async function StudentAttendancePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: rawEnrollments } = await supabase
    .from('enrollments')
    .select('id, batches(id, batch_name, courses(title))')
    .eq('student_id', user.id)
  const enrollments = asRows<EnrollmentRow>(rawEnrollments)

  // The database only returns this student's own rows
  const { data: records } = await supabase
    .from('attendance')
    .select('*, live_classes(title, class_date)')
    .eq('student_id', user.id)
    .order('marked_at', { ascending: false })

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '32px 16px' }}>
      <Link href="/dashboard" style={{ color: 'var(--osc-blue)', fontSize: 14 }}>&larr; Back to dashboard</Link>
      <h1 style={{ fontSize: 'clamp(20px, 5vw, 26px)', fontWeight: 800, margin: '12px 0 24px' }}>My Attendance</h1>

      {enrollments?.map((e: EnrollmentRow) => {
        const batchRecords = records?.filter((r: AttendanceRow) => r.batch_id === e.batches?.id) ?? []
        const present = batchRecords.filter((r: AttendanceRow) => r.status === 'present').length
        const total = batchRecords.length
        const pct = total > 0 ? Math.round((present / total) * 100) : 0

        return (
          <div key={e.id} style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, padding: 24, marginBottom: 20 }}>
            <p style={{ fontWeight: 700, fontSize: 18 }}>{e.batches?.courses?.title} — {e.batches?.batch_name}</p>

            {total === 0 ? (
              <p style={{ color: 'var(--osc-gray)', fontSize: 14, marginTop: 8 }}>
                Attendance has not been marked for any class yet.
              </p>
            ) : (
              <>
                <div style={{ margin: '14px 0 8px', display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ fontWeight: 600 }}>Attended {present} of {total} classes</span>
                  <span style={{ fontWeight: 700, color: 'var(--osc-blue)' }}>{pct}%</span>
                </div>
                <div style={{ background: 'var(--osc-border)', borderRadius: 999, height: 8, overflow: 'hidden', marginBottom: 16 }}>
                  <div style={{ width: `${pct}%`, height: '100%', background: 'var(--osc-blue)', borderRadius: 999 }} />
                </div>

                {batchRecords.map((r: AttendanceRow) => (
                  <div key={r.id} style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8,
                    padding: '10px 0', borderTop: '1px solid var(--osc-border)',
                  }}>
                    <div>
                      <p style={{ fontWeight: 600, fontSize: 14 }}>{r.live_classes?.title}</p>
                      <p style={{ color: 'var(--osc-gray)', fontSize: 12 }}>{r.live_classes?.class_date}</p>
                    </div>
                    <span style={{
                      fontSize: 12, fontWeight: 700, padding: '3px 12px', borderRadius: 999,
                      background: r.status === 'present' ? '#F0FDF4' : '#FEF2F2',
                      color: r.status === 'present' ? '#16A34A' : '#DC2626',
                    }}>
                      {r.status.toUpperCase()}
                    </span>
                  </div>
                ))}
              </>
            )}
          </div>
        )
      })}

      {(!enrollments || enrollments.length === 0) && (
        <p style={{ color: 'var(--osc-gray)', fontSize: 14 }}>You are not enrolled in any batch yet.</p>
      )}
    </div>
  )
}