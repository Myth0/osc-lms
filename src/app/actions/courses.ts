'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { logAudit } from '@/lib/audit'

function slugify(title: string) {
  return title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}

export async function createCourse(formData: FormData) {
  const supabase = await createClient()
  const title = formData.get('title') as string
  const fee = Number(formData.get('fee'))

  const { data: created, error } = await supabase.from('courses').insert({
    title,
    slug: slugify(title),
    description: formData.get('description') as string,
    instructor: formData.get('instructor') as string,
    skill_level: formData.get('skill_level') as string,
    duration: formData.get('duration') as string,
    fee,
    status: 'active',
  }).select('id').single()

  if (error) {
    console.error('createCourse error:', error.message)
    return
  }

  await logAudit('course.created', 'course', created?.id, { title, fee })

  revalidatePath('/admin/courses')
}

export async function deleteCourse(id: string) {
  const supabase = await createClient()

  const { data: course } = await supabase.from('courses').select('title').eq('id', id).single()

  const { error } = await supabase.from('courses').delete().eq('id', id)

  if (error) {
    console.error('deleteCourse error:', error.message)
    return
  }

  await logAudit('course.deleted', 'course', id, { title: course?.title })

  revalidatePath('/admin/courses')
}