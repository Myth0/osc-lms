'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function markRecordingWatched(recordingId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  const { error } = await supabase.from('recording_views').upsert({
    recording_id: recordingId,
    student_id: user.id,
  }, { onConflict: 'recording_id,student_id' })

  if (error) console.error('markRecordingWatched error:', error.message)

  revalidatePath('/dashboard')
}