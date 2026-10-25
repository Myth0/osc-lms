import { createClient } from '@/lib/supabase/server'
import { enrollStudent, unenrollStudent } from '@/app/actions/enrollments'
import { assignInstructorToBatch } from '@/app/actions/batches'
import { issueCertificate, revokeCertificate } from '@/app/actions/certificates'
import Link from 'next/link'

// Minimum attendance (in percent) for a student to be suggested for a certificate.
// Change this number to change the rule.
const MIN_ATTENDANCE_PERCENT = 75

export default async function BatchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const { data: batch } = await supabase
    .from('batches')
    .select('*, courses(title)')
    .eq('id', id)
    .single()

  const { data: enrollments } = await supabase
    .from('enrollments')
    .select('id, student_id')
    .eq('batch_id', id)

  const { data: instructors } = await supabase
    .from('profiles')
    .select('id, full_name')
    .eq('role', 'instructor')
  const assignInstructor = assignInstructorToBatch.bind(null, id)

  // Certificate suggestion logic:
  // verified payment + batch end date passed + attendance at or above the minimum
  const { data: verifiedPayments } = await supabase
    .from('payments')
    .select('student_id')
    .eq('batch_id', id)
    .eq('status', 'verified')
  const paidStudentIds = new Set(verifiedPayments?.map((p) => p.student_id))
  const batchEnded = batch?.end_date ? new Date(batch.end_date) < new Date() : false

  // Attendance for this batch
  const { data: attendanceRecords } = await supabase
    .from('attendance')
    .select('student_id, live_class_id, status')
    .eq('batch_id', id)
  const markedClassIds = new Set(attendanceRecords?.map((r) => r.live_class_id))
  const totalMarked = markedClassIds.size

  function attendanceFor(studentId: string) {
    const present = attendanceRecords?.filter((r) => r.student_id === studentId && r.status === 'present').length ?? 0
    const pct = totalMarked > 0 ? Math.round((present / totalMarked) * 100) : 0
    return { present, pct }
  }

  const { data: existingCerts } = await supabase
    .from('certificates')
    .select('*')
    .eq('batch_id', id)
  const certifiedStudentIds = new Set(existingCerts?.map((c) => c.student_id))

  const { data: allStudents } = await supabase
    .from('profiles')
    .select('id, full_name')
    .eq('role', 'student')

  const studentMap = new Map(allStudents?.map((s) => [s.id, s.full_name]))
  const enrolledWithNames = enrollments?.map((e) => ({
    ...e,
    full_name: studentMap.get(e.student_id) || e.student_id,
  }))

  const enrolledIds = new Set(enrollments?.map((e) => e.student_id))
  const availableStudents = allStudents?.filter((s) => !enrolledIds.has(s.id))

  return (
    <div>
      <Link href="/admin/batches" style={{ color: 'var(--osc-blue)', fontSize: 14 }}>&larr; Back to Batches</Link>
      <h1 style={{ fontSize: 26, fontWeight: 800, margin: '12px 0 4px' }}>
        {batch?.courses?.title} — {batch?.batch_name}
      </h1>
      <p style={{ color: 'var(--osc-gray)', marginBottom: 24 }}>{batch?.instructor} &middot; {batch?.schedule}</p>

      {/* Assign Instructor */}
      <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, padding: 24, marginBottom: 32 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Assign Instructor</h2>
        <p style={{ color: 'var(--osc-gray)', fontSize: 13, marginBottom: 12 }}>
          Currently assigned: <strong>{batch?.instructor || 'None'}</strong>
        </p>
        <form action={assignInstructor} style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <select name="instructor_id" required style={{ ...inputStyle, flex: 1, minWidth: 180 }}>
            <option value="">Select an instructor</option>
            {instructors?.map((i) => (
              <option key={i.id} value={i.id}>{i.full_name || i.id}</option>
            ))}
          </select>
          <button type="submit" style={{
            background: 'var(--osc-blue)', color: 'white', padding: '10px 24px', borderRadius: 8, fontWeight: 700, border: 'none',
          }}>
            Assign
          </button>
        </form>
      </div>

      {/* Enroll a Student */}
      <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, padding: 24, marginBottom: 32 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Enroll a Student</h2>
        <form action={enrollStudent} style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <input type="hidden" name="batch_id" value={id} />
          <select name="student_id" required style={{ ...inputStyle, flex: 1, minWidth: 180 }}>
            <option value="">Select a student</option>
            {availableStudents?.map((s) => (
              <option key={s.id} value={s.id}>{s.full_name || s.id}</option>
            ))}
          </select>
          <button type="submit" style={{
            background: 'var(--osc-blue)', color: 'white', padding: '10px 24px', borderRadius: 8, fontWeight: 700, border: 'none',
          }}>
            Enroll
          </button>
        </form>
      </div>

      {/* Certificates */}
      <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, padding: 24, marginBottom: 32 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Certificates</h2>
        <p style={{ color: 'var(--osc-gray)', fontSize: 13, marginBottom: 16 }}>
          Suggested = payment verified, batch end date passed, and attendance of at least {MIN_ATTENDANCE_PERCENT}%.
          You approve every certificate before it&apos;s issued, and you can issue one manually at any time.
        </p>
        {enrolledWithNames?.map((e) => {
          const isPaid = paidStudentIds.has(e.student_id)
          const isCertified = certifiedStudentIds.has(e.student_id)
          const att = attendanceFor(e.student_id)
          const meetsAttendance = totalMarked > 0 && att.pct >= MIN_ATTENDANCE_PERCENT
          const suggested = isPaid && batchEnded && meetsAttendance && !isCertified

          return (
            <div key={e.id} style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              flexWrap: 'wrap', gap: 8, padding: '10px 0', borderTop: '1px solid var(--osc-border)',
            }}>
              <div>
                <span style={{ fontSize: 14 }}>{e.full_name}</span>
                {suggested && (
                  <span style={{ marginLeft: 10, fontSize: 11, fontWeight: 700, color: '#16A34A', background: '#F0FDF4', padding: '2px 8px', borderRadius: 999 }}>
                    SUGGESTED
                  </span>
                )}
                {isCertified && (
                  <span style={{ marginLeft: 10, fontSize: 11, fontWeight: 700, color: 'var(--osc-blue)', background: '#EFF6FF', padding: '2px 8px', borderRadius: 999 }}>
                    ISSUED
                  </span>
                )}
                <p style={{ color: 'var(--osc-gray)', fontSize: 12, marginTop: 2 }}>
                  Payment: {isPaid ? 'verified' : 'not verified'} &middot;{' '}
                  Attendance: {totalMarked > 0 ? `${att.pct}% (${att.present}/${totalMarked})` : 'none recorded'}
                </p>
              </div>
              {!isCertified && (
                <form action={issueCertificate.bind(null, id, e.student_id)}>
                  <button type="submit" style={{ color: 'var(--osc-blue)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                    Issue Certificate
                  </button>
                </form>
              )}
            </div>
          )
        })}
        {(!enrolledWithNames || enrolledWithNames.length === 0) && (
          <p style={{ color: 'var(--osc-gray)', fontSize: 14 }}>No students enrolled yet.</p>
        )}
      </div>

      {/* Issued Certificates */}
      <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, padding: 24, marginBottom: 32 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Issued Certificates</h2>
        {existingCerts?.map((c) => (
          <div key={c.id} style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            flexWrap: 'wrap', gap: 8, padding: '10px 0', borderTop: '1px solid var(--osc-border)',
          }}>
            <div>
              <p style={{ fontWeight: 600, fontSize: 14 }}>{c.student_name} — {c.certificate_code}</p>
              <p style={{ color: 'var(--osc-gray)', fontSize: 13 }}>Issued {c.issue_date} &middot; {c.status.toUpperCase()}</p>
            </div>
            {c.status === 'valid' && (
              <form action={revokeCertificate.bind(null, c.id, id)}>
                <button type="submit" style={{ color: '#DC2626', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13 }}>
                  Revoke
                </button>
              </form>
            )}
          </div>
        ))}
        {(!existingCerts || existingCerts.length === 0) && (
          <p style={{ color: 'var(--osc-gray)', fontSize: 14 }}>No certificates issued yet.</p>
        )}
      </div>

      {/* Enrolled students */}
      <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, overflow: 'hidden' }}>
        <div className="table-scroll">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14, minWidth: 300 }}>
            <thead>
              <tr style={{ background: '#F1F5F9', textAlign: 'left' }}>
                <th style={thStyle}>Student</th>
                <th style={thStyle}></th>
              </tr>
            </thead>
            <tbody>
              {enrolledWithNames?.map((e) => (
                <tr key={e.id} style={{ borderTop: '1px solid var(--osc-border)' }}>
                  <td style={tdStyle}>{e.full_name}</td>
                  <td style={tdStyle}>
                    <form action={unenrollStudent.bind(null, e.id, id)}>
                      <button type="submit" style={{ color: '#DC2626', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13 }}>
                        Remove
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {(!enrolledWithNames || enrolledWithNames.length === 0) && (
          <p style={{ color: 'var(--osc-gray)', textAlign: 'center', padding: 24 }}>No students enrolled in this batch yet.</p>
        )}
      </div>
    </div>
  )
}

const inputStyle = { padding: 10, border: '1px solid var(--osc-border)', borderRadius: 8, fontSize: 14, boxSizing: 'border-box' as const }
const thStyle = { padding: '12px 16px', fontWeight: 600, color: 'var(--osc-gray)', fontSize: 12, textTransform: 'uppercase' as const }
const tdStyle = { padding: '12px 16px' }