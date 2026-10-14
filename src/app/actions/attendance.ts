'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function markAttendance(liveClassId: string, formData: FormData) {
  const supabase = await createClient()

  // The batch always comes from the class itself, never from the form.
  // The database only returns this class if it belongs to one of this instructor's batches.
  const { data: liveClass } = await supabase
    .from('live_classes')
    .select('id, batch_id')
    .eq('id', liveClassId)
    .single()

  if (!liveClass) {
    console.error('markAttendance: class not found or not allowed')
    return
  }

  // Only students actually enrolled in that batch can get a record
  const { data: enrolled } = await supabase
    .from('enrollments')
    .select('student_id')
    .eq('batch_id', liveClass.batch_id)

  if (!enrolled || enrolled.length === 0) return

  const rows = enrolled.map((e) => ({
    live_class_id: liveClass.id,
    batch_id: liveClass.batch_id,
    student_id: e.student_id,
    status: formData.get(`present_${e.student_id}`) ? 'present' : 'absent',
    marked_at: new Date().toISOString(),
  }))

  const { error } = await supabase
    .from('attendance')
    .upsert(rows, { onConflict: 'live_class_id,student_id' })

  if (error) console.error('markAttendance error:', error.message)

  revalidatePath(`/instructor/batches/${liveClass.batch_id}/attendance`)
  revalidatePath('/dashboard/attendance')
}