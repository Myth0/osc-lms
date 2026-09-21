import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { createLiveClass, deleteLiveClass } from '@/app/actions/liveClasses'
import { createRecording, deleteRecording } from '@/app/actions/recordings'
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
      <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
          <thead>
            <tr style={{ background: '#F1F5F9', textAlign: 'left' }}>
              <th style={thStyle}>Student</th>
            </tr>
          </thead>
          <tbody>
            {enrollments?.map((e) => (
              <tr key={e.id} style={{ borderTop: '1px solid var(--osc-border)' }}>
                <td style={tdStyle}>{studentMap.get(e.student_id) || e.student_id}</td>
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