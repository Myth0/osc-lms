import { createClient } from '@/lib/supabase/server'
import { createCourse, deleteCourse } from '@/app/actions/courses'

export default async function AdminCoursesPage() {
  const supabase = await createClient()
  const { data: courses } = await supabase.from('courses').select('*').order('created_at', { ascending: false })

  return (
    <div>
      <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 24 }}>Courses</h1>

      <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, padding: 24, marginBottom: 32 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Add New Course</h2>
        <form action={createCourse} className="responsive-2col" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <input name="title" placeholder="Course Title" required style={inputStyle} />
          <input name="instructor" placeholder="Instructor" required style={inputStyle} />
          <input name="skill_level" placeholder="Skill Level (e.g. Beginner)" required style={inputStyle} />
          <input name="duration" placeholder="Duration (e.g. 3 Months)" required style={inputStyle} />
          <input name="fee" type="number" placeholder="Fee (Rs.)" required style={inputStyle} />
          <div />
          <textarea name="description" placeholder="Description" required style={{ ...inputStyle, gridColumn: '1 / -1', minHeight: 80 }} />
          <button type="submit" style={{
            gridColumn: '1 / -1', background: 'var(--osc-blue)', color: 'white', padding: 12, borderRadius: 8, fontWeight: 700, border: 'none',
          }}>
            Add Course
          </button>
        </form>
      </div>

      <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 12, overflow: 'hidden' }}>
        <div className="table-scroll">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14, minWidth: 500 }}>
            <thead>
              <tr style={{ background: '#F1F5F9', textAlign: 'left' }}>
                <th style={thStyle}>Title</th>
                <th style={thStyle}>Instructor</th>
                <th style={thStyle}>Fee</th>
                <th style={thStyle}>Status</th>
                <th style={thStyle}></th>
              </tr>
            </thead>
            <tbody>
              {courses?.map((c) => (
                <tr key={c.id} style={{ borderTop: '1px solid var(--osc-border)' }}>
                  <td style={tdStyle}>{c.title}</td>
                  <td style={tdStyle}>{c.instructor}</td>
                  <td style={tdStyle}>Rs. {c.fee}</td>
                  <td style={tdStyle}>{c.status}</td>
                  <td style={tdStyle}>
                    <form action={deleteCourse.bind(null, c.id)}>
                      <button type="submit" style={{ color: '#DC2626', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13 }}>
                        Delete
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

const inputStyle = { padding: 10, border: '1px solid var(--osc-border)', borderRadius: 8, fontSize: 14 }
const thStyle = { padding: '12px 16px', fontWeight: 600, color: 'var(--osc-gray)', fontSize: 12, textTransform: 'uppercase' as const }
const tdStyle = { padding: '12px 16px' }