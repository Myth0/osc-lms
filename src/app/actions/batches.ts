'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { logAudit } from '@/lib/audit'

export async function createBatch(formData: FormData) {
  const supabase = await createClient()

  const batch_name = formData.get('batch_name') as string
  const course_id = formData.get('course_id') as string

  const { data: created, error } = await supabase.from('batches').insert({
    course_id,
    batch_name,
    start_date: formData.get('start_date') as string,
    end_date: formData.get('end_date') as string,
    instructor: formData.get('instructor') as string,
    instructor_id: (formData.get('instructor_id') as string) || null,
    schedule: formData.get('schedule') as string,
    max_students: Number(formData.get('max_students')),
    status: 'active',
  }).select('id').single()

  if (error) {
    console.error('createBatch error:', error.message)
    return
  }

  await logAudit('batch.created', 'batch', created?.id, { batch_name, course_id })

  revalidatePath('/admin/batches')
}

export async function deleteBatch(id: string) {
  const supabase = await createClient()

  const { data: batch } = await supabase
    .from('batches')
    .select('batch_name, course_id')
    .eq('id', id)
    .single()

  const { error } = await supabase.from('batches').delete().eq('id', id)

  if (error) {
    console.error('deleteBatch error:', error.message)
    return
  }

  await logAudit('batch.deleted', 'batch', id, {
    batch_name: batch?.batch_name,
    course_id: batch?.course_id,
  })

  revalidatePath('/admin/batches')
}

export async function assignInstructorToBatch(batchId: string, formData: FormData) {
  const supabase = await createClient()
  const instructor_id = formData.get('instructor_id') as string

  // Also grab the instructor's name to keep the display field in sync
  const { data: profile } = await supabase.from('profiles').select('full_name').eq('id', instructor_id).single()

  const { error } = await supabase.from('batches').update({
    instructor_id,
    instructor: profile?.full_name || 'Unnamed Instructor',
  }).eq('id', batchId)

  if (error) {
    console.error('assignInstructorToBatch error:', error.message)
    return
  }

  await logAudit('batch.instructor_assigned', 'batch', batchId, { instructor_id })

  revalidatePath(`/admin/batches/${batchId}`)
  revalidatePath('/admin/batches')
}