import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { markAttendance } from '@/app/actions/attendance'

export default async function InstructorAttendancePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Only the instructor assigned to this batch can open this page
  const { data: batch } = await supabase
    .from('batches')
    .select('*, courses(title)')
    .eq('id', id)
    .eq('instructor_id', user?.id)
    .single()

  if (!batch) {
    notFound()
  }

  const { data: classes } = await supabase
    .from('live_classes')
    .select('*')
    .eq('batch_id', id)
    .order('class_date', { ascending: false })

  const { data: enrollments } = await supabase
    .from('enrollments')
    .select('student_id')
    .eq('batch_id', id)

  const { data: profiles } = await supabase.from('profiles').select('id, full_name')
  const { data: records } = await supabase.from('attendance').select('*').eq('batch_id', id)

  const nameMap = new Map(profiles?.map((p) => [p.id, p.full_name]))
  const students = enrollments?.map((e) => ({
    id: e.student_id as string,
    name: (nameMap.get(e.student_id) as string) || 'Student',
  })) ?? []

  const presentSet = new Set(
    records?.filter((r) => r.status === 'present').map((r) => `${r.live_class_id}:${r.student_id}`)
  )
  const markedClassIds = new Set(records?.map((r) => r.live_class_id))
  const totalMarked = markedClassIds.size

  function studentSummary(studentId: string) {
    const present = records?.filter((r) => r.student_id === studentId && r.status === 'present').length ?? 0
    const pct = totalMarked > 0 ? Math.round((present / totalMarked) * 100) : 0
    return { present, pct }
  }

  return (
    <div>
      <Link href={`/instructor/batches/${id}`} style={{ color: 'var(--osc-blue)', fontSize: 14 }}>&larr; Back to batch</Link>
      <h1 style={{ fontSize: 26, fontWeight: 800, margin: '12px 0 4px' }}>
        Attendance — {batch.courses?.title} {batch.batch_name}
      </h1>
      <p style={{ color: 'var(--osc-gray)', marginBottom: 24 }}>
        Tick the students who attended each class, then save. You can come back and edit it any time.
      </p>

      {/* Summary per student */}
      <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, overflow: 'hidden', marginBottom: 32 }}>
        <div className="table-scroll">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14, minWidth: 360 }}>
            <thead>
              <tr style={{ background: '#F1F5F9', textAlign: 'left' }}>
                <th style={thStyle}>Student</th>
                <th style={thStyle}>Attended</th>
                <th style={thStyle}>Attendance</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => {
                const sum = studentSummary(s.id)
                return (
                  <tr key={s.id} style={{ borderTop: '1px solid var(--osc-border)' }}>
                    <td style={tdStyle}>{s.name}</td>
                    <td style={tdStyle}>{sum.present} / {totalMarked}</td>
                    <td style={tdStyle}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 80, background: 'var(--osc-border)', borderRadius: 999, height: 6, overflow: 'hidden' }}>
                          <div style={{ width: `${sum.pct}%`, height: '100%', background: 'var(--osc-blue)' }} />
                        </div>
                        <span style={{ fontSize: 12, color: 'var(--osc-gray)' }}>{sum.pct}%</span>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {students.length === 0 && (
          <p style={{ color: 'var(--osc-gray)', textAlign: 'center', padding: 24 }}>No students enrolled in this batch yet.</p>
        )}
      </div>

      {/* One card per class */}
      {classes?.map((c) => {
        const isMarked = markedClassIds.has(c.id)
        return (
          <div key={c.id} style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, padding: 24, marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
              <div>
                <p style={{ fontWeight: 700 }}>{c.title}</p>
                <p style={{ color: 'var(--osc-gray)', fontSize: 13 }}>{c.class_date} &middot; {c.start_time}</p>
              </div>
              <span style={{
                fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 999,
                background: isMarked ? '#F0FDF4' : '#FFFBEB',
                color: isMarked ? '#16A34A' : '#D97706',
              }}>
                {isMarked ? 'MARKED' : 'NOT MARKED YET'}
              </span>
            </div>

            {students.length > 0 ? (
              <form action={markAttendance.bind(null, c.id)}>
                <div style={{ display: 'grid', gap: 8, marginBottom: 14 }}>
                  {students.map((s) => (
                    <label key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        name={`present_${s.id}`}
                        defaultChecked={presentSet.has(`${c.id}:${s.id}`)}
                      />
                      {s.name}
                    </label>
                  ))}
                </div>
                <button type="submit" style={{
                  background: 'var(--osc-blue)', color: 'white', padding: '10px 20px', borderRadius: 8, fontWeight: 700, border: 'none',
                }}>
                  Save Attendance
                </button>
              </form>
            ) : (
              <p style={{ color: 'var(--osc-gray)', fontSize: 14 }}>No students to mark.</p>
            )}
          </div>
        )
      })}

      {(!classes || classes.length === 0) && (
        <p style={{ color: 'var(--osc-gray)', fontSize: 14 }}>
          No live classes yet. Schedule a class on the batch page first, then come back to mark attendance.
        </p>
      )}
    </div>
  )
}

const thStyle = { padding: '12px 16px', fontWeight: 600, color: 'var(--osc-gray)', fontSize: 12, textTransform: 'uppercase' as const }
const tdStyle = { padding: '12px 16px' }