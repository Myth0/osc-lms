'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

function slugify(title: string) {
  return title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}

export async function createCourse(formData: FormData) {
  const supabase = await createClient()
  const title = formData.get('title') as string

  await supabase.from('courses').insert({
    title,
    slug: slugify(title),
    description: formData.get('description') as string,
    instructor: formData.get('instructor') as string,
    skill_level: formData.get('skill_level') as string,
    duration: formData.get('duration') as string,
    fee: Number(formData.get('fee')),
    status: 'active',
  })

  revalidatePath('/admin/courses')
}

export async function deleteCourse(id: string) {
  const supabase = await createClient()
  await supabase.from('courses').delete().eq('id', id)
  revalidatePath('/admin/courses')
}