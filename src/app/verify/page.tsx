'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Certificate = {
  certificate_code: string
  student_name: string
  course_title: string
  issue_date: string
  status: string
}

export default function VerifyPage() {
  const [code, setCode] = useState('')
  const [result, setResult] = useState<Certificate | null | 'not_found'>(null)
  const [loading, setLoading] = useState(false)

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setResult(null)

    const supabase = createClient()
    const { data } = await supabase
      .from('certificates')
      .select('certificate_code, student_name, course_title, issue_date, status')
      .eq('certificate_code', code.trim())
      .single()

    setResult(data ?? 'not_found')
    setLoading(false)
  }

  return (
    <div style={{ maxWidth: 500, margin: '0 auto', padding: '64px 24px' }}>
      <h1 style={{ fontSize: 28, fontWeight: 800, textAlign: 'center', marginBottom: 8 }}>
        Certificate Verification
      </h1>
      <p style={{ color: 'var(--osc-gray)', textAlign: 'center', marginBottom: 32 }}>
        Enter a certificate ID to verify its authenticity.
      </p>

      <form onSubmit={handleVerify} style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="OSC-GD-2026-001284"
          required
          style={{ flex: 1, padding: 12, border: '1px solid var(--osc-border)', borderRadius: 8 }}
        />
        <button type="submit" style={{
          background: 'var(--osc-blue)',
          color: 'white',
          padding: '12px 24px',
          borderRadius: 8,
          fontWeight: 700,
        }}>
          {loading ? 'Checking...' : 'Verify'}
        </button>
      </form>

      {result === 'not_found' && (
        <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 12, padding: 20, textAlign: 'center' }}>
          <p style={{ color: '#DC2626', fontWeight: 700 }}>✗ Certificate Not Found</p>
          <p style={{ color: '#7F1D1D', fontSize: 14, marginTop: 4 }}>No certificate matches this ID.</p>
        </div>
      )}

      {result && result !== 'not_found' && (
        <div style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 12, padding: 24 }}>
          <p style={{ color: '#16A34A', fontWeight: 700, marginBottom: 16 }}>✓ Certificate Verified</p>
          <div style={{ fontSize: 14, lineHeight: 2 }}>
            <div><strong>Student:</strong> {result.student_name}</div>
            <div><strong>Course:</strong> {result.course_title}</div>
            <div><strong>Issued By:</strong> Online Skill Center</div>
            <div><strong>Issue Date:</strong> {result.issue_date}</div>
            <div><strong>Status:</strong> {result.status.toUpperCase()}</div>
          </div>
        </div>
      )}
    </div>
  )
}