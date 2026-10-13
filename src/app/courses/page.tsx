import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

export default async function CoursesPage() {
  const supabase = await createClient()
  const { data: courses } = await supabase
    .from('courses')
    .select('*')
    .eq('status', 'active')
    .order('created_at', { ascending: false })

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '40px 16px' }}>
      <h1 style={{ fontSize: 'clamp(24px, 6vw, 32px)', fontWeight: 800, marginBottom: 8 }}>Our Courses</h1>
      <p style={{ color: 'var(--osc-gray)', marginBottom: 40 }}>
        Live, instructor-led courses designed to build real, job-ready skills.
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))', gap: 24 }}>
        {courses?.map((course) => (
          <Link
            key={course.id}
            href={`/courses/${course.slug}`}
            className="course-card"
            style={{
              background: 'white',
              border: '1px solid var(--osc-border)',
              borderRadius: 12,
              overflow: 'hidden',
              display: 'block',
              transition: 'transform 0.15s ease, box-shadow 0.15s ease',
              cursor: 'pointer',
            }}
          >
            <div style={{
              height: 140,
              background: 'linear-gradient(135deg, var(--osc-blue), var(--osc-blue-light))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              fontWeight: 700,
              fontSize: 18,
              padding: 12,
              textAlign: 'center',
            }}>
              {course.title}
            </div>
            <div style={{ padding: 20 }}>
              <span style={{
                fontSize: 12,
                background: '#EFF6FF',
                color: 'var(--osc-blue)',
                padding: '4px 10px',
                borderRadius: 999,
                fontWeight: 600,
              }}>
                {course.skill_level}
              </span>
              <h3 style={{ fontSize: 18, fontWeight: 700, marginTop: 12, marginBottom: 6 }}>
                {course.title}
              </h3>
              <p style={{ color: 'var(--osc-gray)', fontSize: 14, marginBottom: 12, lineHeight: 1.5 }}>
                {course.description}
              </p>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: 'var(--osc-gray)' }}>{course.duration}</span>
                <span style={{ fontWeight: 700, color: 'var(--osc-blue)' }}>Rs. {course.fee}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {(!courses || courses.length === 0) && (
        <p style={{ color: 'var(--osc-gray)', textAlign: 'center', padding: 40 }}>
          No courses available right now. Check back soon!
        </p>
      )}
    </div>
  )
}