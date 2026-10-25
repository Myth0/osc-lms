'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { logAudit } from '@/lib/audit'
import { emailBatchStudents } from '@/lib/notify'

function generateCertificateCode(courseTitle: string) {
  const initials = courseTitle
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 4)
  const year = new Date().getFullYear()
  const random = Math.floor(100000 + Math.random() * 900000)
  return `OSC-${initials}-${year}-${random}`
}

export async function issueCertificate(batchId: string, studentId: string, formData: FormData) {
  const supabase = await createClient()

  const { data: student } = await supabase.from('profiles').select('full_name').eq('id', studentId).single()
  const { data: batch } = await supabase.from('batches').select('*, courses(title)').eq('id', batchId).single()

  if (!student || !batch) return

  // Never issue a second valid certificate for the same student and batch
  const { data: existing } = await supabase
    .from('certificates')
    .select('id')
    .eq('student_id', studentId)
    .eq('batch_id', batchId)
    .eq('status', 'valid')
    .limit(1)
  if (existing && existing.length > 0) return

  const code = generateCertificateCode(batch.courses?.title || 'OSC')

  const { data: created, error } = await supabase.from('certificates').insert({
    certificate_code: code,
    student_name: student.full_name || 'Student',
    course_title: batch.courses?.title || 'Course',
    issue_date: new Date().toISOString().split('T')[0],
    status: 'valid',
    student_id: studentId,
    batch_id: batchId,
  }).select('id').single()

  if (error) {
    console.error('issueCertificate error:', error.message)
    return
  }

  await supabase.from('notifications').insert({
    user_id: studentId,
    title: 'Certificate Issued',
    message: `Your certificate for ${batch.courses?.title} is ready.`,
    link: '/dashboard',
  })

  await emailBatchStudents(
    batchId,
    {
      subject: `Your certificate for ${batch.courses?.title} is ready`,
      heading: 'Congratulations! Your certificate is ready',
      paragraphs: [
        `Your certificate for ${batch.courses?.title} has been issued.`,
        `Certificate ID: ${code}`,
        'Anyone can confirm it is genuine on the Verify Certificate page.',
      ],
      buttonLabel: 'View on dashboard',
      buttonPath: '/dashboard',
    },
    studentId
  )

  await logAudit('certificate.issued', 'certificate', created?.id, {
    certificate_code: code,
    student_id: studentId,
    batch_id: batchId,
  })

  revalidatePath(`/admin/batches/${batchId}`)
}

export async function revokeCertificate(certId: string, batchId: string) {
  const supabase = await createClient()

  const { data: cert } = await supabase
    .from('certificates')
    .select('certificate_code, student_id, status')
    .eq('id', certId)
    .single()

  if (!cert || cert.status !== 'valid') return

  const { error } = await supabase.from('certificates').update({ status: 'revoked' }).eq('id', certId)

  if (error) {
    console.error('revokeCertificate error:', error.message)
    return
  }

  await logAudit('certificate.revoked', 'certificate', certId, {
    certificate_code: cert.certificate_code,
    student_id: cert.student_id,
    batch_id: batchId,
  })

  revalidatePath(`/admin/batches/${batchId}`)
}