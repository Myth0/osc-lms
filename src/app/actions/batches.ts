'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function createBatch(formData: FormData) {
  const supabase = await createClient()

  const { error } = await supabase.from('batches').insert({
    course_id: formData.get('course_id') as string,
    batch_name: formData.get('batch_name') as string,
    start_date: formData.get('start_date') as string,
    end_date: formData.get('end_date') as string,
    instructor: formData.get('instructor') as string,
    instructor_id: (formData.get('instructor_id') as string) || null,
    schedule: formData.get('schedule') as string,
    max_students: Number(formData.get('max_students')),
       status: 'active',
  })

  if (error) {
    console.error('createBatch error:', error.message)
  }

  revalidatePath('/admin/batches')
}

export async function deleteBatch(id: string) {
  const supabase = await createClient()
  await supabase.from('batches').delete().eq('id', id)
  revalidatePath('/admin/batches')
}

export async function assignInstructorToBatch(batchId: string, formData: FormData) {
  const supabase = await createClient()
  const instructor_id = formData.get('instructor_id') as string

  // Also grab the instructor's name to keep the display field in sync
  const { data: profile } = await supabase.from('profiles').select('full_name').eq('id', instructor_id).single()

  await supabase.from('batches').update({
    instructor_id,
    instructor: profile?.full_name || 'Unnamed Instructor',
  }).eq('id', batchId)

  revalidatePath(`/admin/batches/${batchId}`)
  revalidatePath('/admin/batches')
}