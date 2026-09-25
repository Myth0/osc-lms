export default function Loading() {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      minHeight: '50vh', color: 'var(--osc-gray)', fontSize: 14,
    }}>
      <div style={{
        width: 24, height: 24, border: '3px solid var(--osc-border)',
        borderTopColor: 'var(--osc-blue)', borderRadius: '50%',
        animation: 'spin 0.7s linear infinite', marginRight: 10,
      }} />
      Loading your dashboard...
    </div>
  )
}