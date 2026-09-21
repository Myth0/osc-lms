'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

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

  const code = generateCertificateCode(batch.courses?.title || 'OSC')

  const { error } = await supabase.from('certificates').insert({
    certificate_code: code,
    student_name: student.full_name || 'Student',
    course_title: batch.courses?.title || 'Course',
    issue_date: new Date().toISOString().split('T')[0],
    status: 'valid',
    student_id: studentId,
    batch_id: batchId,
  })

    if (error) {
    console.error('issueCertificate error:', error.message)
  }

  await supabase.from('notifications').insert({
    user_id: studentId,
    title: 'Certificate Issued',
    message: `Your certificate for ${batch.courses?.title} is ready.`,
    link: '/dashboard',
  })

  revalidatePath(`/admin/batches/${batchId}`)
}

export async function revokeCertificate(certId: string, batchId: string) {
  const supabase = await createClient()
  await supabase.from('certificates').update({ status: 'revoked' }).eq('id', certId)
  revalidatePath(`/admin/batches/${batchId}`)
}