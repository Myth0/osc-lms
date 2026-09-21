'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function verifyPayment(paymentId: string, formData: FormData) {
  const supabase = await createClient()

  const { data: payment, error: fetchError } = await supabase.from('payments').select('*').eq('id', paymentId).single()
  if (fetchError || !payment) {
    console.error('verifyPayment fetch error:', fetchError?.message)
    return
  }

  const finalBatchId = (formData.get('batch_id') as string) || payment.batch_id

  const { error: updateError } = await supabase.from('payments').update({
    status: 'verified',
    verified_at: new Date().toISOString(),
    batch_id: finalBatchId,
  }).eq('id', paymentId)

  if (updateError) {
    console.error('verifyPayment update error:', updateError.message)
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

  revalidatePath('/admin/payments')
  revalidatePath('/dashboard')
}

export async function rejectPayment(paymentId: string) {
  const supabase = await createClient()
  await supabase.from('payments').update({ status: 'rejected' }).eq('id', paymentId)
  revalidatePath('/admin/payments')
}