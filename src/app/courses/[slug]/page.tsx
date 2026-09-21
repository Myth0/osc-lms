import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { createClient as createServerClient } from '@/lib/supabase/server'
import Link from 'next/link'

export default async function CourseDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: course } = await supabase
    .from('courses')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'active')
    .single()

  if (!course) {
    notFound()
  }

  return (
    <div>
      <section style={{
        background: 'linear-gradient(135deg, var(--osc-blue-dark), var(--osc-blue))',
        color: 'white',
        padding: '56px 24px',
      }}>
        <div style={{ maxWidth: 900, margin: '0 auto' }}>
          <span style={{
            background: 'rgba(255,255,255,0.15)',
            padding: '4px 12px',
            borderRadius: 999,
            fontSize: 13,
            fontWeight: 600,
          }}>
            {course.skill_level}
          </span>
          <h1 style={{ fontSize: 36, fontWeight: 800, margin: '16px 0 8px' }}>{course.title}</h1>
          <p style={{ color: '#DBEAFE', fontSize: 16, maxWidth: 600 }}>{course.description}</p>
        </div>
      </section>

      <section style={{ maxWidth: 900, margin: '0 auto', padding: '40px 24px', display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 32 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 16 }}>About this course</h2>
          <p style={{ color: 'var(--osc-gray)', lineHeight: 1.7 }}>{course.description}</p>

          <h2 style={{ fontSize: 22, fontWeight: 700, margin: '32px 0 16px' }}>What you get</h2>
          <ul style={{ color: 'var(--osc-gray)', lineHeight: 2, paddingLeft: 20 }}>
            <li>Live instructor-led classes via Google Meet</li>
            <li>Full batch recordings if you miss a class</li>
            <li>Assignments and quizzes to test your skills</li>
            <li>Certificate of completion with public verification</li>
          </ul>
        </div>

        <div style={{
          background: 'white',
          border: '1px solid var(--osc-border)',
          borderRadius: 12,
          padding: 24,
          height: 'fit-content',
        }}>
          <p style={{ fontSize: 28, fontWeight: 800, color: 'var(--osc-blue)' }}>Rs. {course.fee}</p>
          <div style={{ margin: '16px 0', display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14, color: 'var(--osc-gray)' }}>
            <div>👤 Instructor: <strong style={{ color: 'var(--osc-text)' }}>{course.instructor}</strong></div>
            <div>⏱ Duration: <strong style={{ color: 'var(--osc-text)' }}>{course.duration}</strong></div>
            <div>📈 Level: <strong style={{ color: 'var(--osc-text)' }}>{course.skill_level}</strong></div>
          </div>
                    <Link href={user ? '/dashboard/enroll' : '/register'} style={{
            display: 'block',
            textAlign: 'center',
            background: 'var(--osc-blue)',
            color: 'white',
            padding: '14px',
            borderRadius: 8,
            fontWeight: 700,
          }}>
            Enroll Now
          </Link>
        </div>
      </section>
    </div>
  )
}