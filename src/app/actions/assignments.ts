'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { emailBatchStudents } from '@/lib/notify'

export async function createAssignment(batchId: string, formData: FormData) {
  const supabase = await createClient()

  const title = formData.get('title') as string

  const { error } = await supabase.from('assignments').insert({
    batch_id: batchId,
    title,
    instructions: formData.get('instructions') as string,
    resource_url: formData.get('resource_url') as string,
    deadline: formData.get('deadline') as string,
    max_marks: Number(formData.get('max_marks')) || 100,
  })

  if (error) {
    console.error('createAssignment error:', error.message)
    return
  }

  const { data: enrolled } = await supabase.from('enrollments').select('student_id').eq('batch_id', batchId)
  if (enrolled && enrolled.length > 0) {
    const { error: notifError } = await supabase.from('notifications').insert(
      enrolled.map((e) => ({
        user_id: e.student_id,
        title: 'New Assignment Posted',
        message: title,
        link: '/dashboard',
      }))
    )
    if (notifError) console.error('notification insert error:', notifError.message)
  }

  await emailBatchStudents(batchId, {
    subject: `New assignment: ${title}`,
    heading: 'A new assignment has been posted',
    paragraphs: [title, 'Open your dashboard to read the instructions and see the deadline.'],
    buttonLabel: 'Open dashboard',
    buttonPath: '/dashboard',
  })

  revalidatePath(`/instructor/batches/${batchId}`)
  revalidatePath(`/admin/batches/${batchId}`)
}

export async function deleteAssignment(id: string, batchId: string) {
  const supabase = await createClient()
  await supabase.from('assignments').delete().eq('id', id)
  revalidatePath(`/instructor/batches/${batchId}`)
  revalidatePath(`/admin/batches/${batchId}`)
}

export async function submitAssignment(assignmentId: string, formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  const submission_url = formData.get('submission_url') as string
  if (!submission_url || (!submission_url.startsWith('http://') && !submission_url.startsWith('https://'))) {
    console.error('submitAssignment: invalid URL')
    return
  }

  const { error } = await supabase.from('submissions').upsert({
    assignment_id: assignmentId,
    student_id: user.id,
    submission_url,
    submitted_at: new Date().toISOString(),
  }, { onConflict: 'assignment_id,student_id' })

  if (error) console.error('submitAssignment error:', error.message)

  revalidatePath('/dashboard')
}

export async function gradeSubmission(submissionId: string, batchId: string, formData: FormData) {
  const supabase = await createClient()

  const marks = Number(formData.get('marks'))
  const feedback = formData.get('feedback') as string

  const { error } = await supabase.from('submissions').update({
    marks,
    feedback,
    graded_at: new Date().toISOString(),
  }).eq('id', submissionId)

  if (error) {
    console.error('gradeSubmission error:', error.message)
    return
  }

  const { data: submission } = await supabase
    .from('submissions')
    .select('student_id')
    .eq('id', submissionId)
    .single()

  if (submission) {
    await supabase.from('notifications').insert({
      user_id: submission.student_id,
      title: 'Assignment Graded',
      message: `You received ${marks} marks.`,
      link: '/dashboard',
    })

    const paragraphs = [`You received ${marks} marks.`]
    if (feedback) paragraphs.push(`Instructor feedback: ${feedback}`)

    await emailBatchStudents(
      batchId,
      {
        subject: 'Your assignment has been graded',
        heading: 'Your assignment has been graded',
        paragraphs,
        buttonLabel: 'View on dashboard',
        buttonPath: '/dashboard',
      },
      submission.student_id
    )
  }

  revalidatePath(`/instructor/batches/${batchId}`)
}