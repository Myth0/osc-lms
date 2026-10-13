import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getProfile } from '@/lib/supabase/getProfile'
import { logout } from '@/app/actions/auth'

export default async function InstructorLayout({ children }: { children: React.ReactNode }) {
  const profile = await getProfile()

  if (!profile) {
    redirect('/login')
  }
  if (profile.role !== 'instructor') {
    redirect('/dashboard')
  }

  const navItems = [
    { href: '/instructor', label: 'My Batches' },
  ]

  return (
        <div className="app-shell" style={{ display: 'flex', minHeight: '100vh' }}>
      <aside className="app-sidebar" style={{
        width: 240,
        background: 'var(--osc-blue-dark)',
        color: 'white',
        padding: '24px 16px',
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
      }}>
        <div className="sidebar-title" style={{ fontSize: 18, fontWeight: 800, marginBottom: 32, paddingLeft: 8 }}>
          OSC instructor
        </div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {navItems.map((item) => (
            <Link key={item.href} href={item.href} className="nav-link-sidebar" style={{
              padding: '10px 12px',
              color: '#DBEAFE',
              fontWeight: 500,
              fontSize: 14,
            }}>
              {item.label}
            </Link>
          ))}
        </nav>
                <form action={logout} className="sidebar-logout" style={{ marginTop: 32, paddingLeft: 8 }}>
          <button type="submit" style={{ background: 'none', border: 'none', color: '#DBEAFE', cursor: 'pointer', fontSize: 14 }}>
            Logout
          </button>
        </form>
      </aside>
      <main style={{ flex: 1, background: 'var(--osc-bg)', padding: 'clamp(16px, 5vw, 32px)', minWidth: 0 }}>
        {children}
      </main>
    </div>
  )
}