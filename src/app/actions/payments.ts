'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { logAudit } from '@/lib/audit'
import { emailBatchStudents } from '@/lib/notify'

export async function verifyPayment(paymentId: string, formData: FormData) {
  const supabase = await createClient()

  const { data: payment, error: fetchError } = await supabase
    .from('payments')
    .select('*')
    .eq('id', paymentId)
    .single()

  if (fetchError || !payment) {
    console.error('verifyPayment fetch error:', fetchError?.message)
    return
  }

  // Only pending payments can be verified (stops double-verifying and duplicate log entries)
  if (payment.status !== 'pending') return

  const finalBatchId = (formData.get('batch_id') as string) || payment.batch_id

  const { error: updateError } = await supabase.from('payments').update({
    status: 'verified',
    verified_at: new Date().toISOString(),
    batch_id: finalBatchId,
  }).eq('id', paymentId)

  if (updateError) {
    console.error('verifyPayment update error:', updateError.message)
    return
  }

  const { error: enrollError } = await supabase.from('enrollments').insert({
    student_id: payment.student_id,
    batch_id: finalBatchId,
  })

  if (enrollError) {
    console.error('verifyPayment enroll error:', enrollError.message)
  }

  await supabase.from('notifications').insert({
    user_id: payment.student_id,
    title: 'Payment Verified',
    message: 'Your payment has been verified. You are now enrolled!',
    link: '/dashboard',
  })

  await emailBatchStudents(
    finalBatchId,
    {
      subject: 'Payment verified. Welcome to OSC!',
      heading: 'Your payment has been verified',
      paragraphs: [
        'Thank you. Your enrollment is confirmed.',
        'Your live classes, recordings, assignments and quizzes are now available on your dashboard.',
      ],
      buttonLabel: 'Go to my dashboard',
      buttonPath: '/dashboard',
    },
    payment.student_id
  )

  await logAudit('payment.verified', 'payment', paymentId, {
    student_id: payment.student_id,
    batch_id: finalBatchId,
    requested_batch_id: payment.batch_id,
    amount: payment.amount,
    method: payment.method,
    enrolled: !enrollError,
  })

  revalidatePath('/admin/payments')
  revalidatePath('/dashboard')
}

export async function rejectPayment(paymentId: string) {
  const supabase = await createClient()

  const { data: payment } = await supabase
    .from('payments')
    .select('student_id, batch_id, amount, method, status')
    .eq('id', paymentId)
    .single()

  if (!payment || payment.status !== 'pending') return

  const { error } = await supabase.from('payments').update({ status: 'rejected' }).eq('id', paymentId)

  if (error) {
    console.error('rejectPayment error:', error.message)
    return
  }

  await logAudit('payment.rejected', 'payment', paymentId, {
    student_id: payment.student_id,
    batch_id: payment.batch_id,
    amount: payment.amount,
    method: payment.method,
  })

  revalidatePath('/admin/payments')
}