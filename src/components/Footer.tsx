export default function Footer() {
  return (
    <footer style={{
      background: 'var(--osc-blue-dark)',
      color: 'white',
      marginTop: 80,
      padding: '40px 24px',
    }}>
      <div style={{ maxWidth: 1200, margin: '0 auto', textAlign: 'center' }}>
        <p style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>OSC — Online Skill Center</p>
        <p style={{ color: '#CBD5E1', fontSize: 14 }}>
          Skill-based training for the future. &copy; {new Date().getFullYear()} Online Skill Center. All rights reserved.
        </p>
      </div>
    </footer>
  )
}