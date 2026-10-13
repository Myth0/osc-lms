import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import NotificationBell from './NotificationBell'
import MobileNavToggle from './MobileNavToggle'

export default async function Navbar() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  return (
    <header style={{
      borderBottom: '1px solid var(--osc-border)',
      background: 'white',
      position: 'sticky',
      top: 0,
      zIndex: 50,
    }}>
      <div style={{
        maxWidth: 1200,
        margin: '0 auto',
        padding: '16px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <Link href="/" style={{ fontSize: 22, fontWeight: 800, color: 'var(--osc-blue)' }}>
          OSC <span style={{ color: 'var(--osc-text)', fontWeight: 400, fontSize: 14 }}>Online Skill Center</span>
        </Link>

        <MobileNavToggle>
          <Link href="/" className="nav-link" style={{ color: 'var(--osc-text)', fontWeight: 500 }}>Home</Link>
          <Link href="/courses" className="nav-link" style={{ color: 'var(--osc-text)', fontWeight: 500 }}>Courses</Link>
          <Link href="/workshops" className="nav-link" style={{ color: 'var(--osc-text)', fontWeight: 500 }}>Workshops</Link>
          <Link href="/verify" className="nav-link" style={{ color: 'var(--osc-text)', fontWeight: 500 }}>Verify Certificate</Link>

          {user ? (
            <>
              <Link href="/dashboard" className="nav-link" style={{ color: 'var(--osc-blue)', fontWeight: 600 }}>Dashboard</Link>
              <Link href="/dashboard/enroll" style={{
                background: 'var(--osc-blue)',
                color: 'white',
                padding: '10px 20px',
                borderRadius: 8,
                fontWeight: 600,
                display: 'inline-block',
              }}>
                Enroll Now
              </Link>
            </>
          ) : (
            <>
              <Link href="/login" className="nav-link" style={{ color: 'var(--osc-blue)', fontWeight: 600 }}>Login</Link>
              <Link href="/register" style={{
                background: 'var(--osc-blue)',
                color: 'white',
                padding: '10px 20px',
                borderRadius: 8,
                fontWeight: 600,
                display: 'inline-block',
              }}>
                Enroll Now
              </Link>
            </>
          )}
        </MobileNavToggle>

        {user && (
          <div style={{ marginLeft: 12 }}>
            <NotificationBell />
          </div>
        )}
      </div>
    </header>
  )
}