'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { logAudit } from '@/lib/audit'

export async function enrollStudent(formData: FormData) {
  const supabase = await createClient()

  const student_id = formData.get('student_id') as string
  const batch_id = formData.get('batch_id') as string

  const { data: created, error } = await supabase.from('enrollments').insert({
    student_id,
    batch_id,
  }).select('id').single()

  if (error) {
    console.error(error.message)
  } else {
    await logAudit('enrollment.added', 'enrollment', created?.id, { student_id, batch_id })
  }

  revalidatePath('/admin/batches')
  revalidatePath(`/admin/batches/${batch_id}`)
}

export async function unenrollStudent(enrollmentId: string, batch_id: string) {
  const supabase = await createClient()

  const { data: enrollment } = await supabase
    .from('enrollments')
    .select('student_id')
    .eq('id', enrollmentId)
    .single()

  const { error } = await supabase.from('enrollments').delete().eq('id', enrollmentId)

  if (error) {
    console.error('unenrollStudent error:', error.message)
  } else {
    await logAudit('enrollment.removed', 'enrollment', enrollmentId, {
      student_id: enrollment?.student_id,
      batch_id,
    })
  }

  revalidatePath('/admin/batches')
  revalidatePath(`/admin/batches/${batch_id}`)
}

function failWith(message: string): never {
  redirect('/dashboard/enroll?error=' + encodeURIComponent(message))
}

export async function submitPayment(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const batch_id = (formData.get('batch_id') as string) || ''
  const amount = Number(formData.get('amount'))
  const method = (formData.get('method') as string) || ''
  const receipt = ((formData.get('receipt_url') as string) || '').trim()

  if (!batch_id || !method || !receipt) {
    failWith('Please fill in every field.')
  }
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1000000) {
    failWith('Please enter a valid amount.')
  }
  if (receipt.length < 4 || receipt.length > 500) {
    failWith('Please enter your transaction ID or a receipt link.')
  }

  const { data: inserted, error } = await supabase.from('payments').insert({
    student_id: user.id,
    batch_id,
    amount,
    method,
    receipt_url: receipt,
  }).select('id').single()

  if (error) {
    console.error('submitPayment insert error:', error.message)
    failWith('We could not save your payment. Please try again, or contact OSC if it keeps happening.')
  }

  await logAudit('payment.submitted', 'payment', inserted?.id, { batch_id, amount, method })

  revalidatePath('/dashboard/enroll')
  redirect('/dashboard/enroll?submitted=1')
}