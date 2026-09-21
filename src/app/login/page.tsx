import { login } from '@/app/actions/auth'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const params = await searchParams

  return (
    <div style={{ maxWidth: 420, margin: '64px auto', padding: '0 24px' }}>
      <div style={{ background: 'white', border: '1px solid var(--osc-border)', borderRadius: 16, padding: 32 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 4 }}>Welcome Back</h1>
        <p style={{ color: 'var(--osc-gray)', fontSize: 14, marginBottom: 24 }}>Login to your OSC account</p>

        {params.error && (
          <p style={{ color: '#DC2626', background: '#FEF2F2', padding: 10, borderRadius: 8, fontSize: 13, marginBottom: 16 }}>
            {params.error}
          </p>
        )}

        <form action={login} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 6 }}>Email</label>
            <input name="email" type="email" required
              style={{ width: '100%', padding: 12, border: '1px solid var(--osc-border)', borderRadius: 8, boxSizing: 'border-box' }} />
          </div>
          <div>
            <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 6 }}>Password</label>
            <input name="password" type="password" required
              style={{ width: '100%', padding: 12, border: '1px solid var(--osc-border)', borderRadius: 8, boxSizing: 'border-box' }} />
          </div>
          <button type="submit" style={{
            background: 'var(--osc-blue)', color: 'white', padding: 14, borderRadius: 8, fontWeight: 700, border: 'none', marginTop: 8,
          }}>
            Login
          </button>
        </form>
        <p style={{ fontSize: 14, textAlign: 'center', marginTop: 20, color: 'var(--osc-gray)' }}>
          No account? <a href="/register" style={{ color: 'var(--osc-blue)', fontWeight: 600 }}>Register</a>
        </p>
      </div>
    </div>
  )
}