'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { emailBatchStudents } from '@/lib/notify'

export async function createLiveClass(batchId: string, formData: FormData) {
  const supabase = await createClient()

  const title = formData.get('title') as string
  const class_date = formData.get('class_date') as string
  const start_time = formData.get('start_time') as string

  const { error } = await supabase.from('live_classes').insert({
    batch_id: batchId,
    title,
    class_date,
    start_time,
    end_time: formData.get('end_time') as string,
    meet_url: formData.get('meet_url') as string,
    status: 'upcoming',
  })

  if (error) {
    console.error('createLiveClass error:', error.message)
    return
  }

  // In-app notification for every student enrolled in this batch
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

  // Email (the Meet link itself stays on the dashboard, behind login)
  await emailBatchStudents(batchId, {
    subject: `New live class: ${title}`,
    heading: 'A new live class is scheduled',
    paragraphs: [
      title,
      `Date: ${class_date} at ${start_time}`,
      'Open your dashboard to join with the Google Meet link.',
    ],
    buttonLabel: 'Open dashboard',
    buttonPath: '/dashboard',
  })

  revalidatePath(`/instructor/batches/${batchId}`)
  revalidatePath(`/admin/batches/${batchId}`)
}

export async function deleteLiveClass(id: string, batchId: string) {
  const supabase = await createClient()
  await supabase.from('live_classes').delete().eq('id', id)
  revalidatePath(`/instructor/batches/${batchId}`)
  revalidatePath(`/admin/batches/${batchId}`)
}