'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function enrollStudent(formData: FormData) {
  const supabase = await createClient()

  const student_id = formData.get('student_id') as string
  const batch_id = formData.get('batch_id') as string

  const { error } = await supabase.from('enrollments').insert({
    student_id,
    batch_id,
  })

  if (error) {
    console.error(error.message)
  }

  revalidatePath('/admin/batches')
  revalidatePath(`/admin/batches/${batch_id}`)
}

export async function unenrollStudent(enrollmentId: string, batch_id: string) {
  const supabase = await createClient()
  await supabase.from('enrollments').delete().eq('id', enrollmentId)
  revalidatePath('/admin/batches')
  revalidatePath(`/admin/batches/${batch_id}`)
}

export async function submitPayment(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return

  const batch_id = formData.get('batch_id') as string
  const amount = Number(formData.get('amount'))
  const method = formData.get('method') as string
  const receipt_url = formData.get('receipt_url') as string

  // Basic validation - reject obviously bad input before it reaches the database
  if (!batch_id || !method || !receipt_url) {
    console.error('submitPayment: missing required field')
    return
  }
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1000000) {
    console.error('submitPayment: invalid amount')
    return
  }
  if (!receipt_url.startsWith('http://') && !receipt_url.startsWith('https://')) {
    console.error('submitPayment: receipt_url must be a valid link')
    return
  }

    const { error } = await supabase.from('payments').insert({
    student_id: user.id,
    batch_id,
    amount,
    method,
    receipt_url,
  })

  if (error) {
    console.error('submitPayment insert error:', error.message)
  }

  revalidatePath('/dashboard/enroll')
}