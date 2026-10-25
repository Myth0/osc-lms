'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { emailBatchStudents } from '@/lib/notify'

export async function createRecording(batchId: string, formData: FormData) {
  const supabase = await createClient()

  const title = formData.get('title') as string

  const { error } = await supabase.from('recordings').insert({
    batch_id: batchId,
    title,
    video_url: formData.get('video_url') as string,
    duration: formData.get('duration') as string,
    recorded_date: formData.get('recorded_date') as string,
  })

  if (error) {
    console.error('createRecording error:', error.message)
    return
  }

  const { data: enrolled } = await supabase.from('enrollments').select('student_id').eq('batch_id', batchId)
  if (enrolled && enrolled.length > 0) {
    const { error: notifError } = await supabase.from('notifications').insert(
      enrolled.map((e) => ({
        user_id: e.student_id,
        title: 'New Recording Available',
        message: title,
        link: '/dashboard',
      }))
    )
    if (notifError) console.error('notification insert error:', notifError.message)
  }

  await emailBatchStudents(batchId, {
    subject: `New recording: ${title}`,
    heading: 'A new class recording is available',
    paragraphs: [title, 'You can watch it any time from your dashboard.'],
    buttonLabel: 'Open dashboard',
    buttonPath: '/dashboard',
  })

  revalidatePath(`/instructor/batches/${batchId}`)
  revalidatePath(`/admin/batches/${batchId}`)
}

export async function deleteRecording(id: string, batchId: string) {
  const supabase = await createClient()
  await supabase.from('recordings').delete().eq('id', id)
  revalidatePath(`/instructor/batches/${batchId}`)
  revalidatePath(`/admin/batches/${batchId}`)
}