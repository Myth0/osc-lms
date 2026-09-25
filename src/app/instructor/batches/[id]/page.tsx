import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { createLiveClass, deleteLiveClass } from '@/app/actions/liveClasses'
import { createRecording, deleteRecording } from '@/app/actions/recordings'
import { createAssignment, deleteAssignment, gradeSubmission } from '@/app/actions/assignments'
import { createQuiz, deleteQuiz, addQuestion, deleteQuestion } from '@/app/actions/quizzes'
import Link from 'next/link'

export default async function InstructorBatchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Security check: only load this batch if it's actually assigned to the logged-in instructor.
  // Even if someone guesses another batch's URL, this blocks it server-side.
  const { data: batch } = await supabase
    .from('batches')
    .select('*, courses(title)')
    .eq('id', id)
    .eq('instructor_id', user?.id)
    .single()

  if (!batch) {
    notFound()
  }
  const { data: liveClasses } = await supabase
    .from('live_classes')
    .select('*')
    .eq('batch_id', id)
    .order('class_date', { ascending: true })

  const createClassForThisBatch = createLiveClass.bind(null, id)
    const createRecordingForThisBatch = createRecording.bind(null, id)
      const createAssignmentForThisBatch = createAssignment.bind(null, id)
      
  // Batch-wide progress: recordings watched, assignments submitted, quizzes attempted, per enrolled student
  const { data: batchRecordings } = await supabase.from('recordings').select('id').eq('batch_id', id)
  const { data: batchAssignmentsForProgress } = await supabase.from('assignments').select('id').eq('batch_id', id)
  const { data: batchQuizzesForProgress } = await supabase.from('quizzes').select('id').eq('batch_id', id)

  const recIds = batchRecordings?.map((r) => r.id) ?? []
  const assignIds = batchAssignmentsForProgress?.map((a) => a.id) ?? []
  const quizIdsForProgress = batchQuizzesForProgress?.map((q) => q.id) ?? []

  const { data: allViewsForProgress } = recIds.length > 0
    ? await supabase.from('recording_views').select('student_id, recording_id').in('recording_id', recIds)
    : { data: [] }
  const { data: allSubsForProgress } = assignIds.length > 0
    ? await supabase.from('submissions').select('student_id, assignment_id').in('assignment_id', assignIds)
    : { data: [] }
  const { data: allAttemptsForProgress } = quizIdsForProgress.length > 0
    ? await supabase.from('quiz_attempts').select('student_id, quiz_id').in('quiz_id', quizIdsForProgress)
    : { data: [] }

  function calcStudentProgress(studentId: string) {
    const watched = allViewsForProgress?.filter((v) => v.student_id === studentId).length ?? 0
    const submitted = allSubsForProgress?.filter((s) => s.student_id === studentId).length ?? 0
    const attempted = allAttemptsForProgress?.filter((a) => a.student_id === studentId).length ?? 0

    const parts: number[] = []
    if (recIds.length > 0) parts.push((watched / recIds.length) * 100)
    if (assignIds.length > 0) parts.push((submitted / assignIds.length) * 100)
    if (quizIdsForProgress.length > 0) parts.push((attempted / quizIdsForProgress.length) * 100)

    return parts.length > 0 ? Math.round(parts.reduce((a, b) => a + b, 0) / parts.length) : 0
  }

  const { data: assignments } = await supabase
    .from('assignments')
    .select('*')
    .eq('batch_id', id)
    .order('created_at', { ascending: false })

  const assignmentIds = assignments?.map((a) => a.id) ?? []
  const { data: allSubmissions } = assignmentIds.length > 0
    ? await supabase.from('submissions').select('*').in('assignment_id', assignmentIds)
    : { data: [] }
    
  const createQuizForThisBatch = createQuiz.bind(null, id)

  const { data: quizzes } = await supabase
    .from('quizzes')
    .select('*')
    .eq('batch_id', id)
    .order('created_at', { ascending: false })

  const quizIds = quizzes?.map((q) => q.id) ?? []
  const { data: allQuestions } = quizIds.length > 0
    ? await supabase.from('questions').select('*').in('quiz_id', quizIds)
    : { data: [] }

  const { data: recordings } = await supabase
    .from('recordings')
    .select('*')
    .eq('batch_id', id)
    .order('recorded_date', { ascending: false })
  const { data: enrollments } = await supabase
    .from('enrollments')
    .select('id, student_id')
    .eq('batch_id', id)

  const { data: allStudents } = await supabase
    .from('profiles')
    .select('id, full_name')

  const studentMap = new Map(allStudents?.map((s) => [s.id, s.full_name]))

  return (
    <div>
      <Link href="/instructor" style={{ color: 'var(--osc-blue)', fontSize: 14 }}>&larr; Back to My Batches</Link>
      <h1 style={{ fontSize: 26, fontWeight: 800, margin: '12px 0 4px' }}>
        {batch.courses?.title} — {batch.batch_name}
      </h1>
      <p style={{ color: 'var(--osc-gray)', marginBottom: 24 }}>{batch.schedule}</p>
      <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, padding: 24, marginBottom: 32 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Schedule a Live Class</h2>
        <form action={createClassForThisBatch} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <input name="title" placeholder="Class Title (e.g. Class 10 — Layout Basics)" required style={inputStyle} />
          <input name="meet_url" placeholder="Google Meet URL" required style={inputStyle} />
          <input name="class_date" type="date" required style={inputStyle} />
          <div style={{ display: 'flex', gap: 8 }}>
            <input name="start_time" placeholder="Start (e.g. 7:00 PM)" required style={inputStyle} />
            <input name="end_time" placeholder="End (e.g. 8:30 PM)" style={inputStyle} />
          </div>
          <button type="submit" style={{
            gridColumn: '1 / -1', background: 'var(--osc-blue)', color: 'white', padding: 12, borderRadius: 8, fontWeight: 700, border: 'none',
          }}>
            Schedule Class
          </button>
        </form>
      </div>

      <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, padding: 24, marginBottom: 32 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Scheduled Classes</h2>
        {liveClasses?.map((c) => (
          <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderTop: '1px solid var(--osc-border)' }}>
            <div>
              <p style={{ fontWeight: 600, fontSize: 14 }}>{c.title}</p>
              <p style={{ color: 'var(--osc-gray)', fontSize: 13 }}>{c.class_date} &middot; {c.start_time}</p>
            </div>
            <form action={deleteLiveClass.bind(null, c.id, id)}>
              <button type="submit" style={{ color: '#DC2626', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13 }}>
                Delete
              </button>
            </form>
          </div>
        ))}
        {(!liveClasses || liveClasses.length === 0) && (
          <p style={{ color: 'var(--osc-gray)', fontSize: 14 }}>No classes scheduled yet.</p>
        )}
      </div>
            <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, padding: 24, marginBottom: 32 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Upload a Recording</h2>
        <form action={createRecordingForThisBatch} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <input name="title" placeholder="Recording Title (e.g. Class 09 — Color Theory)" required style={inputStyle} />
          <input name="video_url" placeholder="Video URL (YouTube unlisted / Drive link)" required style={inputStyle} />
          <input name="duration" placeholder="Duration (e.g. 1h 20m)" style={inputStyle} />
          <input name="recorded_date" type="date" required style={inputStyle} />
          <button type="submit" style={{
            gridColumn: '1 / -1', background: 'var(--osc-blue)', color: 'white', padding: 12, borderRadius: 8, fontWeight: 700, border: 'none',
          }}>
            Add Recording
          </button>
        </form>
      </div>

      <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, padding: 24, marginBottom: 32 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Recordings</h2>
        {recordings?.map((r) => (
          <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderTop: '1px solid var(--osc-border)' }}>
            <div>
              <p style={{ fontWeight: 600, fontSize: 14 }}>{r.title}</p>
              <p style={{ color: 'var(--osc-gray)', fontSize: 13 }}>{r.recorded_date} &middot; {r.duration}</p>
            </div>
            <form action={deleteRecording.bind(null, r.id, id)}>
              <button type="submit" style={{ color: '#DC2626', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13 }}>
                Delete
              </button>
            </form>
          </div>
        ))}
        {(!recordings || recordings.length === 0) && (
          <p style={{ color: 'var(--osc-gray)', fontSize: 14 }}>No recordings uploaded yet.</p>
        )}
      </div>
            <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, padding: 24, marginBottom: 32 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Create Assignment</h2>
        <form action={createAssignmentForThisBatch} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <input name="title" placeholder="Assignment Title" required style={inputStyle} />
          <input name="resource_url" placeholder="Resource Link (optional)" style={inputStyle} />
          <input name="deadline" type="datetime-local" required style={inputStyle} />
          <input name="max_marks" type="number" placeholder="Max Marks" defaultValue={100} style={inputStyle} />
          <textarea name="instructions" placeholder="Instructions" required style={{ ...inputStyle, gridColumn: '1 / -1', minHeight: 70 }} />
          <button type="submit" style={{
            gridColumn: '1 / -1', background: 'var(--osc-blue)', color: 'white', padding: 12, borderRadius: 8, fontWeight: 700, border: 'none',
          }}>
            Post Assignment
          </button>
        </form>
      </div>

      <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, padding: 24, marginBottom: 32 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Assignments &amp; Submissions</h2>
        {assignments?.map((a) => {
          const subs = allSubmissions?.filter((s) => s.assignment_id === a.id) ?? []
          return (
            <div key={a.id} style={{ padding: '14px 0', borderTop: '1px solid var(--osc-border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <p style={{ fontWeight: 700, fontSize: 14 }}>{a.title}</p>
                  <p style={{ color: 'var(--osc-gray)', fontSize: 12 }}>
                    Due {new Date(a.deadline).toLocaleString()} &middot; {a.max_marks} marks &middot; {subs.length} submission(s)
                  </p>
                </div>
                <form action={deleteAssignment.bind(null, a.id, id)}>
                  <button type="submit" style={{ color: '#DC2626', background: 'none', border: 'none', cursor: 'pointer', fontSize: 12 }}>
                    Delete
                  </button>
                </form>
              </div>
              {subs.length > 0 && (
                <div style={{ marginTop: 10, paddingLeft: 12, borderLeft: '2px solid var(--osc-border)' }}>
                  {subs.map((s) => (
                    <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0' }}>
                      <div style={{ fontSize: 13 }}>
                        <a href={s.submission_url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--osc-blue)' }}>
                          View Submission
                        </a>
                        {s.marks != null && <span style={{ marginLeft: 10, color: 'var(--osc-gray)' }}>Graded: {s.marks}/{a.max_marks}</span>}
                      </div>
                      {s.marks == null && (
                        <form action={gradeSubmission.bind(null, s.id, id)} style={{ display: 'flex', gap: 6 }}>
                          <input name="marks" type="number" placeholder="Marks" required style={{ ...inputStyle, width: 70, padding: 6 }} />
                          <input name="feedback" placeholder="Feedback" style={{ ...inputStyle, width: 140, padding: 6 }} />
                          <button type="submit" style={{ color: 'var(--osc-blue)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>
                            Grade
                          </button>
                        </form>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
        {(!assignments || assignments.length === 0) && (
          <p style={{ color: 'var(--osc-gray)', fontSize: 14 }}>No assignments posted yet.</p>
        )}
      </div>
            <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, padding: 24, marginBottom: 32 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Create Quiz</h2>
        <form action={createQuizForThisBatch} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <input name="title" placeholder="Quiz Title" required style={inputStyle} />
          <input name="time_limit_minutes" type="number" placeholder="Time Limit (minutes)" defaultValue={15} style={inputStyle} />
          <input name="passing_percentage" type="number" placeholder="Passing %" defaultValue={50} style={inputStyle} />
          <input name="max_attempts" type="number" placeholder="Max Attempts" defaultValue={1} style={inputStyle} />
          <button type="submit" style={{
            gridColumn: '1 / -1', background: 'var(--osc-blue)', color: 'white', padding: 12, borderRadius: 8, fontWeight: 700, border: 'none',
          }}>
            Create Quiz
          </button>
        </form>
      </div>

      <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, padding: 24, marginBottom: 32 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Quizzes</h2>
        {quizzes?.map((q) => {
          const addQuestionForThisQuiz = addQuestion.bind(null, q.id, id)
          const qQuestions = allQuestions?.filter((qq) => qq.quiz_id === q.id) ?? []
          return (
            <div key={q.id} style={{ padding: '16px 0', borderTop: '1px solid var(--osc-border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div>
                  <p style={{ fontWeight: 700, fontSize: 14 }}>{q.title}</p>
                  <p style={{ color: 'var(--osc-gray)', fontSize: 12 }}>
                    {q.time_limit_minutes} min &middot; Pass at {q.passing_percentage}% &middot; {qQuestions.length} question(s)
                  </p>
                </div>
                <form action={deleteQuiz.bind(null, q.id, id)}>
                  <button type="submit" style={{ color: '#DC2626', background: 'none', border: 'none', cursor: 'pointer', fontSize: 12 }}>
                    Delete Quiz
                  </button>
                </form>
              </div>

              <div style={{ background: '#F8FAFC', borderRadius: 8, padding: 12, marginBottom: 10 }}>
                <p style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>Add Question</p>
                <form action={addQuestionForThisQuiz} style={{ display: 'grid', gap: 6 }}>
                  <input name="question_text" placeholder="Question text" required style={{ ...inputStyle, padding: 8, fontSize: 13 }} />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                    <input name="option_a" placeholder="Option A" required style={{ ...inputStyle, padding: 8, fontSize: 13 }} />
                    <input name="option_b" placeholder="Option B" required style={{ ...inputStyle, padding: 8, fontSize: 13 }} />
                    <input name="option_c" placeholder="Option C (optional)" style={{ ...inputStyle, padding: 8, fontSize: 13 }} />
                    <input name="option_d" placeholder="Option D (optional)" style={{ ...inputStyle, padding: 8, fontSize: 13 }} />
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <select name="correct_option" required style={{ ...inputStyle, padding: 8, fontSize: 13 }}>
                      <option value="">Correct answer</option>
                      <option value="a">A</option>
                      <option value="b">B</option>
                      <option value="c">C</option>
                      <option value="d">D</option>
                    </select>
                    <button type="submit" style={{ color: 'var(--osc-blue)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                      Add
                    </button>
                  </div>
                </form>
              </div>

              {qQuestions.map((qq) => (
                <div key={qq.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 13 }}>
                  <span>{qq.question_text} <em style={{ color: 'var(--osc-gray)' }}>(ans: {qq.correct_option.toUpperCase()})</em></span>
                  <form action={deleteQuestion.bind(null, qq.id, id)}>
                    <button type="submit" style={{ color: '#DC2626', background: 'none', border: 'none', cursor: 'pointer', fontSize: 12 }}>
                      Remove
                    </button>
                  </form>
                </div>
              ))}
            </div>
          )
        })}
        {(!quizzes || quizzes.length === 0) && (
          <p style={{ color: 'var(--osc-gray)', fontSize: 14 }}>No quizzes created yet.</p>
        )}
      </div>
      <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
          <thead>
                    <tr style={{ background: '#F1F5F9', textAlign: 'left' }}>
          <th style={thStyle}>Student</th>
          <th style={thStyle}>Progress</th>
        </tr>
      </thead>
      <tbody>
        {enrollments?.map((e) => (
          <tr key={e.id} style={{ borderTop: '1px solid var(--osc-border)' }}>
            <td style={tdStyle}>{studentMap.get(e.student_id) || e.student_id}</td>
            <td style={tdStyle}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 80, background: 'var(--osc-border)', borderRadius: 999, height: 6, overflow: 'hidden' }}>
                  <div style={{ width: `${calcStudentProgress(e.student_id)}%`, height: '100%', background: 'var(--osc-blue)' }} />
                </div>
                <span style={{ fontSize: 12, color: 'var(--osc-gray)' }}>{calcStudentProgress(e.student_id)}%</span>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
        </table>
        {(!enrollments || enrollments.length === 0) && (
          <p style={{ color: 'var(--osc-gray)', textAlign: 'center', padding: 24 }}>No students enrolled in this batch yet.</p>
        )}
      </div>
    </div>
  )
}

const thStyle = { padding: '12px 16px', fontWeight: 600, color: 'var(--osc-gray)', fontSize: 12, textTransform: 'uppercase' as const }
const tdStyle = { padding: '12px 16px' }
const inputStyle = { padding: 10, border: '1px solid var(--osc-border)', borderRadius: 8, fontSize: 14 }