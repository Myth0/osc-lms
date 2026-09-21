import Link from 'next/link'

export default function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section style={{
        background: 'linear-gradient(135deg, var(--osc-blue-dark), var(--osc-blue))',
        color: 'white',
        padding: '90px 24px',
        textAlign: 'center',
      }}>
        <h1 style={{ fontSize: 44, fontWeight: 800, maxWidth: 800, margin: '0 auto 16px' }}>
          Learn Real Skills. Build a Real Career.
        </h1>
        <p style={{ fontSize: 18, color: '#DBEAFE', maxWidth: 600, margin: '0 auto 32px' }}>
          OSC offers live, instructor-led training in Graphic Designing, Video Editing, Shopify, Amazon, 2D/3D Animation and more.
        </p>
        <Link href="/courses" style={{
          background: 'white',
          color: 'var(--osc-blue)',
          padding: '14px 32px',
          borderRadius: 8,
          fontWeight: 700,
          fontSize: 16,
        }}>
          Browse Courses
        </Link>
      </section>

      {/* Why OSC */}
      <section style={{ maxWidth: 1100, margin: '0 auto', padding: '64px 24px' }}>
        <h2 style={{ fontSize: 28, fontWeight: 700, textAlign: 'center', marginBottom: 40 }}>
          Why Learn With OSC?
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 24 }}>
          {[
            { title: 'Live Classes', desc: 'Real-time instructor-led sessions over Google Meet, not pre-recorded courses.' },
            { title: 'Batch Recordings', desc: 'Missed a class? Every session from your batch is recorded and available to you.' },
            { title: 'Verified Certificates', desc: 'Earn a certificate with a public, verifiable ID upon course completion.' },
            { title: 'Hands-On Projects', desc: 'Assignments and quizzes designed to build a real portfolio, not just theory.' },
          ].map((item) => (
            <div key={item.title} style={{
              background: 'white',
              border: '1px solid var(--osc-border)',
              borderRadius: 12,
              padding: 24,
            }}>
              <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8, color: 'var(--osc-blue)' }}>
                {item.title}
              </h3>
              <p style={{ color: 'var(--osc-gray)', fontSize: 14, lineHeight: 1.6 }}>{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section style={{ background: 'white', borderTop: '1px solid var(--osc-border)', padding: '56px 24px', textAlign: 'center' }}>
        <h2 style={{ fontSize: 24, fontWeight: 700, marginBottom: 12 }}>Ready to start learning?</h2>
        <p style={{ color: 'var(--osc-gray)', marginBottom: 24 }}>Enroll in the next available batch today.</p>
        <Link href="/register" style={{
          background: 'var(--osc-blue)',
          color: 'white',
          padding: '14px 32px',
          borderRadius: 8,
          fontWeight: 700,
        }}>
          Get Started
        </Link>
      </section>
    </div>
  )
}