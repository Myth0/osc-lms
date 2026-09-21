'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function createLiveClass(batchId: string, formData: FormData) {
  const supabase = await createClient()

  const title = formData.get('title') as string

  await supabase.from('live_classes').insert({
    batch_id: batchId,
    title,
    class_date: formData.get('class_date') as string,
    start_time: formData.get('start_time') as string,
    end_time: formData.get('end_time') as string,
    meet_url: formData.get('meet_url') as string,
    status: 'upcoming',
  })

  // Notify every student enrolled in this batch
  const { data: enrolled } = await supabase.from('enrollments').select('student_id').eq('batch_id', batchId)
    if (enrolled && enrolled.length > 0) {
    const { error: notifError } = await supabase.from('notifications').insert(
      enrolled.map((e) => ({
        user_id: e.student_id,
        title: 'New Live Class Scheduled',
        message: title,
        link: '/dashboard',
      }))
    )
    if (notifError) console.error('notification insert error:', notifError.message)
  }

  revalidatePath(`/instructor/batches/${batchId}`)
  revalidatePath(`/admin/batches/${batchId}`)
}

export async function deleteLiveClass(id: string, batchId: string) {
  const supabase = await createClient()
  await supabase.from('live_classes').delete().eq('id', id)
  revalidatePath(`/instructor/batches/${batchId}`)
  revalidatePath(`/admin/batches/${batchId}`)
}