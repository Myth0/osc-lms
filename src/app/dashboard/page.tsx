import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { logout } from '@/app/actions/auth'
import { getProfile } from '@/lib/supabase/getProfile'
import { submitAssignment } from '@/app/actions/assignments'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

    const profile = await getProfile()

  // Route each role to its own portal automatically
  if (profile?.role === 'admin') {
    redirect('/admin')
  }
  if (profile?.role === 'instructor') {
    redirect('/instructor')
  }

    // Fetch ONLY the batches this student is enrolled in.
  // This is the core rule: a student can only ever see their own enrollments.
  const { data: enrollments } = await supabase
    .from('enrollments')
    .select('id, batches(id, batch_name, instructor, schedule, courses(title))')
    .eq('student_id', user.id)

  const batchIds = enrollments?.map((e: any) => e.batches?.id).filter(Boolean) ?? []

  // RLS already restricts this to classes belonging to batches the student is enrolled in.
  const { data: liveClasses } = batchIds.length > 0
    ? await supabase
        .from('live_classes')
        .select('*, batches(batch_name)')
        .in('batch_id', batchIds)
        .order('class_date', { ascending: true })
    : { data: [] }
    
  const { data: recordings } = batchIds.length > 0
    ? await supabase
        .from('recordings')
        .select('*, batches(batch_name)')
        .in('batch_id', batchIds)
        .order('recorded_date', { ascending: false })
        .limit(5)
    : { data: [] }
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
  const { data: myCertificates } = await supabase
    .from('certificates')
    .select('*')
    .eq('student_id', user.id)
    .eq('status', 'valid')
  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '48px 24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 800 }}>Welcome back, {profile?.full_name || user.email}</h1>
          <p style={{ color: 'var(--osc-gray)' }}>Here's what's happening in your courses.</p>
        </div>
        <form action={logout}>
          <button type="submit" style={{ padding: '10px 18px', border: '1px solid var(--osc-border)', borderRadius: 8, background: 'white' }}>
            Logout
          </button>
        </form>
      </div>
      <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Upcoming Live Classes</h2>
      <div style={{ display: 'grid', gap: 12, marginBottom: 40 }}>
        {liveClasses?.map((c: any) => (
          <div key={c.id} style={{
            background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12,
            padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          }}>
            <div>
              <p style={{ fontWeight: 700 }}>{c.title}</p>
              <p style={{ color: 'var(--osc-gray)', fontSize: 13 }}>
                {c.batches?.batch_name} &middot; {c.class_date} &middot; {c.start_time}
              </p>
            </div>
            <a href={c.meet_url} target="_blank" rel="noopener noreferrer" style={{
              background: 'var(--osc-blue)', color: 'white', padding: '10px 20px', borderRadius: 8, fontWeight: 700, fontSize: 14,
            }}>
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
        {recordings?.map((r: any) => (
          <a key={r.id} href={r.video_url} target="_blank" rel="noopener noreferrer" style={{
            background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12,
            padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          }}>
            <div>
              <p style={{ fontWeight: 700 }}>{r.title}</p>
              <p style={{ color: 'var(--osc-gray)', fontSize: 13 }}>
                {r.batches?.batch_name} &middot; {r.recorded_date} &middot; {r.duration}
              </p>
            </div>
            <span style={{ color: 'var(--osc-blue)', fontWeight: 700, fontSize: 14 }}>▶ Watch</span>
          </a>
        ))}
        {(!recordings || recordings.length === 0) && (
          <p style={{ color: 'var(--osc-gray)', fontSize: 14 }}>No recordings available yet.</p>
        )}
      </div>
      <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>My Batches</h2>

      <div style={{ display: 'grid', gap: 16 }}>
        {enrollments?.map((e: any) => (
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
            <p style={{ color: 'var(--osc-gray)', fontSize: 14 }}>
              👤 {e.batches?.instructor} &nbsp; 🕒 {e.batches?.schedule}
            </p>
          </div>
        ))}
      </div>
            <h2 style={{ fontSize: 18, fontWeight: 700, margin: '40px 0 16px' }}>Assignments</h2>
      <div style={{ display: 'grid', gap: 12, marginBottom: 24 }}>
        {assignments?.map((a: any) => {
          const mySub = submissionMap.get(a.id)
          const isPastDeadline = new Date(a.deadline) < new Date()
          return (
            <div key={a.id} style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                <div>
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
                <form action={submitAssignment.bind(null, a.id)} style={{ marginTop: 12, display: 'flex', gap: 8 }}>
                  <input name="submission_url" placeholder="Paste your submission link (Drive, GitHub, etc.)" required
                    style={{ flex: 1, padding: 8, border: '1px solid var(--osc-border)', borderRadius: 8, fontSize: 13 }} />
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
      {myCertificates && myCertificates.length > 0 && (
        <>
          <h2 style={{ fontSize: 18, fontWeight: 700, margin: '40px 0 16px' }}>My Certificates</h2>
          <div style={{ display: 'grid', gap: 12, marginBottom: 24 }}>
            {myCertificates.map((c) => (
              <div key={c.id} style={{
                background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12,
                padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              }}>
                <div>
                  <p style={{ fontWeight: 700 }}>{c.course_title}</p>
                  <p style={{ color: 'var(--osc-gray)', fontSize: 13 }}>Certificate ID: {c.certificate_code}</p>
                </div>
                <a href="/verify" style={{ color: 'var(--osc-blue)', fontWeight: 700, fontSize: 14 }}>View</a>
              </div>
            ))}
          </div>
        </>
      )}
      {(!enrollments || enrollments.length === 0) && (
        <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, padding: 40, textAlign: 'center' }}>
          <p style={{ color: 'var(--osc-gray)' }}>
            You're not enrolled in any batch yet. Browse our <a href="/courses" style={{ color: 'var(--osc-blue)', fontWeight: 600 }}>courses</a> to get started.
          </p>
        </div>
      )}
    </div>
  )
}