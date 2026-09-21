import { createClient } from '@/lib/supabase/server'
import { promoteToInstructor, demoteToStudent } from '@/app/actions/users'

export default async function AdminInstructorsPage() {
  const supabase = await createClient()

  const { data: instructors } = await supabase.from('profiles').select('*').eq('role', 'instructor')
  const { data: students } = await supabase.from('profiles').select('*').eq('role', 'student')

  return (
    <div>
      <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 24 }}>Instructors</h1>

      <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, padding: 24, marginBottom: 32 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Current Instructors</h2>
        {instructors?.map((i) => (
          <div key={i.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderTop: '1px solid var(--osc-border)' }}>
            <span>{i.full_name || i.id}</span>
            <form action={demoteToStudent.bind(null, i.id)}>
              <button type="submit" style={{ color: '#DC2626', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13 }}>
                Remove Instructor Role
              </button>
            </form>
          </div>
        ))}
        {(!instructors || instructors.length === 0) && (
          <p style={{ color: 'var(--osc-gray)', fontSize: 14 }}>No instructors yet.</p>
        )}
      </div>

      <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, padding: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>
          Promote a Student to Instructor
        </h2>
        <p style={{ color: 'var(--osc-gray)', fontSize: 13, marginBottom: 16 }}>
          The person must already have a registered OSC account (any registered user starts as a student).
        </p>
        {students?.map((s) => (
          <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderTop: '1px solid var(--osc-border)' }}>
            <span>{s.full_name || s.id}</span>
            <form action={promoteToInstructor.bind(null, s.id)}>
              <button type="submit" style={{ color: 'var(--osc-blue)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                Make Instructor
              </button>
            </form>
          </div>
        ))}
        {(!students || students.length === 0) && (
          <p style={{ color: 'var(--osc-gray)', fontSize: 14 }}>No students to promote yet.</p>
        )}
      </div>
    </div>
  )
}