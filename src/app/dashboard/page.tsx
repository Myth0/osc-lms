import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { logout } from '@/app/actions/auth'
import { getProfile } from '@/lib/supabase/getProfile'
import { submitAssignment } from '@/app/actions/assignments'
import { markRecordingWatched } from '@/app/actions/progress'
import Link from 'next/link'
import type { AssignmentRow, EnrollmentRow, LiveClassRow, QuizRow, RecordingRow } from '@/lib/db-types'
import { asRows } from '@/lib/db-types'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const profile = await getProfile()

  if (profile?.role === 'admin') {
    redirect('/admin')
  }
  if (profile?.role === 'instructor') {
    redirect('/instructor')
  }

  const { data: rawEnrollments } = await supabase
    .from('enrollments')
    .select('id, batches(id, batch_name, instructor, schedule, courses(title))')
    .eq('student_id', user.id)
  const enrollments = asRows<EnrollmentRow>(rawEnrollments)

  const batchIds = enrollments?.map((e: EnrollmentRow) => e.batches?.id).filter(Boolean) ?? []

  const { data: liveClasses } = batchIds.length > 0
    ? await supabase
        .from('live_classes')
        .select('*, batches(batch_name)')
        .in('batch_id', batchIds)
        .order('class_date', { ascending: true })
    : { data: [] }

  const { data: allRecordings } = batchIds.length > 0
    ? await supabase
        .from('recordings')
        .select('*, batches(batch_name)')
        .in('batch_id', batchIds)
        .order('recorded_date', { ascending: false })
    : { data: [] }
  const recordings = allRecordings?.slice(0, 5)

  const recordingIds = allRecordings?.map((r) => r.id) ?? []
  const { data: myViews } = recordingIds.length > 0
    ? await supabase.from('recording_views').select('recording_id').eq('student_id', user.id).in('recording_id', recordingIds)
    : { data: [] }
  const watchedIds = new Set(myViews?.map((v) => v.recording_id))

  const { data: myCertificates } = await supabase
    .from('certificates')
    .select('*')
    .eq('student_id', user.id)
    .eq('status', 'valid')

  const { data: assignments } = batchIds.length > 0
    ? await supabase
        .from('assignments')
        .select('*, batches(batch_name)')
        .in('batch_id', batchIds)
        .order('deadline', { ascending: true })
    : { data: [] }

  const assignmentIds = assignments?.map((a) => a.id) ?? []
  const { data: mySubmissions } = assignmentIds.length > 0
    ? await supabase.from('submissions').select('*').in('assignment_id', assignmentIds).eq('student_id', user.id)
    : { data: [] }
  const submissionMap = new Map(mySubmissions?.map((s) => [s.assignment_id, s]))

  const { data: quizzes } = batchIds.length > 0
    ? await supabase.from('quizzes').select('*, batches(batch_name)').in('batch_id', batchIds)
    : { data: [] }

  const quizIds = quizzes?.map((q) => q.id) ?? []
  const { data: myAttempts } = quizIds.length > 0
    ? await supabase.from('quiz_attempts').select('*').in('quiz_id', quizIds).eq('student_id', user.id)
    : { data: [] }

  // Progress calculation per batch
  const mySubmittedIds = new Set(mySubmissions?.map((s) => s.assignment_id))
  const myAttemptedQuizIds = new Set(myAttempts?.map((a) => a.quiz_id))

  function calcBatchProgress(batchId: string | undefined) {
    const totalRecordings = allRecordings?.filter((r: RecordingRow) => r.batch_id === batchId).length ?? 0
    const watchedCount = allRecordings?.filter((r: RecordingRow) => r.batch_id === batchId && watchedIds.has(r.id)).length ?? 0

    const batchAssignments = assignments?.filter((a: AssignmentRow) => a.batch_id === batchId) ?? []
    const submittedCount = batchAssignments.filter((a: AssignmentRow) => mySubmittedIds.has(a.id)).length

    const batchQuizzes = quizzes?.filter((q: QuizRow) => q.batch_id === batchId) ?? []
    const attemptedCount = batchQuizzes.filter((q: QuizRow) => myAttemptedQuizIds.has(q.id)).length

    const parts: number[] = []
    if (totalRecordings > 0) parts.push((watchedCount / totalRecordings) * 100)
    if (batchAssignments.length > 0) parts.push((submittedCount / batchAssignments.length) * 100)
    if (batchQuizzes.length > 0) parts.push((attemptedCount / batchQuizzes.length) * 100)

    const overall = parts.length > 0 ? Math.round(parts.reduce((a, b) => a + b, 0) / parts.length) : 0

    return {
      overall,
      recordings: { done: watchedCount, total: totalRecordings },
      assignments: { done: submittedCount, total: batchAssignments.length },
      quizzes: { done: attemptedCount, total: batchQuizzes.length },
    }
  }

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '32px 16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 32 }}>
        <div>
          <h1 style={{ fontSize: 'clamp(20px, 5vw, 26px)', fontWeight: 800 }}>Welcome back, {profile?.full_name || user.email}</h1>
          <p style={{ color: 'var(--osc-gray)' }}>Here&apos;s what&apos;s happening in your courses.</p>
                    <Link href="/dashboard/attendance" style={{ color: 'var(--osc-blue)', fontWeight: 600, fontSize: 14 }}>
            View my attendance &rarr;
          </Link>
        </div>
        <form action={logout}>
          <button type="submit" style={{ padding: '10px 18px', border: '1px solid var(--osc-border)', borderRadius: 8, background: 'white' }}>
            Logout
          </button>
        </form>
      </div>

      <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Upcoming Live Classes</h2>
      <div style={{ display: 'grid', gap: 12, marginBottom: 40 }}>
        {liveClasses?.map((c: LiveClassRow) => (
          <div key={c.id} style={rowCardStyle}>
            <div style={{ minWidth: 0 }}>
              <p style={{ fontWeight: 700 }}>{c.title}</p>
              <p style={{ color: 'var(--osc-gray)', fontSize: 13 }}>
                {c.batches?.batch_name} &middot; {c.class_date} &middot; {c.start_time}
              </p>
            </div>
            <a href={c.meet_url ?? undefined} target="_blank" rel="noopener noreferrer" style={primaryBtnStyle}>
              Join Google Meet
            </a>
          </div>
        ))}
        {(!liveClasses || liveClasses.length === 0) && (
          <p style={{ color: 'var(--osc-gray)', fontSize: 14 }}>No upcoming classes scheduled.</p>
        )}
      </div>

      <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Recent Recordings</h2>
      <div style={{ display: 'grid', gap: 12, marginBottom: 40 }}>
        {recordings?.map((r: RecordingRow) => {
          const watched = watchedIds.has(r.id)
          const markWatched = markRecordingWatched.bind(null, r.id)
          return (
            <div key={r.id} style={rowCardStyle}>
              <div style={{ minWidth: 0 }}>
                <p style={{ fontWeight: 700 }}>{r.title}</p>
                <p style={{ color: 'var(--osc-gray)', fontSize: 13 }}>
                  {r.batches?.batch_name} &middot; {r.recorded_date} &middot; {r.duration}
                </p>
              </div>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                {watched ? (
                  <span style={{ color: '#16A34A', fontSize: 13, fontWeight: 600 }}>✓ Watched</span>
                ) : (
                  <form action={markWatched}>
                    <button type="submit" style={{ color: 'var(--osc-gray)', background: 'none', border: '1px solid var(--osc-border)', borderRadius: 6, padding: '4px 10px', cursor: 'pointer', fontSize: 12 }}>
                      Mark Watched
                    </button>
                  </form>
                )}
                <a href={r.video_url ?? undefined} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--osc-blue)', fontWeight: 700, fontSize: 14 }}>
                  ▶ Watch
                </a>
              </div>
            </div>
          )
        })}
        {(!recordings || recordings.length === 0) && (
          <p style={{ color: 'var(--osc-gray)', fontSize: 14 }}>No recordings available yet.</p>
        )}
      </div>

      <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>My Batches</h2>
      <div style={{ display: 'grid', gap: 16, marginBottom: 24 }}>
        {enrollments?.map((e: EnrollmentRow) => {
          const progress = calcBatchProgress(e.batches?.id)
          return (
            <div key={e.id} style={{
              background: 'white',
              border: '1px solid var(--osc-border)',
              borderRadius: 12,
              padding: 24,
            }}>
              <span style={{
                fontSize: 12, fontWeight: 700, background: '#EFF6FF', color: 'var(--osc-blue)',
                padding: '4px 10px', borderRadius: 999,
              }}>
                {e.batches?.batch_name}
              </span>
              <h3 style={{ fontSize: 20, fontWeight: 700, margin: '12px 0 6px' }}>
                {e.batches?.courses?.title}
              </h3>
              <p style={{ color: 'var(--osc-gray)', fontSize: 14, marginBottom: 16 }}>
                👤 {e.batches?.instructor} &nbsp; 🕒 {e.batches?.schedule}
              </p>

              <div style={{ marginBottom: 8, display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span style={{ fontWeight: 600 }}>Course Progress</span>
                <span style={{ fontWeight: 700, color: 'var(--osc-blue)' }}>{progress.overall}%</span>
              </div>
              <div style={{ background: 'var(--osc-border)', borderRadius: 999, height: 8, overflow: 'hidden', marginBottom: 12 }}>
                <div style={{
                  width: `${progress.overall}%`, height: '100%', background: 'var(--osc-blue)',
                  borderRadius: 999, transition: 'width 0.3s ease',
                }} />
              </div>
              <div style={{ display: 'flex', gap: '4px 16px', flexWrap: 'wrap', fontSize: 12, color: 'var(--osc-gray)' }}>
                <span>Recordings: {progress.recordings.done}/{progress.recordings.total}</span>
                <span>Assignments: {progress.assignments.done}/{progress.assignments.total}</span>
                <span>Quizzes: {progress.quizzes.done}/{progress.quizzes.total}</span>
              </div>
            </div>
          )
        })}
      </div>

      {(!enrollments || enrollments.length === 0) && (
        <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, padding: 40, textAlign: 'center' }}>
          <p style={{ color: 'var(--osc-gray)' }}>
            You&apos;re not enrolled in any batch yet. Browse our <Link href="/courses" style={{ color: 'var(--osc-blue)', fontWeight: 600 }}>courses</Link> to get started.
          </p>
        </div>
      )}

      <h2 style={{ fontSize: 18, fontWeight: 700, margin: '40px 0 16px' }}>Assignments</h2>
      <div style={{ display: 'grid', gap: 12, marginBottom: 24 }}>
        {assignments?.map((a: AssignmentRow) => {
          const mySub = submissionMap.get(a.id)
          const isPastDeadline = new Date(a.deadline) < new Date()
          return (
            <div key={a.id} style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', flexWrap: 'wrap', gap: 8 }}>
                <div style={{ minWidth: 0 }}>
                  <p style={{ fontWeight: 700 }}>{a.title}</p>
                  <p style={{ color: 'var(--osc-gray)', fontSize: 13, marginTop: 2 }}>
                    {a.batches?.batch_name} &middot; Due {new Date(a.deadline).toLocaleString()} &middot; {a.max_marks} marks
                  </p>
                  <p style={{ fontSize: 13, marginTop: 8 }}>{a.instructions}</p>
                  {a.resource_url && (
                    <a href={a.resource_url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--osc-blue)', fontSize: 13 }}>
                      View Resource
                    </a>
                  )}
                </div>
                {mySub?.marks != null && (
                  <span style={{ fontSize: 12, fontWeight: 700, background: '#F0FDF4', color: '#16A34A', padding: '4px 10px', borderRadius: 999, whiteSpace: 'nowrap' }}>
                    {mySub.marks}/{a.max_marks}
                  </span>
                )}
              </div>

              {mySub ? (
                <div style={{ marginTop: 12, padding: 10, background: '#F8FAFC', borderRadius: 8, fontSize: 13 }}>
                  Submitted: <a href={mySub.submission_url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--osc-blue)' }}>View your submission</a>
                  {mySub.feedback && <p style={{ marginTop: 4, color: 'var(--osc-gray)' }}>Feedback: {mySub.feedback}</p>}
                </div>
              ) : (
                <form action={submitAssignment.bind(null, a.id)} style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <input name="submission_url" placeholder="Paste your submission link (Drive, GitHub, etc.)" required
                    style={{ flex: '1 1 200px', minWidth: 0, padding: 8, border: '1px solid var(--osc-border)', borderRadius: 8, fontSize: 13 }} />
                  <button type="submit" style={{ background: 'var(--osc-blue)', color: 'white', padding: '8px 16px', borderRadius: 8, fontWeight: 700, border: 'none', fontSize: 13 }}>
                    Submit
                  </button>
                </form>
              )}
              {isPastDeadline && !mySub && (
                <p style={{ color: '#DC2626', fontSize: 12, marginTop: 6 }}>Deadline has passed.</p>
              )}
            </div>
          )
        })}
        {(!assignments || assignments.length === 0) && (
          <p style={{ color: 'var(--osc-gray)', fontSize: 14 }}>No assignments posted yet.</p>
        )}
      </div>

      <h2 style={{ fontSize: 18, fontWeight: 700, margin: '40px 0 16px' }}>Quizzes</h2>
      <div style={{ display: 'grid', gap: 12, marginBottom: 24 }}>
        {quizzes?.map((q: QuizRow) => {
          const attempts = myAttempts?.filter((a) => a.quiz_id === q.id) ?? []
          const attemptsUsed = attempts.length
          const bestAttempt = [...attempts].sort((a, b) => b.score - a.score)[0]
          const canAttempt = attemptsUsed < q.max_attempts

          return (
            <div key={q.id} style={rowCardStyle}>
              <div style={{ minWidth: 0 }}>
                <p style={{ fontWeight: 700 }}>{q.title}</p>
                <p style={{ color: 'var(--osc-gray)', fontSize: 13 }}>
                  {q.batches?.batch_name} &middot; {q.time_limit_minutes} min &middot; Pass at {q.passing_percentage}% &middot; Attempts: {attemptsUsed}/{q.max_attempts}
                </p>
                {bestAttempt && (
                  <p style={{ fontSize: 13, marginTop: 4, fontWeight: 600, color: bestAttempt.passed ? '#16A34A' : '#DC2626' }}>
                    Best: {bestAttempt.score}/{bestAttempt.total_questions} — {bestAttempt.passed ? 'PASSED' : 'FAILED'}
                  </p>
                )}
              </div>
              {canAttempt ? (
                <Link href={`/dashboard/quiz/${q.id}`} style={primaryBtnStyle}>
                  {attemptsUsed > 0 ? 'Retake Quiz' : 'Start Quiz'}
                </Link>
              ) : (
                <span style={{ color: 'var(--osc-gray)', fontSize: 13 }}>No attempts left</span>
              )}
            </div>
          )
        })}
        {(!quizzes || quizzes.length === 0) && (
          <p style={{ color: 'var(--osc-gray)', fontSize: 14 }}>No quizzes available yet.</p>
        )}
      </div>

      {myCertificates && myCertificates.length > 0 && (
        <>
          <h2 style={{ fontSize: 18, fontWeight: 700, margin: '40px 0 16px' }}>My Certificates</h2>
          <div style={{ display: 'grid', gap: 12, marginBottom: 24 }}>
            {myCertificates.map((c) => (
              <div key={c.id} style={rowCardStyle}>
                <div style={{ minWidth: 0 }}>
                  <p style={{ fontWeight: 700 }}>{c.course_title}</p>
                  <p style={{ color: 'var(--osc-gray)', fontSize: 13, wordBreak: 'break-all' }}>Certificate ID: {c.certificate_code}</p>
                </div>
                <a href="/verify" style={{ color: 'var(--osc-blue)', fontWeight: 700, fontSize: 14 }}>View</a>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

const rowCardStyle = {
  background: 'white',
  border: '1px solid var(--osc-border)',
  borderRadius: 12,
  padding: 20,
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  flexWrap: 'wrap' as const,
  gap: 12,
}

const primaryBtnStyle = {
  background: 'var(--osc-blue)',
  color: 'white',
  padding: '10px 20px',
  borderRadius: 8,
  fontWeight: 700,
  fontSize: 14,
  whiteSpace: 'nowrap' as const,
}