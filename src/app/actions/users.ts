'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function promoteToInstructor(userId: string) {
  const supabase = await createClient()
  await supabase.from('profiles').update({ role: 'instructor' }).eq('id', userId)
  revalidatePath('/admin/instructors')
  revalidatePath('/admin/students')
}

export async function demoteToStudent(userId: string) {
  const supabase = await createClient()
  await supabase.from('profiles').update({ role: 'student' }).eq('id', userId)
  revalidatePath('/admin/instructors')
  revalidatePath('/admin/students')
}